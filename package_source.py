"""Produce a source handover archive from explicit project paths only."""

import hashlib
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parent
FILES = (
    "local-settings.json",
    "README.md",
    "ruff.toml",
    "ENVIRONMENT.md",
    ".vercelignore",
    "backend/.env.example",
    "frontend/.env.example",
    "backend/.vercelignore",
    "frontend/.vercelignore",
    "backend/.gitignore",
    "frontend/.gitignore",
    "backend/vercel.json",
    "frontend/vercel.json",
    "frontend/middleware.ts",
    ".gitignore",
    ".gitattributes",
    ".vscode/tasks.json",
    "run.py",
    "release_checks.py",
    "smoke.py",
    "package_source.py",
    "backend/*.py",
    "backend/requirements.txt",
    "backend/app/**/*.py",
    "backend/app/**/*.sql",
    "backend/app/docs/index.html",
    "backend/app/docs/static/*.css",
    "backend/app/docs/static/*.js",
    "backend/app/docs/static/LICENSE",
    "backend/app/docs/static/NOTICE",
    "backend/app/docs/static/swagger-ui-bundle.js.LICENSE.txt",
    "backend/demo_assets/*.jpg",
    "backend/tests/*.py",
    "frontend/package.json",
    "frontend/package-lock.json",
    "frontend/index.html",
    "frontend/*.mjs",
    "frontend/vite.config.js",
    "frontend/tests/*.mjs",
    "frontend/src/**/*.jsx",
    "frontend/src/**/*.js",
    "frontend/src/**/*.css",
    "frontend/src/**/*.json",
    "frontend/public/*.png",
    "frontend/public/**/*.webp",
    "frontend/public/*.jpg",
    "frontend/public/*.svg",
    "docs/*.md",
    "docs/images/*.png",
    "deploy/*.service",
    "deploy/*.timer",
    "deploy/*.conf",
    "deploy/*.sh",
)


def main():
    files = set()
    for pattern in FILES:
        matches = list(ROOT.glob(pattern))
        if not matches:
            raise SystemExit(f"Missing {pattern}")
        for path in matches:
            if path.resolve() != path or not path.is_file():
                raise SystemExit(f"Unexpected file type {path.name}")
            files.add(path.relative_to(ROOT))
    folder = ROOT / ".local" / "handover"
    folder.mkdir(parents=True, exist_ok=True)
    target = folder / "Bhawani-Vidyapeeth-source.zip"
    manifest = {}
    with ZipFile(target, "w", compression=ZIP_DEFLATED) as archive:
        for path in sorted(files):
            data = (ROOT / path).read_bytes()
            manifest[path.as_posix()] = hashlib.sha256(data).hexdigest()
            archive.writestr(path.as_posix(), data)
        archive.writestr("SHA256.json", json.dumps(manifest, indent=2))
    with ZipFile(target) as archive:
        for name, digest in json.loads(archive.read("SHA256.json")).items():
            if hashlib.sha256(archive.read(name)).hexdigest() != digest:
                raise RuntimeError(f"Archive mismatch for {name}")
    print(target, len(manifest), "files verified")


if __name__ == "__main__":
    main()
