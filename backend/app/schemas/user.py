from pydantic import BaseModel, EmailStr
from datetime import datetime
from enum import Enum


class UserRole(str, Enum):
    ADMIN = "admin"
    CUSTOMER = "customer"


class UserCreate(BaseModel):
    email: EmailStr
    name: str
    picture: str | None = None
    role: UserRole = UserRole.CUSTOMER


class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    picture: str | None
    role: str
    created_at: datetime
    
    class Config:
        from_attributes = True

