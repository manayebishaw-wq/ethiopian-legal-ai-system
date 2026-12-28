"""Ensure the monorepo's `ai-engine` package (hyphenated folder name) is cleanly importable as `ai_engine`."""

import importlib.util
import sys
from pathlib import Path

_REPO_ROOT = Path(__file__).resolve().parents[2]
_AI_ENGINE_DIR = _REPO_ROOT / "ai-engine"

if str(_REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(_REPO_ROOT))


def register_ai_engine() -> None:
    if "ai_engine" in sys.modules:
        return
    init_file = _AI_ENGINE_DIR / "__init__.py"
    if not init_file.exists():
        return
    spec = importlib.util.spec_from_file_location(
        "ai_engine",
        init_file,
        submodule_search_locations=[str(_AI_ENGINE_DIR)],
    )
    if spec and spec.loader:
        module = importlib.util.module_from_spec(spec)
        sys.modules["ai_engine"] = module
        spec.loader.exec_module(module)


register_ai_engine()
