from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from Backend.database import get_db
from Backend.models import Expense, Income, User
from Backend.auth import get_current_user

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/analytics")
def get_analytics(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    expenses = db.query(Expense).filter(Expense.user_id == user.id).all()
    incomes = db.query(Income).filter(Income.user_id == user.id).all()

    expense_total = sum(float(e.amount) for e in expenses)
    income_total = sum(float(i.amount) for i in incomes)

    category_totals: dict[str, float] = {}
    for expense in expenses:
        category = expense.category or "Uncategorized"
        category_totals[category] = category_totals.get(category, 0.0) + float(expense.amount)

    expenses_by_category = [
        {"category": category, "total": total}
        for category, total in sorted(category_totals.items(), key=lambda item: -item[1])
    ]

    return {
        "username": user.username,
        "income_total": income_total,
        "expense_total": expense_total,
        "balance": income_total - expense_total,
        "expense_count": len(expenses),
        "income_count": len(incomes),
        "expenses_by_category": expenses_by_category,
        "incomes": [
            {"id": income.id, "title": income.title, "amount": float(income.amount)}
            for income in incomes
        ],
        "expenses": [
            {
                "id": expense.id,
                "title": expense.title,
                "amount": float(expense.amount),
                "category": expense.category,
            }
            for expense in expenses
        ],
    }
