from datetime import datetime
from pydantic import BaseModel
from typing import Optional


class TransactionBase(BaseModel):
    category_id: int
    amount: float
    description: str
    date: datetime


class TransactionCreate(TransactionBase):
    pass


class TransactionOut(TransactionBase):
    id: int
    user_id: int

    class Config:
        from_attributes = True
