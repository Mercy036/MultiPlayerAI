import json
import os
from pydantic_settings import BaseSettings, SettingsConfigDict
from dotenv import load_dotenv

# Load .env explicitly into os.environ so LangChain's global init_chat_model detects it
load_dotenv()

class Settings(BaseSettings):
    """
    Centralized configuration for models, APIs, and other tangible data.
    These default values can be overridden by variables in the .env file.
    """
    # LLM Settings
    primary_model_provider: str = "google_genai"
    primary_model_name: str = "gemini-3.6-flash"
    primary_model_temperature: float = 0.0
    
    fallback_model_provider: str = "groq"
    fallback_model_name: str = "llama3-70b-8192"
    fallback_model_temperature: float = 0.0

    # API Keys (Loaded automatically from environment/.env)
    google_api_key: str = ""
    groq_api_key: str = ""

    # Database Settings
    database_url: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/multiplayer_db"

    # Observability & Tracing (LangSmith)
    langchain_tracing_v2: bool = False
    langchain_api_key: str = ""
    langchain_project: str = "multiplayer-ai-dev"
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

def load_settings() -> Settings:
    config_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "config", "app_config.json")
    if os.path.exists(config_path):
        with open(config_path, "r") as f:
            data = json.load(f)
            flat_data = {
                "primary_model_provider": data.get("llm", {}).get("primary", {}).get("provider", "google_genai"),
                "primary_model_name": data.get("llm", {}).get("primary", {}).get("model_name", "gemini-2.5-flash"),
                "primary_model_temperature": data.get("llm", {}).get("primary", {}).get("temperature", 0.0),
                "fallback_model_provider": data.get("llm", {}).get("fallback", {}).get("provider", "groq"),
                "fallback_model_name": data.get("llm", {}).get("fallback", {}).get("model_name", "llama3-70b-8192"),
                "fallback_model_temperature": data.get("llm", {}).get("fallback", {}).get("temperature", 0.0),
                "database_url": data.get("database", {}).get("url", "postgresql+asyncpg://postgres:postgres@localhost:5432/multiplayer_db"),
                "langchain_tracing_v2": data.get("langchain", {}).get("tracing_v2", False)
            }
            return Settings(**flat_data)
    return Settings()

# Global settings instance
settings = load_settings()

# Activate LangSmith tracing by pushing into os.environ
# LangChain auto-detects these environment variables for trace instrumentation
if settings.langchain_tracing_v2:
    os.environ["LANGCHAIN_TRACING_V2"] = "true"
    if settings.langchain_api_key:
        os.environ["LANGCHAIN_API_KEY"] = settings.langchain_api_key
    if settings.langchain_project:
        os.environ["LANGCHAIN_PROJECT"] = settings.langchain_project
