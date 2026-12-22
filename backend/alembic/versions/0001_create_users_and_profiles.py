"""create users and user_profiles tables

Revision ID: 0001
Revises:
Create Date: 2026-01-01
"""

from enum import Enum as PyEnum
from typing import List, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = '0001'
down_revision: Union[str, None] = None
branch_labels: Union[str, List[str], None] = None
depends_on: Union[str, List[str], None] = None


class WeightUnitPyEnum(PyEnum):
    LB = 'LB'
    KG = 'KG'


class DistanceUnitPyEnum(PyEnum):
    MI = 'MI'
    KM = 'KM'


def upgrade() -> None:
    # --- Create enum types ---
    sa.Enum('LB', 'KG', name='weightunit').create(op.get_bind(), checkfirst=True)
    sa.Enum('MI', 'KM', name='distanceunit').create(op.get_bind(), checkfirst=True)

    # --- users table ---
    op.create_table(
        'users',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column('email', sa.String(length=255), nullable=False, index=True),
        sa.Column('hashed_password', sa.String(length=255), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
    )

    # --- user_profiles table ---
    op.create_table(
        'user_profiles',
        sa.Column('user_id', postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column(
            'weight_unit', sa.Enum('LB', 'KG', name='weightunit', native_enum=False), nullable=False
        ),
        sa.Column(
            'distance_unit',
            sa.Enum('MI', 'KM', name='distanceunit', native_enum=False),
            nullable=False,
        ),
    )

    op.create_foreign_key(
        'fk_user_profiles_user_id_users',
        'user_profiles',
        'users',
        ['user_id'],
        ['id'],
        ondelete='CASCADE',
    )


def downgrade() -> None:
    op.drop_table('user_profiles')
    op.drop_table('users')

    sa.Enum('LB', 'KG', name='weightunit').drop(op.get_bind(), checkfirst=True)
    sa.Enum('MI', 'KM', name='distanceunit').drop(op.get_bind(), checkfirst=True)
