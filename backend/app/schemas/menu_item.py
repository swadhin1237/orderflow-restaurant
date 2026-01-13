from pydantic import BaseModel
from datetime import datetime
from decimal import Decimal


class MenuItemCreate(BaseModel):
    name: str
    description: str | None = None
    price: Decimal
    category: str
    image_url: str | None = None
    is_available: bool = True


class MenuItemUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    price: Decimal | None = None
    category: str | None = None
    image_url: str | None = None
    is_available: bool | None = None


class MenuItemResponse(BaseModel):
    id: str
    name: str
    description: str | None
    price: Decimal
    category: str
    image_url: str | None
    is_available: bool
    created_at: datetime
    
    class Config:
        from_attributes = True

