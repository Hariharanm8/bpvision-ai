import logging
from typing import Optional

logger = logging.getLogger("bpvision.notifications")


class NotificationService:
    """Placeholder notification service. Hook into email/push in production."""

    @staticmethod
    async def send_password_reset_email(email: str, token: str, name: Optional[str] = None) -> bool:
        reset_link = f"https://app.bpvision.ai/reset-password?token={token}"
        logger.info(
            "Password reset email for %s: %s",
            email,
            reset_link,
        )
        # In production: use SMTP or SendGrid here
        return True

    @staticmethod
    async def send_welcome_email(email: str, name: Optional[str] = None) -> bool:
        logger.info("Welcome email sent to %s (%s)", email, name or "")
        return True

    @staticmethod
    async def send_alert_notification(user_id: int, message: str) -> bool:
        logger.warning("ALERT for user %d: %s", user_id, message)
        return True
