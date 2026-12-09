from datetime import datetime, timedelta, timezone
from jose import jwt, JWTError
from passlib.context import CryptContext
from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.database import get_db
from app.models import User

pwd = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

def hash_password(value: str) -> str:
    return pwd.hash(value)

def verify_password(value: str, hashed: str) -> bool:
    return pwd.verify(value, hashed)

def token_for(username: str) -> str:
    exp = datetime.now(timezone.utc) + timedelta(hours=12)
    return jwt.encode({"sub": username, "exp": exp}, settings.secret_key, algorithm="HS256")

def current_user(token: str = Depends(oauth), db: Session = Depends(get_db)):
    try:
        username = jwt.decode(token, settings.secret_key, algorithms=["HS256"]).get("sub")
    except JWTError:
        username = None
    user = db.query(User).filter(User.username == username, User.is_active.is_(True)).first() if username else None
    if not user:
        raise HTTPException(status_code=401, detail="Invalid or expired login")
    return user

def admin_user(user=Depends(current_user)):
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Administrator permission required")
    return user
