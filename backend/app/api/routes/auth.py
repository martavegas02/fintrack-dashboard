import os

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.security import create_access_token, hash_password, verify_password
from app.db.database import get_db
from app.models.category import Category
from app.models.user import User
from app.schemas.user import UserCreate, UserOut

GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID")

router = APIRouter(prefix="/auth", tags=["auth"])

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")


class GoogleLoginRequest(BaseModel):
    credential: str


def ensure_default_categories(user_id: int, db: Session) -> None:
    existing = db.query(Category).filter(Category.user_id == user_id).first()
    if existing:
        return

    default_categories = [
        Category(user_id=user_id, name="Vivienda", type="expense"),
        Category(user_id=user_id, name="Alimentación", type="expense"),
        Category(user_id=user_id, name="Transporte", type="expense"),
        Category(user_id=user_id, name="Entretenimiento", type="expense"),
        Category(user_id=user_id, name="Nomina", type="income"),
        Category(user_id=user_id, name="Otros ingresos", type="income"),
    ]
    db.add_all(default_categories)
    db.commit()


@router.post("/register", response_model=UserOut)
def register_user(user: UserCreate, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == user.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    new_user = User(
        email=user.email,
        password_hash=hash_password(user.password),
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    ensure_default_categories(new_user.id, db)
    return new_user


@router.post("/google")
def google_login(payload: GoogleLoginRequest, db: Session = Depends(get_db)):
    if not GOOGLE_CLIENT_ID:
        raise HTTPException(status_code=500, detail="Google login is not configured")

    try:
        payload_info = id_token.verify_oauth2_token(
            payload.credential,
            google_requests.Request(),
            GOOGLE_CLIENT_ID,
        )
    except ValueError as exc:
        raise HTTPException(status_code=401, detail="Invalid Google credential") from exc

    email = payload_info.get("email")
    if not email:
        raise HTTPException(status_code=400, detail="Google account email not available")

    user = db.query(User).filter(User.email == email.lower()).first()
    if user is None:
        user = User(email=email.lower(), password_hash=None)
        db.add(user)
        db.commit()
        db.refresh(user)
    ensure_default_categories(user.id, db)

    token = create_access_token(user.id)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {"id": user.id, "email": user.email},
    }


@router.post("/login")
def login_user(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == form_data.username).first()
    if not user or user.password_hash is None or not verify_password(form_data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    token = create_access_token(user.id)
    return {"access_token": token, "token_type": "bearer"}
