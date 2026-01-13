from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.models.order import Order, OrderItem, OrderItemStatus
from app.models.user import User
from app.schemas.order import OrderResponse, OrderItemStatusUpdate
from app.utils.auth import get_admin_user

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get("/orders", response_model=list[OrderResponse])
async def get_all_orders(
    active_only: bool = True,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_admin_user)
):
    """Get all orders (admin only)"""
    query = select(Order).options(
        selectinload(Order.items).selectinload(OrderItem.menu_item)
    )
    
    if active_only:
        # Get orders that have at least one pending item
        subquery = (
            select(OrderItem.order_id)
            .where(OrderItem.status == OrderItemStatus.PENDING.value)
            .distinct()
        )
        query = query.where(Order.id.in_(subquery))
    
    query = query.order_by(Order.created_at.desc())
    
    result = await db.execute(query)
    return result.scalars().all()


@router.patch("/orders/{order_id}/items/{item_id}")
async def update_order_item_status(
    order_id: str,
    item_id: str,
    status_update: OrderItemStatusUpdate,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_admin_user)
):
    """Update order item status (admin only)"""
    result = await db.execute(
        select(OrderItem)
        .where(OrderItem.id == item_id, OrderItem.order_id == order_id)
    )
    order_item = result.scalar_one_or_none()
    
    if not order_item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order item not found"
        )
    
    order_item.status = status_update.status.value
    await db.commit()
    
    return {"message": "Order item status updated", "status": status_update.status}


@router.get("/orders/{order_id}", response_model=OrderResponse)
async def get_order_admin(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_admin_user)
):
    """Get a specific order (admin only)"""
    result = await db.execute(
        select(Order)
        .where(Order.id == order_id)
        .options(
            selectinload(Order.items).selectinload(OrderItem.menu_item)
        )
    )
    order = result.scalar_one_or_none()
    
    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found"
        )
    
    return order


@router.get("/stats")
async def get_stats(
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_admin_user)
):
    """Get order statistics (admin only)"""
    # Total orders
    total_orders_result = await db.execute(select(Order))
    total_orders = len(total_orders_result.scalars().all())
    
    # Pending items
    pending_result = await db.execute(
        select(OrderItem).where(OrderItem.status == OrderItemStatus.PENDING.value)
    )
    pending_items = len(pending_result.scalars().all())
    
    # Completed items
    completed_result = await db.execute(
        select(OrderItem).where(OrderItem.status == OrderItemStatus.COMPLETED.value)
    )
    completed_items = len(completed_result.scalars().all())
    
    return {
        "total_orders": total_orders,
        "pending_items": pending_items,
        "completed_items": completed_items
    }

