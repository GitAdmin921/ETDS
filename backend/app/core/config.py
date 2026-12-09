from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    app_name: str = "ETDS API"
    app_env: str = "development"
    secret_key: str = "development-only-change-me"
    admin_username: str = "admin"
    admin_password: str = "ChangeThis-Immediately-123!"
    device_registration_key: str = "development-registration-key"
    database_url: str = "sqlite:///./etds.db"
    cors_origins: str = "http://localhost:5173"
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def cors_origin_list(self):
        return [v.strip() for v in self.cors_origins.split(",") if v.strip()]

settings = Settings()
