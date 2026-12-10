from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import declarative_base, sessionmaker
from ..core.config import settings

connect_args = {}
database_url = settings.database_url
if database_url.startswith("postgres://"):
    database_url = database_url.replace("postgres://", "postgresql+psycopg2://", 1)
elif database_url.startswith("postgresql://"):
    database_url = database_url.replace("postgresql://", "postgresql+psycopg2://", 1)

if database_url.startswith("sqlite"):
    connect_args = {"check_same_thread": False}
    engine = create_engine(database_url, connect_args=connect_args)
else:
    # Optimizations for remote PostgreSQL databases (e.g. Supabase)
    engine = create_engine(
        database_url,
        connect_args=connect_args,
        pool_size=5,
        max_overflow=10,
        pool_recycle=1800,
        pool_pre_ping=True,
    )
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
    except Exception as exc:
        print(f"WARNING: Primary PostgreSQL unreachable ({exc}). Falling back to local SQLite.")
        database_url = "sqlite:///./biolens.db"
        engine = create_engine(database_url, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def ensure_database_schema():
    """Safely add missing columns to existing SQLite or PostgreSQL tables on startup."""
    try:
        inspector = inspect(engine)
        if "predictions" in inspector.get_table_names():
            existing_cols = {col["name"] for col in inspector.get_columns("predictions")}
            if "probabilities_json" not in existing_cols:
                with engine.begin() as conn:
                    conn.execute(text("ALTER TABLE predictions ADD COLUMN probabilities_json TEXT"))
    except Exception as exc:
        print(f"Notice: Database schema check skipped: {exc}")


ensure_database_schema()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
