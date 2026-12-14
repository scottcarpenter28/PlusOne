"""Shared dependencies: database session and auth."""

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import JWTError
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from .config import settings
from .security import decode_access_token


# Lazy engine initialization (avoids issues if config changes)
_engine = None


def _get_engine():
    global _engine
    if _engine is None:
        _engine = create_engine(settings.DATABASE_URL)
    return _engine


def get_db():
    """Yield a SQLAlchemy session scoped to the request lifecycle."""
    engine = _get_engine()
    SessionLocal = sessionmaker(bind=engine, class_=Session)
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# Bearer token scheme (used in get_current_user)
security = HTTPBearer()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
) -> str:
    """Extract and verify the JWT bearer token, returning the subject claim."""
    token = credentials.credentials
    payload = decode_access_token(token)
    if payload is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        )
    return payload
