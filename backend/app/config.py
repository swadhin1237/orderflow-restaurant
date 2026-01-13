from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    # Database - uses SQLite locally, PostgreSQL in production
    database_url: str = "sqlite+aiosqlite:///./restaurant.db"
    
    # Google OAuth
    google_client_id: str = ""
    google_client_secret: str = ""
    
    # JWT
    jwt_secret: str = "your-super-secret-jwt-key-change-in-production"
    jwt_algorithm: str = "HS256"
    jwt_expiration_hours: int = 24
    
    # App
    frontend_url: str = "http://localhost:5173"
    backend_url: str = "http://localhost:8000"
    
    # Admin emails (comma-separated list of emails that should be admin)
    admin_emails: str = ""
    
    # Development mode - enables test users without Google OAuth
    # Set to false in production!
    dev_mode: bool = False
    
    class Config:
        env_file = ".env"
        extra = "allow"


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()

