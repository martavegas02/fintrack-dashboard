from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.routes.transactions import get_current_user
from app.db.database import get_db
from app.models.category import Category
from app.schemas.category import CategoryCreate, CategoryOut

router = APIRouter(prefix="/api/categories", tags=["categories"])


@router.get("", response_model=list[CategoryOut])
def list_categories(current_user_id: int = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(Category).filter(Category.user_id == current_user_id).all()


@router.post("", response_model=CategoryOut)
def create_category(
    category: CategoryCreate,
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    new_category = Category(
        user_id=current_user_id,
        name=category.name,
        type=category.type,
    )
    db.add(new_category)
    db.commit()
    db.refresh(new_category)
    return new_category


@router.put("/{category_id}", response_model=CategoryOut)
def update_category(
    category_id: int,
    update: CategoryCreate,
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    category = db.query(Category).filter(
        Category.id == category_id,
        Category.user_id == current_user_id,
    ).first()
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")

    category.name = update.name
    category.type = update.type
    db.commit()
    db.refresh(category)
    return category


@router.delete("/{category_id}")
def delete_category(
    category_id: int,
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    category = db.query(Category).filter(
        Category.id == category_id,
        Category.user_id == current_user_id,
    ).first()
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    db.delete(category)
    db.commit()
    return {"message": "Category deleted successfully"}
