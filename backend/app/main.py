from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.database import get_db

from app.routers import *

app = FastAPI(title="Home Maintenance Helpdesk")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5175",
        "http://localhost:8081",
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(address.router)
app.include_router(auth.router)
app.include_router(bills.router)
app.include_router(maintenance_requests.router)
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
