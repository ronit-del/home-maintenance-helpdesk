from decimal import Decimal
from sqlalchemy import select

from app.core.database import SessionLocal
from app.models.service_catalog import Category, PricingType, ServiceAddon, Subcategory

CATALOG_DATA = [
    {
        "name": "Home Cleaning",
        "slug": "home-cleaning",
        "description": "Professional deep cleaning, sanitization, and stain removal services for apartments, villas, and offices.",
        "icon": "broom",
        "sort_order": 1,
        "subcategories": [
            {
                "name": "Full Home Deep Cleaning",
                "description": "Complete floor scrubbing, cobweb removal, window tracks, bathroom & kitchen sanitization.",
                "base_price": Decimal("599.00"),
                "pricing_type": PricingType.PER_ROOM,
                "unit_label": "room",
                "min_quantity": 1,
                "addons": [
                    {
                        "name": "Balcony & Grill Pressure Wash",
                        "description": "Water jet wash and pigeon-net/railing wiping.",
                        "price": Decimal("249.00"),
                    },
                ],
            },
            {
                "name": "Hourly Maid / Express Clean",
                "description": "Trained cleaning staff for quick dusting, mopping, and surface wiping.",
                "base_price": Decimal("249.00"),
                "pricing_type": PricingType.HOURLY,
                "unit_label": "hr",
                "min_quantity": 2,
                "addons": [],
            },
            {
                "name": "Kitchen Deep Degreasing",
                "description": "Oil and grease removal from chimney, stove, tiles, cabinets, and sink area.",
                "base_price": Decimal("999.00"),
                "pricing_type": PricingType.FIXED,
                "unit_label": "service",
                "min_quantity": 1,
                "addons": [
                    {
                        "name": "Chimney Filter Deep Wash",
                        "description": "Mesh/baffle filter soaking and heavy carbon-oil removal.",
                        "price": Decimal("349.00"),
                    },
                ],
            },
            {
                "name": "Sofa & Carpet Shampooing",
                "description": "Deep vacuuming, foam shampoo wash, and wet extraction for fabric sofas.",
                "base_price": Decimal("799.00"),
                "pricing_type": PricingType.FIXED,
                "unit_label": "service",
                "min_quantity": 1,
                "addons": [],
            },
        ],
        "category_addons": [
            {
                "name": "Inside Fridge Cleaning",
                "description": "Defrosting, shelf washing, and odor removal.",
                "price": Decimal("199.00"),
            },
            {
                "name": "Inside Microwave / Oven Clean",
                "description": "Steam degreasing and interior sanitization.",
                "price": Decimal("149.00"),
            },
        ],
    },
    {
        "name": "Plumbing",
        "slug": "plumbing",
        "description": "Leak repairs, tap & mixer installations, bathroom fittings, and drainage unclogging.",
        "icon": "pipe-wrench",
        "sort_order": 2,
        "subcategories": [
            {
                "name": "Tap, Mixer & Shower Repair",
                "description": "Fix dripping taps, wall mixers, health faucets, and shower heads.",
                "base_price": Decimal("199.00"),
                "pricing_type": PricingType.FIXED,
                "unit_label": "fitting",
                "min_quantity": 1,
                "addons": [
                    {
                        "name": "Teflon & Washer Replacement Kit",
                        "description": "Includes heavy-duty brass spindle/washer spares.",
                        "price": Decimal("99.00"),
                    },
                ],
            },
            {
                "name": "Basin & Sink Blockage Removal",
                "description": "Clearing clogged kitchen sinks, washbasins, and bathroom floor drains.",
                "base_price": Decimal("349.00"),
                "pricing_type": PricingType.FIXED,
                "unit_label": "drain",
                "min_quantity": 1,
                "addons": [],
            },
            {
                "name": "Water Tank & Motor Installation",
                "description": "Overhead tank float valve setup, booster pump, and pipeline fitting.",
                "base_price": Decimal("499.00"),
                "pricing_type": PricingType.HOURLY,
                "unit_label": "hr",
                "min_quantity": 1,
                "addons": [],
            },
        ],
        "category_addons": [
            {
                "name": "Emergency Same-Hour Visit",
                "description": "Priority technician dispatch within 60 minutes.",
                "price": Decimal("150.00"),
            },
        ],
    },
    {
        "name": "Electrical",
        "slug": "electrical",
        "description": "Certified electricians for switchboards, fans, lighting, MCBs, and inverter wiring.",
        "icon": "flash",
        "sort_order": 3,
        "subcategories": [
            {
                "name": "Switchboard & Socket Repair",
                "description": "Replace burnt switches, modular plates, power sockets, and regulators.",
                "base_price": Decimal("149.00"),
                "pricing_type": PricingType.FIXED,
                "unit_label": "point",
                "min_quantity": 1,
                "addons": [],
            },
            {
                "name": "Ceiling & Exhaust Fan Installation",
                "description": "Mounting, balancing, capacitor replacement, and wiring check.",
                "base_price": Decimal("249.00"),
                "pricing_type": PricingType.FIXED,
                "unit_label": "fan",
                "min_quantity": 1,
                "addons": [
                    {
                        "name": "High-Speed Capacitor Upgrade",
                        "description": "Supply and fit 2.5 MFD heavy-duty fan capacitor.",
                        "price": Decimal("80.00"),
                    },
                ],
            },
            {
                "name": "MCB, Fuse & Inverter Troubleshooting",
                "description": "Diagnose short circuits, tripping breakers, and inverter load wiring.",
                "base_price": Decimal("299.00"),
                "pricing_type": PricingType.HOURLY,
                "unit_label": "hr",
                "min_quantity": 1,
                "addons": [],
            },
        ],
        "category_addons": [
            {
                "name": "Full Home Safety Earthing Check",
                "description": "Voltage & earthing load test across main distribution board.",
                "price": Decimal("199.00"),
            },
        ],
    },
    {
        "name": "AC & Appliance Repair",
        "slug": "ac-appliance-repair",
        "description": "Split/window AC servicing, gas refill, washing machine, refrigerator, and RO repair.",
        "icon": "air-conditioner",
        "sort_order": 4,
        "subcategories": [
            {
                "name": "Foam-Jet AC Service (Split / Window)",
                "description": "Indoor coil foam wash, outdoor unit jet spray, and drain tray cleaning.",
                "base_price": Decimal("599.00"),
                "pricing_type": PricingType.FIXED,
                "unit_label": "AC",
                "min_quantity": 1,
                "addons": [
                    {
                        "name": "AC Gas Top-Up (R32 / R410A)",
                        "description": "Pressure check and refrigerant gas refill.",
                        "price": Decimal("1499.00"),
                    },
                    {
                        "name": "Anti-Rust Coil Coating",
                        "description": "Protective anti-corrosive spray for copper cooling coils.",
                        "price": Decimal("399.00"),
                    },
                ],
            },
            {
                "name": "Washing Machine & Fridge Checkup",
                "description": "Door lock, drain pump, cooling thermostat, and PCB fault diagnosis.",
                "base_price": Decimal("299.00"),
                "pricing_type": PricingType.FIXED,
                "unit_label": "appliance",
                "min_quantity": 1,
                "addons": [],
            },
            {
                "name": "RO Water Purifier Filter Service",
                "description": "Sediment, carbon filter check, TDS calibration, and membrane flush.",
                "base_price": Decimal("399.00"),
                "pricing_type": PricingType.FIXED,
                "unit_label": "unit",
                "min_quantity": 1,
                "addons": [],
            },
        ],
        "category_addons": [],
    },
    {
        "name": "Carpentry",
        "slug": "carpentry",
        "description": "Door locks, hinges, wardrobe channels, furniture assembly, and curtain rod mounting.",
        "icon": "hammer-wrench",
        "sort_order": 5,
        "subcategories": [
            {
                "name": "Door Lock, Latch & Hinge Repair",
                "description": "Fix jammed doors, hydraulic door closers, aldrops, and mortise locks.",
                "base_price": Decimal("249.00"),
                "pricing_type": PricingType.FIXED,
                "unit_label": "door",
                "min_quantity": 1,
                "addons": [],
            },
            {
                "name": "Drill & Wall Hanging (TV / Curtains)",
                "description": "Precision drilling and wall-plug mounting for TV brackets, shelves, and rods.",
                "base_price": Decimal("199.00"),
                "pricing_type": PricingType.HOURLY,
                "unit_label": "hr",
                "min_quantity": 1,
                "addons": [],
            },
            {
                "name": "Drawer Channel & Wardrobe Repair",
                "description": "Telescopic slider replacement, laminate pasting, and cabinet alignment.",
                "base_price": Decimal("349.00"),
                "pricing_type": PricingType.FIXED,
                "unit_label": "unit",
                "min_quantity": 1,
                "addons": [],
            },
        ],
        "category_addons": [],
    },
]


