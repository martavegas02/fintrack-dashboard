from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
import os
from dotenv import load_dotenv

load_dotenv()

# STORAGE_DATABASE_URL es el nombre que crea la integracion de Neon en Vercel.
DATABASE_URL = os.getenv("DATABASE_URL") or os.getenv("STORAGE_DATABASE_URL")
if not DATABASE_URL:
    # En Vercel el disco no es persistente, así que SQLite perdería los datos.
    if os.getenv("VERCEL"):
        raise RuntimeError("DATABASE_URL must be set in production")
    DATABASE_URL = "sqlite:///./fintrack.db"
# SQLAlchemy no acepta el prefijo postgres:// que dan algunos proveedores.
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://", 1)
connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}

engine = create_engine(DATABASE_URL, connect_args=connect_args, pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
