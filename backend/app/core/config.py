from pathlib import Path

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parents[2]  # the backend folder


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BASE_DIR / ".env", extra="ignore")

    # Required: fetched directly from .env (no hardcoded fallback)
    database_url: str
    jwt_secret: SecretStr
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60

    # Optional until you build the AI features
    gemini_api_key: SecretStr | None = None
    ai_model: str = "gemini-2.5-flash"

    # Fetched directly from MERCHANT_UPI_ID and MERCHANT_NAME in .env
    merchant_upi_id: str
    merchant_upi_name: str

    # Fetched directly from WEB_URL and MOBILE_WEB_URL in .env
    web_url: str
    mobile_web_url: str


settings = Settings()
