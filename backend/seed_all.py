import os
import sys
from decimal import Decimal
from datetime import datetime
from sqlalchemy import select
from sqlalchemy.orm import Session

# Adjust import paths depending on your backend folder structure
# Usually runs with current folder in path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.core.database import SessionLocal
from app.core.security import hash_password
from app.models.user import User, UserRole
from app.models.address import Address
from app.models.service_catalog import Category, Subcategory, ServiceAddon, PricingType

# ==========================================
# 1. SAMPLE OUT-OF-ASIA ADDRESSES & USERS DATA
# ==========================================

OUT_OF_ASIA_ADDRESSES = [
    # US Address
    {
        "label": "Apartment Suite",
        "flat_number": "Apt 4B",
        "building_number": "120",
        "area_locality": "Upper West Side",
        "landmark": "Near Central Park",
        "city": "New York",
        "state": "New York",
        "country": "United States",
        "postal_code": "10024",
    },
    # UK Address
    {
        "label": "Townhouse",
        "flat_number": "Flat 3",
        "building_number": "15-17",
        "area_locality": "Islington",
        "landmark": "Opposite Highbury Fields",
        "city": "London",
        "state": "Greater London",
        "country": "United Kingdom",
        "postal_code": "N5 1QP",
    },
    # Australia Address
    {
        "label": "Terrace House",
        "flat_number": "G02",
        "building_number": "88",
        "area_locality": "Surry Hills",
        "landmark": "Behind Prince Alfred Park",
        "city": "Sydney",
        "state": "New South Wales",
        "country": "Australia",
        "postal_code": "2010",
    },
    # Canada Address
    {
        "label": "Condo Unit",
        "flat_number": "Unit 1205",
        "building_number": "350",
        "area_locality": "Downtown",
        "landmark": "Near Rogers Centre",
        "city": "Toronto",
        "state": "Ontario",
        "country": "Canada",
        "postal_code": "M5V 3W8",
    },
    # USA Technician Base
    {
        "label": "Work Station",
        "flat_number": "Bay 2",
        "building_number": "4500",
        "area_locality": "Industrial District",
        "landmark": "Next to Freight Depot",
        "city": "New York",
        "state": "New York",
        "country": "United States",
        "postal_code": "10001",
    },
    # UK Technician Base
    {
        "label": "Depot 1",
        "flat_number": "Unit B",
        "building_number": "8",
        "area_locality": "Camden",
        "landmark": "Behind Camden Market",
        "city": "London",
        "state": "Greater London",
        "country": "United Kingdom",
        "postal_code": "NW1 8AB",
    },
]

USERS_TO_SEED = [
    # MANAGERS
    {
        "name": "Sarah Jenkins",
        "email": "sarah.manager@helpdesk.com",
        "phone": "+15550199",
        "role": UserRole.MANAGER,
        "password": "strong_password_123",
        "address_index": 0,  # New York address
    },
    {
        "name": "Alistair Vance",
        "email": "alistair.manager@helpdesk.co.uk",
        "phone": "+447700900077",
        "role": UserRole.MANAGER,
        "password": "manager_secure_456",
        "address_index": 1,  # London address
    },
    # RESIDENTS
    {
        "name": "John Doe",
        "email": "john.resident@helpdesk.com",
        "phone": "+15558291",
        "role": UserRole.RESIDENT,
        "password": "resident_pass_1",
        "address_index": 0,  # New York address
    },
    {
        "name": "Emily Watson",
        "email": "emily.resident@helpdesk.co.uk",
        "phone": "+447700900123",
        "role": UserRole.RESIDENT,
        "password": "resident_pass_2",
        "address_index": 1,  # London address
    },
    {
        "name": "Lachlan Murray",
        "email": "lachlan.res@helpdesk.com.au",
        "phone": "+61298765432",
        "role": UserRole.RESIDENT,
        "password": "resident_pass_3",
        "address_index": 2,  # Sydney address
    },
    {
        "name": "Marc-Andre Roy",
        "email": "roy.resident@helpdesk.ca",
        "phone": "+14165550192",
        "role": UserRole.RESIDENT,
        "password": "resident_pass_4",
        "address_index": 3,  # Toronto address
    },
    # TECHNICIANS
    {
        "name": "Bob Miller",
        "email": "bob.plumber@helpdesk.com",
        "phone": "+15551234",
        "role": UserRole.TECHNICIAN,
        "password": "technician_pass_1",
        "address_index": 4,  # US Tech Base
    },
    {
        "name": "Dave Sparks",
        "email": "dave.electrician@helpdesk.co.uk",
        "phone": "+447700900999",
        "role": UserRole.TECHNICIAN,
        "password": "technician_pass_2",
        "address_index": 5,  # UK Tech Base
    },
]


# ==========================================
# 2. CATEGORIES, SUB-CATEGORIES, & ADD-ONS DATA
# ==========================================

