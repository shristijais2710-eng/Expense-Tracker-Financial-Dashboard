from sqlalchemy import Column, Integer, String, Float, ForeignKey
from sqlalchemy.orm import relationship
from Backend.database import Base


# ── User Table ─────────────────────────────
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True)
    username = Column(String, unique=True, index=True)
    email = Column(String, unique=True, index=True)
    password = Column(String)
    token = Column(String, default="")

    # relationship
    expenses = relationship("Expense", back_populates="user")
    incomes = relationship("Income", back_populates="user")


# ── Expense Table ──────────────────────────
class Expense(Base):
    __tablename__ = "expenses"

    id = Column(Integer, primary_key=True)
    title = Column(String)
    amount = Column(Float)
    category = Column(String)

    user_id = Column(Integer, ForeignKey("users.id"))

    # relationship
    user = relationship("User", back_populates="expenses")

# ── Income Table ───────────────────────────
class Income(Base):
    __tablename__ = "incomes"

    id = Column(Integer, primary_key=True)
    title = Column(String)
    amount = Column(Float)

    user_id = Column(Integer, ForeignKey("users.id"))
    user = relationship("User", back_populates="incomes")
    