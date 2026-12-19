import os

import psycopg
from psycopg.rows import dict_row


def connect():
    return psycopg.connect(os.environ["DATABASE_URL"], row_factory=dict_row)


def query(sql, args=()):
    with connect() as db:
        return db.execute(sql, args).fetchall()
