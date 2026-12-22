"""Run with the server environment to provision a named administrator."""

import os
from getpass import getpass

from ..core.local import configure_local
from ..database.init_db import initialize
from ..database.session import connect
from ..modules.users.router import create_user
from ..modules.users.schema import Account


def main():
    configure_local()
    if not os.getenv("DATABASE_URL"):
        import run

        run.database()
    name = input("Name: ")
    email = input("School email: ")
    password = getpass("Password: ")
    if password != getpass("Confirm password: "):
        raise SystemExit("Passwords did not match.")
    with connect() as db:
        initialize(db)
    create_user(
        Account(name=name, email=email, password=password, role="admin"),
        {"name": "Setup", "email": "console"},
    )
    print("Administrator created.")


if __name__ == "__main__":
    main()
