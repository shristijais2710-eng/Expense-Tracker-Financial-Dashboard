from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel
from Backend.database import get_db
from Backend.models import Income, User
from Backend.auth import get_current_user

router = APIRouter(prefix="/incomes", tags=["Incomes"])


class IncomeCreate(BaseModel):
    title: str
    amount: float


class IncomeResponse(BaseModel):
    id: int
    title: str
    amount: float
    user_id: int

    class Config:
        from_attributes = True


# ── CREATE INCOME ─────────────────────
@router.post("/")
def create_income(income_data: IncomeCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    income = Income(
        title=income_data.title,
        amount=income_data.amount,
        user_id=user.id
    )
    db.add(income)
    db.commit()
    db.refresh(income)
    return income


# ── GET ALL INCOMES ───────────────────
@router.get("/")
def get_incomes(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return db.query(Income).filter(Income.user_id == user.id).all()


# ── DELETE INCOME ─────────────────────
@router.delete("/{id}")
def delete_income(id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    income = db.query(Income).filter(Income.id == id, Income.user_id == user.id).first()
    if not income:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Income not found")

    db.delete(income)
    db.commit()
    return {"message": "Income deleted"}
