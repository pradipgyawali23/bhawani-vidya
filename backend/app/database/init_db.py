from pathlib import Path

SCHEMA = Path(__file__).with_name("schema.sql")


def initialize(db):
    db.execute("SELECT pg_advisory_xact_lock(440240005)")
    db.execute(SCHEMA.read_text(encoding="utf-8"))
