from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.database import Base, engine, SessionLocal
from app.core.security import hash_password
from app.models import User
from app.api.routes import router
from app.services.live import live

app = FastAPI(title=settings.app_name, version="0.1.0")
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origin_list,
                   allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

@app.on_event("startup")
def startup():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if not db.query(User).filter(User.username == settings.admin_username).first():
            db.add(User(username=settings.admin_username,
                        password_hash=hash_password(settings.admin_password), role="admin"))
            db.commit()
    finally:
        db.close()

app.include_router(router)

@app.get("/")
def root():
    return {"name": "ETDS API", "docs": "/docs", "health": "/api/health"}

@app.websocket("/ws/live")
async def websocket_live(ws: WebSocket):
    await live.connect(ws)
    try:
        while True:
            await ws.receive_text()
    except WebSocketDisconnect:
        await live.disconnect(ws)
