# ETDS — Electricity Theft Detection System
Modular starter: React/Vite frontend, FastAPI backend, PostgreSQL-ready database,
JWT administrator login, device registry, capability-aware telemetry ingestion,
WebSocket live updates, alert workflow and transparent demo anomaly rules.

## Included
- Responsive dashboard with dark/light theme
- FastAPI REST API + WebSocket stream
- PostgreSQL via Docker Compose; SQLite fallback
- Device registration and per-device API keys
- Dynamic capability registry and telemetry history
- Alerts with acknowledge/resolve workflow
- Sample telemetry simulator
- Device protocol documentation

## Important
This is a monitoring/demo platform, not utility-grade protection equipment. Use simulated
or isolated low-voltage data. No direct control or disconnection of real electricity supply.
Field deployment requires utility authorization, certified equipment, safety review,
cybersecurity review and validated detection performance.

New devices must implement the documented payload and have compatible firmware/decoder.
The dashboard renders registered capabilities dynamically; arbitrary hardware cannot
be discovered without a supported integration.
