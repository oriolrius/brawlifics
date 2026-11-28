import base64
import json
import time

from brawlifics.lib.human import HumanCheck, solve


def make():
    return HumanCheck(hmac_key="test-key", max_number=2000, ttl_seconds=60)


def test_valid_solution_is_accepted_once():
    hc = make()
    payload = solve(hc.create_challenge())
    assert hc.verify(payload) is True
    assert hc.verify(payload) is False  # replay


def test_missing_or_garbage_payload():
    hc = make()
    assert hc.verify(None) is False
    assert hc.verify("") is False
    assert hc.verify("not-base64!!") is False
    assert hc.verify(base64.b64encode(b"{}").decode()) is False


def test_wrong_number_is_refused():
    hc = make()
    data = json.loads(base64.b64decode(solve(hc.create_challenge())))
    data["number"] += 1
    assert hc.verify(base64.b64encode(json.dumps(data).encode()).decode()) is False


def test_other_key_is_refused():
    payload = solve(make().create_challenge())
    other = HumanCheck(hmac_key="other-key", max_number=2000)
    assert other.verify(payload) is False


def test_expired_is_refused():
    hc = HumanCheck(hmac_key="k", max_number=2000, ttl_seconds=-1)
    assert hc.verify(solve(hc.create_challenge())) is False


def test_challenge_format_is_altcha_compatible():
    ch = make().create_challenge()
    assert set(ch) == {"algorithm", "challenge", "maxnumber", "salt", "signature"}
    assert ch["algorithm"] == "SHA-256"
    assert "?expires=" in ch["salt"]
    assert int(ch["salt"].split("?expires=")[1]) > time.time()
