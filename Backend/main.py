from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from Backend.database import engine, Base, get_db
from Backend import models as models
from Backend.routes import user, expense, income, dashboard
from sqlalchemy.orm import Session
from fastapi import Depends
from sqlalchemy import func
from Backend.models import Expense, Income

BASE_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = BASE_DIR / "frontend"

# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI()

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount frontend static files
app.mount("/static", StaticFiles(directory=FRONTEND_DIR), name="static")

# Include routers
app.include_router(user.router)
app.include_router(expense.router)
app.include_router(income.router)
app.include_router(dashboard.router)

@app.get("/")
def root():
    return FileResponse(FRONTEND_DIR / "index.html")

@app.get("/dashboard")
def dashboard():
    return FileResponse(FRONTEND_DIR / "dashboard.html")


@app.get("/records")
def records_page():
    return FileResponse(FRONTEND_DIR / "record.html")


@app.get('/api/data')
def api_data(db: Session = Depends(get_db)):
    # Aggregate expense totals, income totals, and counts from the DB
    expense_total = db.query(func.coalesce(func.sum(Expense.amount), 0.0)).scalar()
    income_total = db.query(func.coalesce(func.sum(Income.amount), 0.0)).scalar()
    expense_count = db.query(func.count(Expense.id)).scalar()
    income_count = db.query(func.count(Income.id)).scalar()

    expenses_by_category = [
        {"category": category or "Uncategorized", "total": float(total)}
        for category, total in db.query(Expense.category, func.coalesce(func.sum(Expense.amount), 0.0)).group_by(Expense.category)
    ]

    return {
        "expenses_by_category": expenses_by_category,
        "expense_total": float(expense_total or 0.0),
        "income_total": float(income_total or 0.0),
        "expense_count": int(expense_count or 0),
        "income_count": int(income_count or 0),
    }


