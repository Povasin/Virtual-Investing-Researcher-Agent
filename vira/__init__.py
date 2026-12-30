"""Compatibility entry point for running VIRA from the repository root.

The implementation lives exclusively in apps/api/src/vira.  Keeping this
small package path shim preserves `python -m vira` and existing imports.
"""

from pathlib import Path

__path__ = [str(Path(__file__).resolve().parents[1] / "apps" / "api" / "src" / "vira")]

from .version import ENGINE_VERSION
