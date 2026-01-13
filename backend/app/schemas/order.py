from pydantic import BaseModel
from datetime import datetime
from enum import Enum

from app.schemas.menu_item import MenuItemResponse


class OrderItemStatus(str, Enum):
    PENDING = "pending"
    COMPLETED = "completed"


class OrderItemCreate(BaseModel):
    menu_item_id: str
    quantity: int = 1


class OrderItemResponse(BaseModel):
    id: str
    menu_item_id: str
    menu_item: MenuItemResponse
    quantity: int
    status: str
    created_at: datetime
    
    class Config:
        from_attributes = True


class OrderCreate(BaseModel):
    table_number: str
    items: list[OrderItemCreate]


class OrderResponse(BaseModel):
    id: str
    user_id: str
    table_number: str
    items: list[OrderItemResponse]
    created_at: datetime
    
    class Config:
        from_attributes = True


class OrderItemStatusUpdate(BaseModel):
    status: OrderItemStatus

