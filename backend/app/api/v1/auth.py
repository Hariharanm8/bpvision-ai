from app.dependencies import CurrentUser, DBSession
from app.schemas.auth import (
    ForgotPasswordRequest,
    GoogleAuthRequest,
    LoginRequest,
    MessageResponse,
    RefreshRequest,
    ResetPasswordRequest,
    TokenResponse,
    UserCreate,
    UserResponse,
    UserUpdate,
)
from app.services.auth_service import AuthService
from fastapi import APIRouter, status


router = APIRouter()


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def register(payload: UserCreate, db: DBSession):
    return await AuthService(db).register(payload)


@router.post("/login", response_model=TokenResponse)
async def login(payload: LoginRequest, db: DBSession):
    return await AuthService(db).login(payload)


@router.post("/google", response_model=TokenResponse)
async def google(payload: GoogleAuthRequest, db: DBSession):
    return await AuthService(db).google_auth(payload)


@router.post("/apple", response_model=MessageResponse, status_code=status.HTTP_501_NOT_IMPLEMENTED)
async def apple_stub():
    return MessageResponse(message="Apple Sign-In is stubbed until Apple Developer credentials are configured.")


@router.post("/refresh", response_model=TokenResponse)
async def refresh(payload: RefreshRequest, db: DBSession):
    return await AuthService(db).refresh_token(payload.refresh_token)


@router.post("/forgot-password", response_model=MessageResponse)
async def forgot_password(payload: ForgotPasswordRequest, db: DBSession):
    await AuthService(db).forgot_password(payload.email)
    return MessageResponse(message="If the email exists, a reset link has been generated.")


@router.post("/reset-password", response_model=MessageResponse)
async def reset_password(payload: ResetPasswordRequest, db: DBSession):
    await AuthService(db).reset_password(payload.token, payload.new_password)
    return MessageResponse(message="Password reset successfully.")


@router.get("/me", response_model=UserResponse)
async def me(current_user: CurrentUser):
    return current_user


@router.put("/me", response_model=UserResponse)
async def update_me(payload: UserUpdate, current_user: CurrentUser, db: DBSession):
    return await AuthService(db).update_profile(current_user, payload)
