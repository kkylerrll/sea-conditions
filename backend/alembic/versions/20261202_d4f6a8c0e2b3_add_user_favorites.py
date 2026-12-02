"""add user_favorites table

Revision ID: d4f6a8c0e2b3
Revises: c3e5a7b9d1f2
Create Date: 2026-12-02 12:00:00.000000+08:00
"""
from __future__ import annotations

from collections.abc import Sequence
from typing import Union

import sqlalchemy as sa
from alembic import op

revision: str = 'd4f6a8c0e2b3'
down_revision: Union[str, None] = 'c3e5a7b9d1f2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'user_favorites',
        sa.Column('user_id', sa.String(length=64), nullable=False),
        sa.Column('location_slug', sa.String(length=64), nullable=False),
        sa.Column('position', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['location_slug'], ['locations.slug'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('user_id', 'location_slug'),
    )


def downgrade() -> None:
    op.drop_table('user_favorites')
