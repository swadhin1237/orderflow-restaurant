from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import RedirectResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from authlib.integrations.starlette_client import OAuth
from starlette.requests import Request

from app.config import settings
from app.database import get_db
from app.models.user import User, UserRole
from app.schemas.user import UserResponse
from app.utils.auth import create_access_token, get_current_user, is_admin_email

router = APIRouter(prefix="/auth", tags=["Authentication"])

oauth = OAuth()
if settings.google_client_id and settings.google_client_secret:
    oauth.register(
        name="google",
        client_id=settings.google_client_id,
        client_secret=settings.google_client_secret,
        server_metadata_url="https://accounts.google.com/.well-known/openid-configuration",
        client_kwargs={"scope": "openid email profile"},
    )


@router.get("/google")
async def google_login(request: Request):
    """Initiate Google OAuth flow"""
    # In dev mode, redirect to dev login
    if settings.dev_mode:
        return RedirectResponse(url=f"{settings.frontend_url}/auth/callback?dev=true")
    
    redirect_uri = f"{settings.backend_url}/auth/callback"
    return await oauth.google.authorize_redirect(request, redirect_uri)


@router.get("/callback")
async def google_callback(request: Request, db: AsyncSession = Depends(get_db)):
    """Handle Google OAuth callback"""
    try:
        token = await oauth.google.authorize_access_token(request)
        user_info = token.get("userinfo")
        
        if not user_info:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Failed to get user info from Google"
            )
        
        email = user_info.get("email")
        name = user_info.get("name", "")
        picture = user_info.get("picture", "")
        
        # Check if user exists
        result = await db.execute(select(User).where(User.email == email))
        user = result.scalar_one_or_none()
        
        if not user:
            # Create new user
            role = UserRole.ADMIN.value if is_admin_email(email) else UserRole.CUSTOMER.value
            user = User(
                email=email,
                name=name,
                picture=picture,
                role=role
            )
            db.add(user)
            await db.commit()
            await db.refresh(user)
        else:
            # Update user info
            user.name = name
            user.picture = picture
            await db.commit()
        
        # Create JWT token
        access_token = create_access_token(user.id)
        
        # Redirect to frontend with token
        frontend_callback = f"{settings.frontend_url}/auth/callback?token={access_token}"
        return RedirectResponse(url=frontend_callback)
        
    except Exception as e:
        error_redirect = f"{settings.frontend_url}/auth/error?message={str(e)}"
        return RedirectResponse(url=error_redirect)


# Dev mode endpoints
@router.post("/dev/login")
async def dev_login(role: str = "customer", db: AsyncSession = Depends(get_db)):
    """Development mode login - creates test user and returns token"""
    if not settings.dev_mode:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Dev mode is disabled"
        )
    
    if role == "admin":
        email = "admin@example.com"
        name = "Test Admin"
        user_role = UserRole.ADMIN.value
    else:
        email = "customer@example.com"
        name = "Test Customer"
        user_role = UserRole.CUSTOMER.value
    
    # Check if test user exists
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()
    
    if not user:
        user = User(
            email=email,
            name=name,
            picture=None,
            role=user_role
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)
    
    # Create JWT token
    access_token = create_access_token(user.id)
    
    return {"token": access_token, "user": {
        "id": user.id,
        "email": user.email,
        "name": user.name,
        "role": user.role
    }}


@router.get("/dev/status")
async def dev_status():
    """Check if dev mode is enabled"""
    return {"dev_mode": settings.dev_mode}


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    """Get current authenticated user"""
    return current_user


@router.post("/logout")
async def logout():
    """Logout (client should discard token)"""
    return {"message": "Logged out successfully"}

