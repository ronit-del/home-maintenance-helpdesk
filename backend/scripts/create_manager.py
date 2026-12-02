import sys
from getpass import getpass

from sqlalchemy import select

from app.core.database import SessionLocal
from app.core.security import hash_password
from app.models import User, UserRole

name = input("Name: ").strip()
email = input("Email: ").strip().lower()
password = getpass("Password (min 8 characters): ")
if len(password) < 8:
    sys.exit("Password is too short")

with SessionLocal() as db:
    if db.scalar(select(User).where(User.email == email)):
        sys.exit("That email already exists")
    db.add(
        User(
            name=name,
            email=email,
            role=UserRole.MANAGER,
            password_hash=hash_password(password),
        )
    )
    db.commit()
print("Manager created")
