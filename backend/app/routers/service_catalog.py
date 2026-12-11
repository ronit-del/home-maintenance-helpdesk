import re
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import require_roles
from app.models import Category, ServiceAddon, Subcategory, UserRole
from app.schemas.service_catalog import (
    AddonCreate,
    AddonRead,
    AddonUpdate,
    CategoryCreate,
    CategoryRead,
    CategoryUpdate,
    SubcategoryCreate,
    SubcategoryRead,
    SubcategoryUpdate,
)

router = APIRouter(prefix="/catalog", tags=["catalog service"])
require_manager = require_roles(UserRole.MANAGER)


def slugify(text: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return slug or "category"


# --- Categories ---
@router.get("/get_categories", response_model=list[CategoryRead])
def get_categories(
    include_inactive: bool = Query(False),
    db: Session = Depends(get_db),
):
    query = select(Category).order_by(Category.sort_order, Category.id)
    if not include_inactive:
        query = query.where(Category.is_active.is_(True))
    categories = db.scalars(query).all()

    if not include_inactive:
        for cat in categories:
            cat.subcategories = [s for s in cat.subcategories if s.is_active]
            cat.addons = [a for a in cat.addons if a.is_active]

    return categories


@router.post(
    "/create_category",
    response_model=CategoryRead,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_manager)],
)
def create_category(data: CategoryCreate, db: Session = Depends(get_db)):
    cat = Category(**data.model_dump(), slug=slugify(data.name))
    db.add(cat)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Category name already exists")
    db.refresh(cat)
    return cat


@router.patch(
    "/update_category/{category_id}",
    response_model=CategoryRead,
    dependencies=[Depends(require_manager)],
)
def update_category(
    category_id: int, data: CategoryUpdate, db: Session = Depends(get_db)
):
    cat = db.get(Category, category_id)
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")

    updates = data.model_dump(exclude_unset=True)
    if "name" in updates and updates["name"]:
        updates["slug"] = slugify(updates["name"])

    for field, value in updates.items():
        setattr(cat, field, value)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Category name already exists")
    db.refresh(cat)
    return cat


@router.delete(
    "/delete_category/{category_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_manager)],
)
def delete_category(category_id: int, db: Session = Depends(get_db)):
    cat = db.get(Category, category_id)
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    db.delete(cat)
    db.commit()


# --- Subcategories ---
@router.post(
    "/create_subcategory",
    response_model=SubcategoryRead,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_manager)],
)
def create_subcategory(data: SubcategoryCreate, db: Session = Depends(get_db)):
    if not db.get(Category, data.category_id):
        raise HTTPException(status_code=404, detail="Category not found")

    sub = Subcategory(**data.model_dump())
    db.add(sub)
    db.commit()
    db.refresh(sub)
    return sub


@router.patch(
    "/update_subcategory/{subcategory_id}",
    response_model=SubcategoryRead,
    dependencies=[Depends(require_manager)],
)
def update_subcategory(
    subcategory_id: int, data: SubcategoryUpdate, db: Session = Depends(get_db)
):
    sub = db.get(Subcategory, subcategory_id)
    if not sub:
        raise HTTPException(status_code=404, detail="Subcategory not found")

    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(sub, field, value)
    db.commit()
    db.refresh(sub)
    return sub


@router.delete(
    "/delete_subcategory/{subcategory_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_manager)],
)
def delete_subcategory(subcategory_id: int, db: Session = Depends(get_db)):
    sub = db.get(Subcategory, subcategory_id)
    if not sub:
        raise HTTPException(status_code=404, detail="Subcategory not found")
    db.delete(sub)
    db.commit()


# --- Add-ons ---
@router.post(
    "/create_addon",
    response_model=AddonRead,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_manager)],
)
def create_addon(data: AddonCreate, db: Session = Depends(get_db)):
    if not db.get(Category, data.category_id):
        raise HTTPException(status_code=404, detail="Category not found")
    if data.subcategory_id and not db.get(Subcategory, data.subcategory_id):
        raise HTTPException(status_code=404, detail="Subcategory not found")

    addon = ServiceAddon(**data.model_dump())
    db.add(addon)
    db.commit()
    db.refresh(addon)
    return addon


@router.patch(
    "/update_addon/{addon_id}",
    response_model=AddonRead,
    dependencies=[Depends(require_manager)],
)
def update_addon(addon_id: int, data: AddonUpdate, db: Session = Depends(get_db)):
    addon = db.get(ServiceAddon, addon_id)
    if not addon:
        raise HTTPException(status_code=404, detail="Addon not found")

    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(addon, field, value)
    db.commit()
    db.refresh(addon)
    return addon


@router.delete(
    "/delete_addon/{addon_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_manager)],
)
def delete_addon(addon_id: int, db: Session = Depends(get_db)):
    addon = db.get(ServiceAddon, addon_id)
    if not addon:
        raise HTTPException(status_code=404, detail="Addon not found")
    db.delete(addon)
    db.commit()
