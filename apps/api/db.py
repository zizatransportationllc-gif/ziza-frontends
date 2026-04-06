import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

DEFAULT_DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+psycopg://ziza:ziza@localhost:5432/ziza")


def _build_engine():
    url = DEFAULT_DATABASE_URL
    try:
        return create_engine(url, pool_pre_ping=True)
    except ModuleNotFoundError as exc:
        if "psycopg" not in str(exc):
            raise
        # Unit-test fallback when the postgres driver is unavailable.
        return create_engine("sqlite+pysqlite:///:memory:", pool_pre_ping=True)


engine = _build_engine()
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
