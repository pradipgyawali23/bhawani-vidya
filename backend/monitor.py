"""Compatibility entry point for python -m backend.monitor."""

from backend.app.tasks.monitor import check, main

__all__ = ["check", "main"]

if __name__ == "__main__":
    main()