def seed():
    db = SessionLocal()
    try:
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
                print(f"+ Created Category: {category.name}")
            else:
                print(f"= Existing Category: {category.name}")

            # 1. Seed Subcategories & Subcategory-specific Add-ons
            for idx, sub_data in enumerate(cat_data["subcategories"], start=1):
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
                        sort_order=idx,
                        is_active=True,
                    )
                    db.add(sub)
                    db.flush()
                    print(
                        f"  + Subcategory: {sub.name} (₹{sub.base_price}/{sub.unit_label})"
                    )

                for addon_data in sub_data.get("addons", []):
                    exists = db.scalar(
                        select(ServiceAddon).where(
                            ServiceAddon.category_id == category.id,
                            ServiceAddon.subcategory_id == sub.id,
                            ServiceAddon.name == addon_data["name"],
                        )
                    )
                    if not exists:
                        db.add(
                            ServiceAddon(
                                category_id=category.id,
                                subcategory_id=sub.id,
                                name=addon_data["name"],
                                description=addon_data["description"],
                                price=addon_data["price"],
                                is_active=True,
                            )
                        )
                        print(
                            f"    + Sub-Addon: {addon_data['name']} (+₹{addon_data['price']})"
                        )

            # 2. Seed Category-wide Add-ons
            for addon_data in cat_data.get("category_addons", []):
                exists = db.scalar(
                    select(ServiceAddon).where(
                        ServiceAddon.category_id == category.id,
                        ServiceAddon.subcategory_id.is_(None),
                        ServiceAddon.name == addon_data["name"],
                    )
                )
                if not exists:
                    db.add(
                        ServiceAddon(
                            category_id=category.id,
                            subcategory_id=None,
                            name=addon_data["name"],
                            description=addon_data["description"],
                            price=addon_data["price"],
                            is_active=True,
                        )
                    )
                    print(
                        f"  + Category Add-on: {addon_data['name']} (+₹{addon_data['price']})"
                    )

        db.commit()
        print("\nCatalog seeding completed successfully!")
    except Exception as exc:
        db.rollback()
        raise exc
    finally:
        db.close()


if __name__ == "__main__":
    seed()