CATALOG_DATA = [
    {
        "name": "Cleaning & Sanitation",
        "slug": "cleaning-sanitation",
        "description": "Comprehensive indoor and outdoor cleaning, deep sanitization, and specialized home refresh services.",
        "icon": "broom",
        "sort_order": 1,
        "subcategories": [
            {
                "name": "Full Home Deep Cleaning",
                "description": "Thorough scrubbing of floors, walls, interior windows, cobweb removal, and bathroom/kitchen sterilization.",
                "base_price": Decimal("149.00"),  # Standard USD/GBP comparable rate
                "pricing_type": PricingType.PER_ROOM,
                "unit_label": "room",
                "min_quantity": 2,
                "addons": [
                    {
                        "name": "High-Pressure Balcony & Patio Wash",
                        "description": "Deep cleaning exterior floor grilles, railings, and glass barrier using a jet wash.",
                        "price": Decimal("49.00"),
                    },
                    {
                        "name": "Pet Hair Deep Extraction",
                        "description": "Specialized upholstery, carpet, and seam vacuuming to clear heavy pet dander and dander/fur.",
                        "price": Decimal("35.00"),
                    },
                ],
            },
            {
                "name": "Hourly Maid Service",
                "description": "Trained household cleaning support for everyday chores: dusting, wiping, mopping, and folding.",
                "base_price": Decimal("25.00"),
                "pricing_type": PricingType.HOURLY,
                "unit_label": "hour",
                "min_quantity": 2,
                "addons": [],
            },
            {
                "name": "Kitchen Deep Degreasing",
                "description": "Heavy stain, grease, and carbon extraction from cooktops, splashbacks, exhaust fans, and cabinet exterior faces.",
                "base_price": Decimal("99.00"),
                "pricing_type": PricingType.FIXED,
                "unit_label": "service",
                "min_quantity": 1,
                "addons": [
                    {
                        "name": "Oven & Griddle Interior Steam",
                        "description": "Sanitization and baked-on carbon debris removal from inside kitchen ovens.",
                        "price": Decimal("29.00"),
                    }
                ],
            },
        ],
        "category_addons": [
            {
                "name": "Fridge & Freezer Interior Restoral",
                "description": "Complete defrosting, deep shelf scrub, and non-toxic deodorizing treatment.",
                "price": Decimal("39.00"),
            },
            {
                "name": "Eco-Friendly Cleaning Products Only",
                "description": "Guarantees 100% plant-based, non-toxic, and fragrance-free cleaning products on-site.",
                "price": Decimal("15.00"),
            },
        ],
    },
    {
        "name": "Plumbing Dispatch",
        "slug": "plumbing-dispatch",
        "description": "Repair and inspection for leaks, fixtures, drains, pipelines, and supply systems.",
        "icon": "pipe-wrench",
        "sort_order": 2,
        "subcategories": [
            {
                "name": "Fixture Repair & Replacement",
                "description": "Dripping taps, wall mixers, toilet shutoffs, showers, and kitchen sink sprayer adjustments.",
                "base_price": Decimal("75.00"),
                "pricing_type": PricingType.FIXED,
                "unit_label": "fitting",
                "min_quantity": 1,
                "addons": [
                    {
                        "name": "Heavy Duty Tap/Valve Kit",
                        "description": "Supply and replacement of high-grade copper spindles, washers, and supply lines.",
                        "price": Decimal("25.00"),
                    }
                ],
            },
            {
                "name": "Emergency Blockage Unclog",
                "description": "Clearing dense blockages in kitchen sinks, bath drains, toilets, or laundry lines.",
                "base_price": Decimal("95.00"),
                "pricing_type": PricingType.FIXED,
                "unit_label": "drain",
                "min_quantity": 1,
                "addons": [
                    {
                        "name": "CCTV Sewer Line Scan",
                        "description": "Inspection via digital sewer camera to analyze internal pipe fractures or root intrusions.",
                        "price": Decimal("70.00"),
                    }
                ],
            },
        ],
        "category_addons": [
            {
                "name": "Priority / Emergency Urgent Dispatch",
                "description": "Guarantees technician arrival at location within 60 minutes.",
                "price": Decimal("50.00"),
            }
        ],
    },
]


# ==========================================
# 3. SEEDING FUNCTIONALITY
# ==========================================


