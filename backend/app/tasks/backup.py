"""Create owner-only PostgreSQL archives. Uploads live in the database."""

import argparse
import os
import subprocess
from datetime import UTC, datetime, timedelta
from pathlib import Path

from psycopg.conninfo import conninfo_to_dict


def pg(tool, url, *args):
    options = conninfo_to_dict(url)
    env = os.environ.copy()
    for key in ("host", "port", "user", "password", "dbname", "sslmode", "sslrootcert"):
        if key in options:
            env["PGDATABASE" if key == "dbname" else "PG" + key.upper()] = options[key]
    binary = os.getenv("PG_BIN", "C:/Program Files/PostgreSQL/18/bin" if os.name == "nt" else "")
    program = str(Path(binary) / (tool + (".exe" if os.name == "nt" else "")))
    subprocess.run([program, *args], check=True, env=env, stdout=subprocess.DEVNULL)


def backup(url, folder, retain=False):
    folder.mkdir(parents=True, exist_ok=True, mode=0o700)
    now = datetime.now(UTC)
    target = folder / now.strftime("school-%Y%m%dT%H%M%S%fZ.dump")
    partial = target.with_suffix(".partial")
    pg(
        "pg_dump",
        url,
        "--no-owner",
        "--no-acl",
        "--exclude-table-data=staff_sessions",
        "--exclude-table-data=attempts",
        "-Fc",
        "-f",
        str(partial),
    )
    pg("pg_restore", url, "--list", str(partial))
    partial.rename(target)
    if retain:
        for archive in folder.glob("school-????????T????????????Z.dump"):
            if (
                not archive.is_symlink()
                and archive.is_file()
                and archive.stat().st_mtime < (now - timedelta(days=14)).timestamp()
            ):
                archive.unlink()
    return target


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--rotate", action="store_true", help="Remove own archives older than 14 days")
    parser.add_argument("--directory", type=Path, default=Path(".local/backups"))
    args = parser.parse_args()
    from ..core.local import configure_local
    configure_local()
    if not os.getenv("DATABASE_URL"):
        import run
        run.database()
    os.umask(0o077)
    print(backup(os.environ["DATABASE_URL"], args.directory, args.rotate))


if __name__ == "__main__":
    main()
