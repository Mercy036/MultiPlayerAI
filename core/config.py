from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    """
    Centralized configuration for models, APIs, and other tangible data.
    These default values can be overridden by variables in the .env file.
    """
    # LLM Settings
    primary_model_provider: str = "google_genai"
    primary_model_name: str = "gemini-3.7-flash"
    primary_model_temperature: float = 0.0
    
    fallback_model_provider: str = "groq"
    fallback_model_name: str = "llama3-70b-8192"
    fallback_model_temperature: float = 0.0

    # API Keys (Loaded automatically from environment/.env)
    google_api_key: str = ""
    groq_api_key: str = ""

    # Database Settings
    database_url: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/multiplayer_db"

    # Other Configs
    langchain_tracing_v2: bool = False
    
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

# Global settings instance
settings = Settings()