def seed_database():
    db: Session = SessionLocal()
    try:
        print("🚀 Starting Complete Database Seeding (Non-Asia Context)...")

        # Create out-of-asia Addresses
        address_instances = []
        for idx, addr_data in enumerate(OUT_OF_ASIA_ADDRESSES):
            # Check duplicates
            existing_addr = db.scalar(
                select(Address).where(
                    Address.flat_number == addr_data["flat_number"],
                    Address.building_number == addr_data["building_number"],
                    Address.postal_code == addr_data["postal_code"],
                )
            )
            if not existing_addr:
                addr = Address(**addr_data)
                db.add(addr)
                db.flush()  # Secure IDs
                address_instances.append(addr)
                print(
                    f"📍 Created Address: {addr.flat_number}, {addr.city}, {addr.country}"
                )
            else:
                address_instances.append(existing_addr)
                print(
                    f"📍 Existing Address Found: {existing_addr.flat_number}, {existing_addr.city}"
                )

        # Seed Users (Managers, Residents, Technicians)
        for user_data in USERS_TO_SEED:
            existing_user = db.scalar(
                select(User).where(User.email == user_data["email"])
            )
            if not existing_user:
                addr_idx = user_data["address_index"]
                assigned_address_id = (
                    address_instances[addr_idx].id
                    if addr_idx < len(address_instances)
                    else None
                )

                user = User(
                    name=user_data["name"],
                    email=user_data["email"],
                    phone=user_data["phone"],
                    password_hash=hash_password(user_data["password"]),
                    role=user_data["role"],
                    address_id=assigned_address_id,
                    is_active=True,
                )
                db.add(user)
                db.flush()
                print(
                    f"👤 Created User ({user.role.value.upper()}): {user.name} <{user.email}>"
                )
            else:
                print(f"👤 Existing User Found: {existing_user.name}")

        # Seed Catalog (Categories, Subcategories, Add-ons)
        for cat_data in CATALOG_DATA:
            category = db.scalar(
                select(Category).where(Category.slug == cat_data["slug"])
            )
            if not category:
                category = Category(
                    name=cat_data["name"],
                    slug=cat_data["slug"],
                    description=cat_data["description"],
                    icon=cat_data["icon"],
                    sort_order=cat_data["sort_order"],
                    is_active=True,
                )
                db.add(category)
                db.flush()
                print(f"📁 Created Category: {category.name}")
            else:
                print(f"📁 Existing Category: {category.name}")

            # Subcategories and Subcategory-specific Add-ons
            for sub_idx, sub_data in enumerate(cat_data["subcategories"], start=1):
                sub = db.scalar(
                    select(Subcategory).where(
                        Subcategory.category_id == category.id,
                        Subcategory.name == sub_data["name"],
                    )
                )
                if not sub:
                    sub = Subcategory(
                        category_id=category.id,
                        name=sub_data["name"],
                        description=sub_data["description"],
                        base_price=sub_data["base_price"],
                        pricing_type=sub_data["pricing_type"],
                        unit_label=sub_data["unit_label"],
                        min_quantity=sub_data["min_quantity"],
                        sort_order=sub_idx,
                        is_active=True,
                    )
                    db.add(sub)
                    db.flush()
                    print(
                        f"   🔹 Added Subcategory: {sub.name} (Base: {sub.base_price}/{sub.unit_label})"
                    )
                else:
                    print(f"   🔹 Existing Subcategory: {sub.name}")

                # Add subcategory-level Add-ons
                for add_data in sub_data.get("addons", []):
                    addon = db.scalar(
                        select(ServiceAddon).where(
                            ServiceAddon.category_id == category.id,
                            ServiceAddon.subcategory_id == sub.id,
                            ServiceAddon.name == add_data["name"],
                        )
                    )
                    if not addon:
                        addon = ServiceAddon(
                            category_id=category.id,
                            subcategory_id=sub.id,
                            name=add_data["name"],
                            description=add_data["description"],
                            price=add_data["price"],
                            is_active=True,
                        )
                        db.add(addon)
                        print(f"      🔸 Sub-Addon: {addon.name} (+{addon.price})")
                    else:
                        print(f"      🔸 Existing Sub-Addon: {addon.name}")

            # Category-wide Add-ons (e.g., inside fridge etc)
            for add_data in cat_data.get("category_addons", []):
                addon = db.scalar(
                    select(ServiceAddon).where(
                        ServiceAddon.category_id == category.id,
                        ServiceAddon.subcategory_id.is_(None),
                        ServiceAddon.name == add_data["name"],
                    )
                )
                if not addon:
                    addon = ServiceAddon(
                        category_id=category.id,
                        subcategory_id=None,
                        name=add_data["name"],
                        description=add_data["description"],
                        price=add_data["price"],
                        is_active=True,
                    )
                    db.add(addon)
                    print(f"   🔸 Category-Addon: {addon.name} (+{addon.price})")
                else:
                    print(f"   🔸 Existing Category-Addon: {addon.name}")

        db.commit()
        print(
            "\n🎉 Seeding successful! All categories, sub-categories, addons, and users with global out-of-asia addresses have been safely initialized."
        )
    except Exception as exc:
        db.rollback()
        print(f"❌ Transaction rolled back due to error: {exc}")
        raise exc
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
