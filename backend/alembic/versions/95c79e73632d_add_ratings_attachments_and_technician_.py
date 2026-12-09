"""add ratings attachments and technician upi

Revision ID: 95c79e73632d
Revises: c5248c63fe84
Create Date: 2026-12-09 16:30:00.000000

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = "95c79e73632d"
down_revision: Union[str, Sequence[str], None] = "c5248c63fe84"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "request_attachments",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("request_id", sa.Integer(), nullable=False),
        sa.Column("uploaded_by_id", sa.Integer(), nullable=False),
        sa.Column("stage", sa.String(length=20), nullable=False),
        sa.Column("file_url", sa.String(length=500), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["request_id"], ["maintenance_requests.id"]),
        sa.ForeignKeyConstraint(["uploaded_by_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_request_attachments_request_id"),
        "request_attachments",
        ["request_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_request_attachments_uploaded_by_id"),
        "request_attachments",
        ["uploaded_by_id"],
        unique=False,
    )

    op.create_table(
        "service_ratings",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("request_id", sa.Integer(), nullable=False),
        sa.Column("resident_id", sa.Integer(), nullable=False),
        sa.Column("technician_id", sa.Integer(), nullable=False),
        sa.Column("stars", sa.Integer(), nullable=False),
        sa.Column("review", sa.Text(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["request_id"], ["maintenance_requests.id"]),
        sa.ForeignKeyConstraint(["resident_id"], ["users.id"]),
        sa.ForeignKeyConstraint(["technician_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("request_id"),
    )
    op.create_index(
        op.f("ix_service_ratings_request_id"),
        "service_ratings",
        ["request_id"],
        unique=True,
    )
    op.create_index(
        op.f("ix_service_ratings_resident_id"),
        "service_ratings",
        ["resident_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_service_ratings_technician_id"),
        "service_ratings",
        ["technician_id"],
        unique=False,
    )

    op.add_column("users", sa.Column("upi_id", sa.String(length=100), nullable=True))
    op.add_column(
        "users",
        sa.Column(
            "rating_avg",
            sa.Numeric(precision=3, scale=2),
            server_default="5.00",
            nullable=False,
        ),
    )
    op.add_column(
        "users",
        sa.Column("rating_count", sa.Integer(), server_default="0", nullable=False),
    )


def downgrade() -> None:
    op.drop_column("users", "rating_count")
    op.drop_column("users", "rating_avg")
    op.drop_column("users", "upi_id")

    op.drop_index(
        op.f("ix_service_ratings_technician_id"), table_name="service_ratings"
    )
    op.drop_index(op.f("ix_service_ratings_resident_id"), table_name="service_ratings")
    op.drop_index(op.f("ix_service_ratings_request_id"), table_name="service_ratings")
    op.drop_table("service_ratings")

    op.drop_index(
        op.f("ix_request_attachments_uploaded_by_id"), table_name="request_attachments"
    )
    op.drop_index(
        op.f("ix_request_attachments_request_id"), table_name="request_attachments"
    )
    op.drop_table("request_attachments")
