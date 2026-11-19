"""
CLI Runner for Database Migration & Processed Data Import
AI Pothole Detection & Government Escalation Platform — Phase 5

Usage:
  python scripts/import_processed_data.py
  python scripts/import_processed_data.py --db-url sqlite:///pothole_local.db
"""
import argparse
import json
import logging
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from src.database.config import create_db_engine, get_session_factory, get_database_url
from src.database.models import Base
from src.database.importer import PotholeDataImporter

logger = logging.getLogger(__name__)


def main():
    parser = argparse.ArgumentParser(description="Phase 5 Processed Data Importer")
    parser.add_argument("--db-url", type=str, default=None, help="Target database connection URL")
    parser.add_argument("--processed-dir", type=Path, default=Path("data/processed"), help="Processed artifacts directory")
    parser.add_argument("--init-tables", action="store_true", default=True, help="Create tables if not existing")
    args = parser.parse_args()

    logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")

    db_url = args.db_url or get_database_url()
    print(f"Connecting to database: {db_url.split('@')[-1] if '@' in db_url else db_url}")

    engine = create_db_engine(url=db_url)
    if args.init_tables:
        print("Ensuring database tables are created...")
        Base.metadata.create_all(engine)

    session_factory = get_session_factory(engine)
    with session_factory() as session:
        importer = PotholeDataImporter(session=session, processed_dir=args.processed_dir)
        print(f"Importing processed data from: {args.processed_dir} ...")
        stats = importer.import_all()

    print("\nData Import Complete:")
    print(json.dumps(stats, indent=2))


if __name__ == "__main__":
    main()
