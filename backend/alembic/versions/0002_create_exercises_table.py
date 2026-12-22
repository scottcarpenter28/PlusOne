"""create_exercises_table

Revision ID: 0002
Revises: 0001
Create Date: 2026-01-02
"""

from typing import List, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = '0002'
down_revision: Union[str, None] = '0001'
branch_labels: Union[str, List[str], None] = None
depends_on: Union[str, List[str], None] = None


def upgrade() -> None:
    op.create_table(
        'exercises',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column('user_id', postgresql.UUID(as_uuid=True), nullable=False, index=True),
        sa.Column('name', sa.String(length=500), nullable=False),
        sa.Column('tags', postgresql.JSONB(), nullable=False, server_default='[]'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
    )

    op.create_foreign_key(
        'fk_exercises_user_id_users',
        'exercises',
        'users',
        ['user_id'],
        ['id'],
        ondelete='CASCADE',
    )


def downgrade() -> None:
    op.drop_table('exercises')
