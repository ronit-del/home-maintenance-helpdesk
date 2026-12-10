import os
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from pathlib import Path
from fastapi.staticfiles import StaticFiles

from app.core.database import get_db
from app.core.config import settings

from app.routers import *

app = FastAPI(title="Home Maintenance Helpdesk")

allowed_origins: list[str] = []
for raw_urls in (settings.web_url, settings.mobile_web_url):
    for url in raw_urls.split(","):
        clean_url = url.strip().rstrip("/")
        if clean_url and clean_url not in allowed_origins:
            allowed_origins.append(clean_url)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Ensure uploads folder exists and mount it
uploads_path = Path(__file__).resolve().parents[1] / "uploads"
uploads_path.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(uploads_path)), name="uploads")


app.include_router(address.router)
app.include_router(ai_chat.router)
app.include_router(auth.router)
app.include_router(bills.router)
app.include_router(calls.router)
app.include_router(maintenance_requests.router)
app.include_router(messages.router)
app.include_router(notifications.router)
app.include_router(service_catalog.router)
app.include_router(users.router)


@app.get("/health/db")
def health_db(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {"database": "connected"}


@app.get("/health")
def health():
    return {"status": "ok"}
