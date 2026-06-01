from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel
from Backend.database import get_db
from Backend.models import Expense, User
from Backend.auth import get_current_user

router = APIRouter(prefix="/expenses", tags=["Expenses"])


class ExpenseCreate(BaseModel):
    title: str
    amount: float
    category: str


class ExpenseResponse(BaseModel):
    id: int
    title: str
    amount: float
    category: str
    user_id: int

    class Config:
        from_attributes = True


# ── CREATE EXPENSE ─────────────────────
@router.post("/")
def create_expense(expense_data: ExpenseCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    expense = Expense(
        title=expense_data.title,
        amount=expense_data.amount,
        category=expense_data.category,
        user_id=user.id
    )
    db.add(expense)
    db.commit()
    db.refresh(expense)
    return expense


# ── GET ALL EXPENSES ───────────────────
@router.get("/")
def get_expenses(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return db.query(Expense).filter(Expense.user_id == user.id).all()


# ── DELETE EXPENSE ─────────────────────
@router.delete("/{id}")
def delete_expense(id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    expense = db.query(Expense).filter(Expense.id == id, Expense.user_id == user.id).first()
    if not expense:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Expense not found")
    
    db.delete(expense)
    db.commit()
    return {"message": "Expense deleted"}