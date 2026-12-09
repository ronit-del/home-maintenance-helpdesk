import sys
from pathlib import Path
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.database import Base, get_db
from app.core.security import hash_password
from app.main import app
from app.models import Address, Category, Subcategory, User, UserRole
from app.models.service_catalog import PricingType

SQLALCHEMY_TEST_URL = "sqlite://"

engine = create_engine(
    SQLALCHEMY_TEST_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(bind=engine, autoflush=False)


@pytest.fixture()
def db():
    Base.metadata.create_all(bind=engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def client(db):
    def override_get_db():
        try:
            yield db
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture()
def seed_actors(db):
    addr = Address(
        area_locality="Navrangpura",
        city="Ahmedabad",
        state="Gujarat",
        country="India",
        postal_code="380009",
    )
    db.add(addr)
    db.flush()

    manager = User(
        name="Manager One",
        email="manager@test.com",
        password_hash=hash_password("Pass1234!"),
        role=UserRole.MANAGER,
        address_id=addr.id,
    )
    tech = User(
        name="Tech One",
        email="tech@test.com",
        password_hash=hash_password("Pass1234!"),
        role=UserRole.TECHNICIAN,
        address_id=addr.id,
        upi_id="techone@upi",
    )
    resident = User(
        name="Resident One",
        email="resident@test.com",
        password_hash=hash_password("Pass1234!"),
        role=UserRole.RESIDENT,
        address_id=addr.id,
    )
    cat = Category(name="Plumbing", slug="plumbing", is_active=True)
    db.add_all([manager, tech, resident, cat])
    db.flush()
    addr.user_id = resident.id

    sub = Subcategory(
        category_id=cat.id,
        name="Tap Repair",
        base_price=150,
        pricing_type=PricingType.FIXED,
        unit_label="tap",
        min_quantity=1,
        is_active=True,
    )
    db.add(sub)
    db.commit()
    return {
        "manager": manager,
        "tech": tech,
        "resident": resident,
        "category": cat,
        "subcategory": sub,
        "address": addr,
    }
