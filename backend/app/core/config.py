"""Application configuration via environment variables."""

from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "AI-Powered Ethiopian Legal Document Search and Case Information Retrieval System"
    environment: str = "development"
    database_url: str = "postgresql+psycopg://legal@localhost:5432/legal"
    redis_url: str = ""
    secret_key: str = "dev-only-change-me"
    access_token_minutes: int = 60
    access_token_hours: int = 12
    refresh_token_days: int = 14
    cookie_secure: bool = False
    cookie_samesite: str = "lax"
    email_verification_required: bool = False

    admin_email: str = "admin@legal.et"
    admin_password: str = "ChangeMe123!"
    seed_demo: bool = True

    upload_dir: str = "./data/uploads"
    storage_dir: str = "../storage"
    backup_dir: str = "../database/backups"
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"
    max_upload_bytes: int = 25 * 1024 * 1024

    embedding_backend: str = "auto"
    # auto | openai | whisper | huggingface | none
    asr_backend: str = "auto"
    ocr_engine: str = "tesseract"
    ocr_languages: str = "amh+eng"
    ocr_low_confidence_threshold: float = 0.65

    openai_api_key: str = ""
    openai_embedding_model: str = "text-embedding-3-small"
    openai_chat_model: str = "gpt-4o-mini"
    openai_whisper_model: str = "whisper-1"
    answer_with_openai: bool = True

    hf_asr_model: str = "openai/whisper-small"
    st_model: str = "intfloat/multilingual-e5-small"
    whisper_model: str = "base"
    reranker_enabled: bool = True
    reranker_backend: str = "hybrid"
    cross_encoder_model: str = "BAAI/bge-reranker-v2-m3"

    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from: str = "noreply@legal.et"

    # Subscriptions & Ethiopian Payment Gateways (Telebirr / Chapa)
    payment_mode: str = "sandbox"  # sandbox | live
    app_public_url: str = "http://localhost:3000"
    api_public_url: str = "http://127.0.0.1:8000"
    chapa_secret_key: str = ""
    chapa_webhook_secret: str = ""
    chapa_base_url: str = "https://api.chapa.co/v1"
    telebirr_app_id: str = ""
    telebirr_app_key: str = ""
    telebirr_short_code: str = ""
    telebirr_public_key: str = ""
    telebirr_base_url: str = "https://api.ethiotelecom.et"

    @property
    def cors_origin_list(self) -> list[str]:
        return [item.strip() for item in self.cors_origins.split(",") if item.strip()]

    @property
    def storage_root(self) -> Path:
        return Path(self.storage_dir)

    @property
    def original_docs_dir(self) -> Path:
        return self.storage_root / "original_documents"

    @property
    def processed_docs_dir(self) -> Path:
        return self.storage_root / "processed_documents"

    @property
    def temp_dir(self) -> Path:
        return self.storage_root / "temporary"


@lru_cache
def get_settings() -> Settings:
    return Settings()
