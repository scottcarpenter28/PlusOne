"""FastAPI application factory with CORS middleware."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings


def create_app() -> FastAPI:
    app = FastAPI(
        title='Fitness Tracker API',
        docs_url='/docs',
        redoc_url='/redoc',
    )

    # CORS middleware — accept comma-separated origins for dev flexibility
    allowed = [o.strip() for o in settings.FRONTEND_URL.split(',')] if settings.FRONTEND_URL else []
    app.add_middleware(
        CORSMiddleware,
        allow_origins=allowed,
        allow_credentials=True,
        allow_methods=['*'],
        allow_headers=['*'],
    )

    # Mount routers
    from .routers.auth import router as auth_router  # noqa: F401

    app.include_router(auth_router)

    from .routers.user import router as user_router  # noqa: F401

    app.include_router(user_router)

    from .routers.exercises import router as exercises_router  # noqa: F401

    app.include_router(exercises_router)

    from .routers.records import router as records_router  # noqa: F401

    app.include_router(records_router)

    return app


app = create_app()
