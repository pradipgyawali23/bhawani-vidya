"""Compatibility entry point for python -m backend.backup."""

from backend.app.tasks.backup import backup, main, pg

__all__ = ["backup", "main", "pg"]

if __name__ == "__main__":
    main()
