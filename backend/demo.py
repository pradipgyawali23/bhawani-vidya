"""Compatibility entry point for python -m backend.demo."""

from backend.app.tasks.demo import DOCUMENTS, document, main

__all__ = ["DOCUMENTS", "document", "main"]

if __name__ == "__main__":
    main()
