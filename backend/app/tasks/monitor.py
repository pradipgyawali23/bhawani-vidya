"""Exit nonzero if the homepage, browser build or database health check is unavailable."""

import re

import httpx


def check(url):
    with httpx.Client(base_url=url.rstrip("/"), timeout=10, trust_env=False) as client:
        page = client.get("/").raise_for_status()
        script = re.search(r'src="(/assets/[^"]+\.js)"', page.text)
        if not script or not client.get(script[1]).raise_for_status().content:
            raise RuntimeError("Missing website build")
        if client.get("/api/health").raise_for_status().json().get("status") != "ok":
            raise RuntimeError("Database unavailable")
    print("Homepage, JavaScript and database responding")


def main():
    from ..core.config import PUBLIC_URL

    check(PUBLIC_URL)


if __name__ == "__main__":
    main()
