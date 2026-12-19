"""Take and verify a fresh development backup in a new temporary local database."""

import os
from hashlib import file_digest
from secrets import token_hex

import psycopg
from psycopg import sql
from psycopg.conninfo import make_conninfo

from backend.app.core.local import database, local
from backend.app.database.init_db import initialize
from backend.app.tasks.backup import backup, pg


def records(db):
    return (
        db.execute("SELECT id, title, body, draft FROM posts ORDER BY id").fetchall(),
        db.execute(
            "SELECT id, sha256(content), sha256(medium), sha256(thumb) FROM media ORDER BY id"
        ).fetchall(),
        db.execute(
            "SELECT id, sha256(attachment) FROM submissions ORDER BY id"
        ).fetchall(),
        db.execute("SELECT id, role, active FROM staff_users ORDER BY id").fetchall(),
    )


def main():
    if os.getenv("ENVIRONMENT") == "production" or os.getenv("DATABASE_URL"):
        raise SystemExit(
            "This drill is for the built-in local PostgreSQL cluster only."
        )
    database()
    url = os.environ["DATABASE_URL"]
    name = "restore_check_" + token_hex(12)
    destination = make_conninfo(url, dbname=name)
    os.umask(0o077)
    with psycopg.connect(url, autocommit=True) as source:
        if source.execute(
            "SELECT 1 FROM pg_namespace WHERE nspname LIKE 'release_%' OR nspname LIKE 'staff_test_%'"
        ).fetchone():
            raise SystemExit("Wait for local test suites to finish before backing up.")
        archive = backup(url, local / "backups")
        print("Archive", archive)
        with archive.open("rb") as handle:
            print("SHA256", file_digest(handle, "sha256").hexdigest())
        expected = records(source)
        identifier = sql.Identifier(name)
        source.execute(sql.SQL("CREATE DATABASE {}").format(identifier))
        try:
            pg(
                "pg_restore",
                destination,
                "--exit-on-error",
                "--no-owner",
                "--no-acl",
                "--dbname",
                name,
                str(archive),
            )
            with psycopg.connect(destination) as restored:
                initialize(restored)
                initialize(restored)
                if records(restored) != expected:
                    raise RuntimeError(
                        "Restore mismatch or concurrent edits during snapshot"
                    )
                if restored.execute("SELECT 1 FROM staff_sessions LIMIT 1").fetchone():
                    raise RuntimeError("Unexpected session data")
                print(
                    "Verified posts, media, submissions and users",
                    [len(rows) for rows in expected],
                )
        finally:
            source.execute(sql.SQL("DROP DATABASE {}").format(identifier))


if __name__ == "__main__":
    main()
