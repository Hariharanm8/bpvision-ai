import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status

from app.core.security import (
    hash_password,
    verify_password,
    create_token_pair,
    decode_refresh_token,
)
from app.models.user import User
from app.repositories.user_repository import UserRepository
from app.schemas.auth import UserCreate, UserUpdate, LoginRequest, GoogleAuthRequest


def _firebase_verify(id_token: str) -> dict:
    """Verify Firebase ID token and return decoded claims."""
    try:
        import firebase_admin
        from firebase_admin import auth as firebase_auth, credentials
        import os

        if not firebase_admin._apps:
            cred_path = os.getenv("FIREBASE_CREDENTIALS_PATH", "firebase-credentials.json")
            if os.path.exists(cred_path):
                cred = credentials.Certificate(cred_path)
                firebase_admin.initialize_app(cred)
            else:
                raise HTTPException(status_code=400, detail="Firebase not configured")
        decoded = firebase_auth.verify_id_token(id_token)
        return decoded
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Invalid Firebase token: {exc}")


class AuthService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.repo = UserRepository(db)

    async def register(self, data: UserCreate) -> dict:
        existing = await self.repo.get_by_email(data.email)
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Email already registered",
            )
        user = User(
            email=data.email,
            hashed_password=hash_password(data.password),
            full_name=data.full_name,
            phone=data.phone,
            gender=data.gender,
            height_cm=data.height_cm,
            weight_kg=data.weight_kg,
            date_of_birth=data.date_of_birth,
            provider="email",
            is_verified=False,
        )
        user = await self.repo.create(user)
        tokens = create_token_pair(user.id, user.email)
        return {**tokens, "user": user}

    async def login(self, data: LoginRequest) -> dict:
        user = await self.repo.get_by_email(data.email)
        if not user or not user.hashed_password:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
        if not verify_password(data.password, user.hashed_password):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
        if not user.is_active:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account disabled")
        tokens = create_token_pair(user.id, user.email)
        return {**tokens, "user": user}

    async def google_auth(self, data: GoogleAuthRequest) -> dict:
        decoded = _firebase_verify(data.id_token)
        uid = decoded.get("uid")
        email = decoded.get("email", "")
        name = decoded.get("name")
        picture = decoded.get("picture")

        user = await self.repo.get_by_provider_id("google", uid)
        if not user:
            user = await self.repo.get_by_email(email)
            if user:
                await self.repo.update_user(user, provider="google", provider_id=uid, avatar_url=picture)
            else:
                user = User(
                    email=email,
                    full_name=name,
                    avatar_url=picture,
                    provider="google",
                    provider_id=uid,
                    is_verified=True,
                )
                user = await self.repo.create(user)
        tokens = create_token_pair(user.id, user.email)
        return {**tokens, "user": user}

    async def refresh_token(self, refresh_token: str) -> dict:
        payload = decode_refresh_token(refresh_token)
        if not payload:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")
        user_id = int(payload.get("sub"))
        user = await self.repo.get_by_id(user_id)
        if not user or not user.is_active:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
        tokens = create_token_pair(user.id, user.email)
        return {**tokens, "user": user}

    async def forgot_password(self, email: str) -> bool:
        user = await self.repo.get_by_email(email)
        if not user:
            return True  # Don't reveal existence
        token = secrets.token_urlsafe(32)
        expires = datetime.now(timezone.utc) + timedelta(hours=1)
        await self.repo.update_user(user, reset_token=token, reset_token_expires=expires)
        # TODO: send email – NotificationService would do this
        return True

    async def reset_password(self, token: str, new_password: str) -> bool:
        user = await self.repo.get_by_reset_token(token)
        if not user:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or expired reset token")
        await self.repo.update_user(
            user,
            hashed_password=hash_password(new_password),
            reset_token=None,
            reset_token_expires=None,
        )
        return True

    async def update_profile(self, user: User, data: UserUpdate) -> User:
        update_data = data.model_dump(exclude_none=True)
        return await self.repo.update_user(user, **update_data)
