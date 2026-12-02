"""add addresses table and address_id

Revision ID: 150df888a018
Revises: 948fb5b55f71
Create Date: 2026-12-02 18:19:05.862277

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = "150df888a018"
down_revision: Union[str, Sequence[str], None] = "948fb5b55f71"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # 1. Create the new addresses table
    op.create_table(
        "addresses",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=True),
        sa.Column("label", sa.String(length=50), nullable=True),
        sa.Column("flat_number", sa.String(length=50), nullable=True),
        sa.Column("building_number", sa.String(length=100), nullable=True),
        sa.Column("area_locality", sa.String(length=150), nullable=False),
        sa.Column("landmark", sa.String(length=150), nullable=True),
        sa.Column("city", sa.String(length=100), nullable=False),
        sa.Column("state", sa.String(length=100), nullable=False),
        sa.Column("country", sa.String(length=100), nullable=False),
        sa.Column("postal_code", sa.String(length=20), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], name="fk_addresses_user_id"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_addresses_city"), "addresses", ["city"], unique=False)
    op.create_index(
        op.f("ix_addresses_postal_code"), "addresses", ["postal_code"], unique=False
    )
    op.create_index(
        op.f("ix_addresses_user_id"), "addresses", ["user_id"], unique=False
    )

    # 2. Update maintenance_requests: add address_id, drop unit_id & its FK
    op.add_column(
        "maintenance_requests",
        sa.Column("contact_phone", sa.String(length=20), nullable=True),
    )
    op.add_column(
        "maintenance_requests", sa.Column("address_id", sa.Integer(), nullable=False)
    )
    op.drop_index(
        op.f("ix_maintenance_requests_unit_id"), table_name="maintenance_requests"
    )
    op.create_index(
        op.f("ix_maintenance_requests_address_id"),
        "maintenance_requests",
        ["address_id"],
        unique=False,
    )
    op.drop_constraint(
        "maintenance_requests_unit_id_fkey", "maintenance_requests", type_="foreignkey"
    )
    op.create_foreign_key(
        "fk_maintenance_requests_address_id",
        "maintenance_requests",
        "addresses",
        ["address_id"],
        ["id"],
    )
    op.drop_column("maintenance_requests", "unit_id")

    # 3. Update users: add phone & address_id, drop unit_id & its FK
    op.add_column("users", sa.Column("phone", sa.String(length=20), nullable=True))
    op.add_column("users", sa.Column("address_id", sa.Integer(), nullable=True))
    op.drop_constraint("users_unit_id_fkey", "users", type_="foreignkey")
    op.create_foreign_key(
        "fk_users_address_id",
        "users",
        "addresses",
        ["address_id"],
        ["id"],
        use_alter=True,
    )
    op.drop_column("users", "unit_id")

    # 4. Now safe to drop units table since all foreign keys referencing it are gone
    op.drop_table("units")


def downgrade() -> None:
    """Downgrade schema."""
    # 1. Recreate units table FIRST before adding foreign keys back to it
    op.create_table(
        "units",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column(
            "building", sa.VARCHAR(length=50), autoincrement=False, nullable=False
        ),
        sa.Column(
            "flat_number", sa.VARCHAR(length=20), autoincrement=False, nullable=False
        ),
        sa.PrimaryKeyConstraint("id", name="units_pkey"),
        sa.UniqueConstraint(
            "building", "flat_number", name="units_building_flat_number_key"
        ),
    )

    # 2. Restore users.unit_id
    op.add_column(
        "users", sa.Column("unit_id", sa.INTEGER(), autoincrement=False, nullable=True)
    )
    op.drop_constraint("fk_users_address_id", "users", type_="foreignkey")
    op.create_foreign_key("users_unit_id_fkey", "users", "units", ["unit_id"], ["id"])
    op.drop_column("users", "address_id")
    op.drop_column("users", "phone")

    # 3. Restore maintenance_requests.unit_id
    op.add_column(
        "maintenance_requests",
        sa.Column("unit_id", sa.INTEGER(), autoincrement=False, nullable=False),
    )
    op.drop_constraint(
        "fk_maintenance_requests_address_id", "maintenance_requests", type_="foreignkey"
    )
    op.create_foreign_key(
        "maintenance_requests_unit_id_fkey",
        "maintenance_requests",
        "units",
        ["unit_id"],
        ["id"],
    )
    op.drop_index(
        op.f("ix_maintenance_requests_address_id"), table_name="maintenance_requests"
    )
    op.create_index(
        op.f("ix_maintenance_requests_unit_id"),
        "maintenance_requests",
        ["unit_id"],
        unique=False,
    )
    op.drop_column("maintenance_requests", "address_id")
    op.drop_column("maintenance_requests", "contact_phone")

    # 4. Drop addresses table
    op.drop_index(op.f("ix_addresses_user_id"), table_name="addresses")
    op.drop_index(op.f("ix_addresses_postal_code"), table_name="addresses")
    op.drop_index(op.f("ix_addresses_city"), table_name="addresses")
    op.drop_table("addresses")
