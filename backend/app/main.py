from datetime import datetime, timedelta

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.security import create_access_token, hash_password
from app.db.database import Base, SessionLocal, engine
from app.api.routes.auth import router as auth_router
from app.api.routes.categories import router as categories_router
from app.api.routes.transactions import router as transactions_router
from app.models.category import Category
from app.models.transaction import Transaction
from app.models.user import User


def ensure_user_password_hash_is_nullable() -> None:
    if engine.dialect.name != "sqlite":
        return

    with engine.begin() as conn:
        table_info = conn.exec_driver_sql("PRAGMA table_info(users)").fetchall()
        if not table_info:
            return

        password_hash_col = next((column for column in table_info if column[1] == "password_hash"), None)
        if password_hash_col is None or password_hash_col[3] == 0:
            return

        conn.exec_driver_sql("ALTER TABLE users RENAME TO users_old")
        conn.exec_driver_sql(
            """
            CREATE TABLE users (
                id INTEGER NOT NULL PRIMARY KEY,
                email VARCHAR NOT NULL UNIQUE,
                password_hash VARCHAR,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        conn.exec_driver_sql(
            """
            INSERT INTO users (id, email, password_hash, created_at)
            SELECT id, email, password_hash, created_at
            FROM users_old
            """
        )
        conn.exec_driver_sql("DROP TABLE users_old")


Base.metadata.create_all(bind=engine)
ensure_user_password_hash_is_nullable()


def seed_demo_user() -> User:
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.email == "demo@fintrack.app").first()
        if user is None:
            user = User(email="demo@fintrack.app", password_hash=hash_password("password123"))
            db.add(user)
            db.commit()
            db.refresh(user)

        if not db.query(Category).filter(Category.user_id == user.id).first():
            categories = [
                Category(user_id=user.id, name="Vivienda", type="expense"),
                Category(user_id=user.id, name="Alimentación", type="expense"),
                Category(user_id=user.id, name="Transporte", type="expense"),
                Category(user_id=user.id, name="Entretenimiento", type="expense"),
                Category(user_id=user.id, name="Nomina", type="income"),
            ]
            db.add_all(categories)
            db.commit()

        created_categories = db.query(Category).filter(Category.user_id == user.id).all()
        category_lookup = {category.name: category for category in created_categories}

        if not db.query(Transaction).filter(Transaction.user_id == user.id).first():
            base = datetime.utcnow()
            transaction_seed = [
                Transaction(user_id=user.id, category_id=category_lookup["Vivienda"].id, amount=-1200.0, description="Pago de alquiler", date=base - timedelta(days=2)),
                Transaction(user_id=user.id, category_id=category_lookup["Nomina"].id, amount=3800.0, description="Nómina", date=base - timedelta(days=5)),
                Transaction(user_id=user.id, category_id=category_lookup["Alimentación"].id, amount=-240.0, description="Supermercado", date=base - timedelta(days=6)),
                Transaction(user_id=user.id, category_id=category_lookup["Transporte"].id, amount=-90.0, description="Gasolina", date=base - timedelta(days=8)),
                Transaction(user_id=user.id, category_id=category_lookup["Entretenimiento"].id, amount=-160.0, description="Streaming y ocio", date=base - timedelta(days=10)),
            ]
            db.add_all(transaction_seed)
            db.commit()

        db.refresh(user)
        return user
    finally:
        db.close()


app = FastAPI(title="FinTrack API", version="0.1.0")


@app.on_event("startup")
def startup_event() -> None:
    seed_demo_user()


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(categories_router)
app.include_router(transactions_router)


@app.post("/auth/demo", tags=["auth"])
def demo_login():
    # Vuelve a crear los datos de ejemplo si algún visitante los ha borrado todos.
    user = seed_demo_user()
    return {
        "access_token": create_access_token(user.id),
        "token_type": "bearer",
        "user": {"id": user.id, "email": user.email},
    }


@app.get("/health")
def health_check():
    return {"status": "ok"}
