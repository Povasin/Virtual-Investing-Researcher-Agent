"""Shared paths for the source checkout's data and single web application."""

from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[4]
WEB_DIR = REPO_ROOT / "apps" / "web" / "dist"
DATA_DIR = REPO_ROOT / "data"
EDUCATIONAL_DATA_DIR = DATA_DIR / "educational"
LOCAL_DATA_DIR = DATA_DIR / "local"

