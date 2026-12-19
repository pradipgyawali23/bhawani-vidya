"""Compatibility entry point for python -m backend.create_admin."""

from backend.app.tasks.create_admin import main

if __name__ == "__main__":
    main()
