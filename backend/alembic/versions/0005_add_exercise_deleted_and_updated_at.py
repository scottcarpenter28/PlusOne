"""add exercise deleted and updated_at columns

Revision ID: 0005
Revises: 0004
Create Date: 2026-12-23
"""

from typing import List, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision = '0005'
down_revision: Union[str, None] = '0004'
branch_labels: Union[str, List[str], None] = None
depends_on: Union[str, List[str], None] = None


def upgrade() -> None:
    op.add_column(
        'exercises',
        sa.Column('deleted', sa.Boolean(), nullable=False, server_default=sa.text('false')),
    )
    op.add_column(
        'exercises',
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
    )


def downgrade() -> None:
    op.drop_column('exercises', 'updated_at')
    op.drop_column('exercises', 'deleted')
