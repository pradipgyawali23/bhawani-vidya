"""Compatibility entry point for python -m backend.seed."""

from backend.app.tasks.seed import main

if __name__ == "__main__":
    main()
