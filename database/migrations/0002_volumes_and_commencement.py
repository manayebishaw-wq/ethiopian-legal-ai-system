"""Add volume_number, gazette_issue, and effective_date_rule for Federal Negarit Gazeta and Cassation retrieval.

Revision ID: 0002_volumes_and_commencement
Revises: 0001_initial_schema
Create Date: 2026-12-14 23:35:00.000000
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0002_volumes_and_commencement"
down_revision: Union[str, None] = "0001_initial_schema"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("legal_documents", sa.Column("volume_number", sa.String(length=64), nullable=True))
    op.add_column("legal_documents", sa.Column("gazette_issue", sa.String(length=120), nullable=True))
    op.add_column("legal_documents", sa.Column("effective_date_rule", sa.String(length=500), nullable=True))
    op.create_index("ix_legal_documents_volume_number", "legal_documents", ["volume_number"], unique=False)

    op.add_column("cases", sa.Column("volume_number", sa.String(length=64), nullable=True))
    op.create_index("ix_cases_volume_number", "cases", ["volume_number"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_cases_volume_number", table_name="cases")
    op.drop_column("cases", "volume_number")

    op.drop_index("ix_legal_documents_volume_number", table_name="legal_documents")
    op.drop_column("legal_documents", "effective_date_rule")
    op.drop_column("legal_documents", "gazette_issue")
    op.drop_column("legal_documents", "volume_number")
