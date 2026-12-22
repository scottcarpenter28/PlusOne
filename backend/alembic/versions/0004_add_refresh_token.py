"""Add refresh_token column to users table

Revision ID: 0004
Revises: 0003
Create Date: 2026-12-22
"""

from typing import List, Union

import sqlalchemy as sa
from alembic import op

revision = '0004'
down_revision: Union[str, None] = '0003'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column('users', sa.Column('refresh_token', sa.String(length=255), nullable=True))


def downgrade() -> None:
    op.drop_column('users', 'refresh_token')
