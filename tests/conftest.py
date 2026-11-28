import subprocess

import pytest

# Only these modules need a running broker (and server).
NEEDS_BROKER = {"test_player_journey", "test_server"}


@pytest.fixture(autouse=True)
def mqtt_broker(request):
    """Skip broker-dependent tests when Mosquitto is not running."""
    if request.module.__name__.split(".")[-1] not in NEEDS_BROKER:
        return
    try:
        subprocess.run(["pgrep", "mosquitto"], check=True, capture_output=True)
    except (subprocess.CalledProcessError, FileNotFoundError):
        pytest.skip("Mosquitto broker is not running. Please start it before running tests.")
