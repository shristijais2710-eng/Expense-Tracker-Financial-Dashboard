from fastapi import Depends, HTTPException, status, Header
from sqlalchemy.orm import Session
from pydantic import BaseModel
from Backend.database import get_db
import Backend.models as models

# Pydantic models
class UserRegister(BaseModel):
    username: str
    email: str
    password: str

class UserLogin(BaseModel):
    username: str
    password: str

class Token(BaseModel):
    user_id: int
    username: str
    token: str

# Get current user by token
async def get_current_user(authorization: str = Header(None), db: Session = Depends(get_db)):
    if not authorization:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    
    try:
        token = authorization.replace("Bearer ", "")
        user = db.query(models.User).filter(models.User.token == token).first()
        if not user:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
        return user
    except Exception:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")