"""create exercise_records table

Revision ID: 0003
Revises: 0002
Create Date: 2026-12-21
"""

from typing import List, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = "0003"
down_revision: Union[str, None] = "0002"
branch_labels: Union[str, List[str], None] = None
depends_on: Union[str, List[str], None] = None


def upgrade() -> None:
    # Ensure enum types exist (may already have been created in 0001)
    sa.Enum("LB", "KG", name="weightunit").create(op.get_bind(), checkfirst=True)
    sa.Enum("MI", "KM", name="distanceunit").create(op.get_bind(), checkfirst=True)

    op.create_table(
        "exercise_records",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column(
            "exercise_id", postgresql.UUID(as_uuid=True), nullable=False, index=True
        ),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False, index=True),
        sa.Column(
            "recorded_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "weight_unit_used",
            sa.Enum("LB", "KG", name="weightunit", native_enum=False),
            nullable=False,
        ),
        sa.Column(
            "distance_unit_used",
            sa.Enum("MI", "KM", name="distanceunit", native_enum=False),
            nullable=True,
        ),
        sa.Column("sets", postgresql.JSONB(), nullable=False),
    )

    op.create_foreign_key(
        "fk_exercise_records_exercise_id_exercises",
        "exercise_records",
        "exercises",
        ["exercise_id"],
        ["id"],
        ondelete="CASCADE",
    )
    op.create_foreign_key(
        "fk_exercise_records_user_id_users",
        "exercise_records",
        "users",
        ["user_id"],
        ["id"],
        ondelete="CASCADE",
    )


def downgrade() -> None:
    op.drop_table("exercise_records")
