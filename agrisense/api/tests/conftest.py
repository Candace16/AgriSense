"""Keep all API tests away from user databases and notification services."""
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from unittest.mock import patch

import pytest


def pytest_configure(config):
    directory = TemporaryDirectory(prefix="agrisense-api-tests-")
    db = (Path(directory.name) / "api.sqlite3").as_posix()
    environment = patch.dict("os.environ", {
        "DATABASE_URL": f"sqlite:///{db}",
        "REDIS_URL": "disabled://no-network",
        "AGRISENSE_MODEL_RELEASE": "",
        "ALLOWED_ORIGINS": "",
    })
    environment.start()
    config.agrisense_api_test_environment = directory, environment


def pytest_unconfigure(config):
    database = sys.modules.get("agrisense.api.db.session")
    if database is not None:
        database.engine.dispose()
    directory, environment = config.agrisense_api_test_environment
    environment.stop()
    directory.cleanup()


@pytest.fixture(autouse=True)
def block_notification_delivery(monkeypatch):
    from agrisense.api.services.notifier import notification_dispatcher

    monkeypatch.setattr(notification_dispatcher, "broadcast_outbreak_alert", lambda *args, **kwargs: None)
