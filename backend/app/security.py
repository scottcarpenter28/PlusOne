"""JWT utilities: token creation, verification."""

from datetime import datetime, timedelta
import secrets
from typing import Any

from jose import jwt
from jose.exceptions import JWTError
from passlib.context import CryptContext

from .config import settings

pwd_context = CryptContext(schemes=['bcrypt'], deprecated='auto')


def create_access_token(subject: str | int) -> str:
    """Create a JWT access token."""
    expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode = {'exp': expire, 'sub': str(subject)}
    return jwt.encode(to_encode, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def decode_access_token(token: str) -> str | None:
    """Decode a JWT access token and return the subject claim."""
    try:
        payload = jwt.decode(
            token,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM],
        )
        return payload.get('sub')
    except JWTError:
        return None
    except Exception:  # catch any unexpected pyjwt/jose errors
        return None


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


# ---- Refresh token helpers ----

REFRESH_TOKEN_EXPIRE_DAYS = 7


def generate_refresh_token() -> str:
    """Generate a cryptographically secure random refresh token."""
    return secrets.token_hex(32)


def hash_refresh_token(token: str) -> str:
    """Hash a refresh token for safe storage in the database."""
    return pwd_context.hash(token)


def verify_refresh_token(stored_hash: str, plain_token: str) -> bool:
    """Verify a refresh token against its stored hash."""
    return pwd_context.verify(plain_token, stored_hash)
