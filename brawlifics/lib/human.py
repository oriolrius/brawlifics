"""Transparent human check: an ALTCHA-compatible proof-of-work.

The browser asks for a challenge, finds the secret number in the background
(SHA-256, ~0.5 s on a phone) and sends the solution with the request. The
player sees nothing. Bots must spend CPU for every request, and a solution
can be used only once.

Format (compatible with https://altcha.org, so the official widget can be
used later without server changes):

    challenge = sha256(salt + str(number)).hexdigest()
    signature = hmac_sha256(key, challenge).hexdigest()
    payload   = base64(json({algorithm, challenge, number, salt, signature}))
"""

import base64
import hashlib
import hmac
import json
import secrets
import threading
import time
from typing import Dict, Optional

from brawlifics.lib.config import config

ALGORITHM = "SHA-256"


class HumanCheck:
    def __init__(
        self,
        hmac_key: Optional[str] = None,
        max_number: int = 50_000,
        ttl_seconds: int = 300,
    ):
        self._key = (hmac_key or secrets.token_hex(32)).encode()
        self.max_number = max_number
        self.ttl = ttl_seconds
        self._used: Dict[str, float] = {}  # challenge -> expiry
        self._lock = threading.Lock()

    def _sign(self, challenge: str) -> str:
        return hmac.new(self._key, challenge.encode(), hashlib.sha256).hexdigest()

    def create_challenge(self) -> dict:
        expires = int(time.time()) + self.ttl
        salt = f"{secrets.token_hex(12)}?expires={expires}"
        number = secrets.randbelow(self.max_number + 1)
        challenge = hashlib.sha256(f"{salt}{number}".encode()).hexdigest()
        return {
            "algorithm": ALGORITHM,
            "challenge": challenge,
            "maxnumber": self.max_number,
            "salt": salt,
            "signature": self._sign(challenge),
        }

    @staticmethod
    def _expires(salt: str) -> int:
        if "?expires=" not in salt:
            return 0
        try:
            return int(salt.split("?expires=", 1)[1].split("&", 1)[0])
        except ValueError:
            return 0

    def _purge(self, now: float) -> None:
        for key in [k for k, exp in self._used.items() if exp < now]:
            del self._used[key]

    def verify(self, payload: Optional[str]) -> bool:
        """Return True only for a valid, unexpired, not yet used solution."""
        if not payload:
            return False
        try:
            data = json.loads(base64.b64decode(payload))
            challenge = str(data["challenge"])
            salt = str(data["salt"])
            number = int(data["number"])
            signature = str(data["signature"])
            algorithm = str(data.get("algorithm", ALGORITHM))
        except (ValueError, KeyError, TypeError):
            return False

        now = time.time()
        if algorithm != ALGORITHM or self._expires(salt) < now:
            return False
        if not hmac.compare_digest(self._sign(challenge), signature):
            return False
        expected = hashlib.sha256(f"{salt}{number}".encode()).hexdigest()
        if not hmac.compare_digest(expected, challenge):
            return False

        with self._lock:
            self._purge(now)
            if challenge in self._used:
                return False  # replay
            self._used[challenge] = self._expires(salt)
        return True


def solve(challenge: dict) -> str:
    """Solve a challenge (used by the smoke test and the unit tests)."""
    for number in range(int(challenge["maxnumber"]) + 1):
        digest = hashlib.sha256(f"{challenge['salt']}{number}".encode()).hexdigest()
        if digest == challenge["challenge"]:
            payload = {
                "algorithm": challenge["algorithm"],
                "challenge": challenge["challenge"],
                "number": number,
                "salt": challenge["salt"],
                "signature": challenge["signature"],
            }
            return base64.b64encode(json.dumps(payload).encode()).decode()
    raise ValueError("challenge has no solution")


human_check = HumanCheck(
    hmac_key=config.HUMAN_CHECK_KEY or None,
    max_number=config.HUMAN_CHECK_MAX_NUMBER,
)
