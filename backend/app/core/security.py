import os
import secrets
from hashlib import sha256

import bcrypt
import jwt
from fastapi import HTTPException

from ..core.config import JWT_ALGORITHM, TOKEN_MINUTES, local_access, signing_key
from ..database.session import query
from .local import WEB_PORT

COOKIE = f"school_session_{WEB_PORT}"

LIFETIME = TOKEN_MINUTES * 60

LOCAL = {"id": None, "name": "Local administrator", "role": "admin", "email": "local"}

DUMMY = bcrypt.hashpw(secrets.token_bytes(24), bcrypt.gensalt(12))


def local_key(value):
    return local_access() and secrets.compare_digest(
        value.encode(), os.environ["ADMIN_KEY"].encode()
    )


def throttle(request, scope, limit, seconds=900):
    address = request.client.host if request.client else "unknown"
    bucket = sha256(
        (scope + address + signing_key()).encode()
    ).hexdigest()
    count = query(
        """INSERT INTO attempts(bucket,hits,expires) VALUES (%s,1,now()+%s*interval '1 second')
        ON CONFLICT(bucket) DO UPDATE SET
          hits=CASE WHEN attempts.expires<=now() THEN 1 ELSE attempts.hits+1 END,
          expires=CASE WHEN attempts.expires<=now() THEN excluded.expires ELSE attempts.expires END
        RETURNING hits""",
        (bucket, seconds),
    )[0]["hits"]
    if count > limit:
        raise HTTPException(
            429,
            "Too many requests. Please try later.",
            headers={"Retry-After": str(seconds)},
        )


def session_id(request):
    try:
        return jwt.decode(
            request.cookies.get(COOKIE, ""),
            signing_key(),
            algorithms=[JWT_ALGORITHM],
            options={"require": ["exp", "jti"]},
        )["jti"]
    except jwt.InvalidTokenError:
        return None


def password_hash(secret):
    password = secret.get_secret_value() if secret else ""
    if len(password.strip()) < 10 or len(password.encode()) > 72:
        raise HTTPException(
            422, "Use at least 10 characters and no more than 72 UTF-8 bytes."
        )
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt(rounds=12)).decode()
