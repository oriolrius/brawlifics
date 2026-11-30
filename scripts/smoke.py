"""Brawlifics smoke test: play one full game against a running instance.

Usage:
    uv run python scripts/smoke.py https://brawlifics.riusbarbera.family
    uv run python scripts/smoke.py http://localhost:8000 --mqtt-url ws://localhost:9001/mqtt

It checks, in order:
  1. /api/health (backend up, broker reachable)
  2. /api/config sends no passwords or keys
  3. the pages (/, /gallery/, /game/<room>/, /help) answer
  4. the browser MQTT WebSocket accepts an anonymous client (like a player)
  5. the human check refuses a request without a solution, and a replay
  6. a room with 2 players, the game starts, one player answers every
     challenge over MQTT and wins (room with its own operations, level and length)
  7. the room is deleted at the end (also on failure)

Exit code 0 = the game works; 1 = a step failed.
"""

import argparse
import secrets
import sys
import threading
import time
from urllib.parse import urlparse

import httpx
import paho.mqtt.client as mqtt
from paho.mqtt.enums import CallbackAPIVersion

import logging  # noqa: E402

logging.disable(logging.INFO)  # quiet library logs; the test prints its own steps

sys.path.insert(0, ".")
from brawlifics.lib.human import solve  # noqa: E402
from brawlifics.lib.challenges import solve as solve_challenge  # noqa: E402

SECRET_KEYS = ("PASS", "KEY", "SECRET", "TOKEN")


class SmokeError(Exception):
    pass


def step(msg: str) -> None:
    print(f"  - {msg} ...", end=" ", flush=True)


def ok(detail: str = "") -> None:
    print(f"OK {detail}".rstrip())


def check(cond: bool, msg: str) -> None:
    if not cond:
        raise SmokeError(msg)


def ws_url_from(base: str, path: str) -> str:
    u = urlparse(base)
    scheme = "wss" if u.scheme == "https" else "ws"
    return f"{scheme}://{u.netloc}{path}"


class Player:
    """Anonymous MQTT client over WebSockets, like the browser."""

    def __init__(self, url: str, game_id: str, name: str, topic_base: str):
        u = urlparse(url)
        self.game_id, self.name, self.base = game_id, name, topic_base
        self.challenges: list[str] = []
        self.winner: str | None = None
        self.connected = threading.Event()
        self.rc = None
        self.cond = threading.Condition()
        self.client = mqtt.Client(
            client_id=f"smoke-{secrets.token_hex(4)}",
            transport="websockets",
            protocol=mqtt.MQTTv311,
            callback_api_version=CallbackAPIVersion.VERSION2,
        )
        self.client.ws_set_options(path=u.path or "/mqtt")
        if u.scheme == "wss":
            self.client.tls_set()
        self.client.on_connect = self._on_connect
        self.client.on_message = self._on_message
        port = u.port or (443 if u.scheme == "wss" else 80)
        self.client.connect_async(u.hostname, port, keepalive=30)
        self.client.loop_start()

    def _on_connect(self, client, userdata, flags, rc, properties=None):
        self.rc = rc
        if rc == 0:
            g = f"{self.base}/game/{self.game_id}"
            client.subscribe(f"{g}/player/{self.name}/challenge")
            client.subscribe(f"{g}/winner")
        self.connected.set()

    def _on_message(self, client, userdata, msg):
        with self.cond:
            if msg.topic.endswith("/challenge"):
                self.challenges.append(msg.payload.decode())
            elif msg.topic.endswith("/winner"):
                self.winner = msg.payload.decode()
            self.cond.notify_all()

    def answer(self, value) -> None:
        topic = f"{self.base}/game/{self.game_id}/player/{self.name}/result"
        self.client.publish(topic, str(value))

    def close(self) -> None:
        self.client.disconnect()
        self.client.loop_stop()


def run(base: str, mqtt_url: str | None, timeout: float) -> None:
    base = base.rstrip("/")
    http = httpx.Client(base_url=base, timeout=15, follow_redirects=False)
    game_id = f"smoke{secrets.token_hex(3)}"
    created = False
    player = None
    try:
        step("health")
        r = http.get("/api/health")
        check(r.status_code == 200, f"/api/health HTTP {r.status_code}: {r.text[:200]}")
        health = r.json()
        check(health.get("mqtt") is True, f"backend cannot reach the broker: {health}")
        ok(f"(games={health.get('games')}, human_check={health.get('human_check')})")

        step("config has no secrets")
        cfg = http.get("/api/config").json()
        leaked = [k for k in cfg if any(s in k.upper() for s in SECRET_KEYS)]
        check(not leaked, f"/api/config leaks {leaked}")
        ok()

        step("pages")
        for path, codes in (("/", {200}), ("/gallery/", {200}),
                            (f"/game/{game_id}/", {200}), ("/help", {302, 307})):
            r = http.get(path)
            check(r.status_code in codes, f"GET {path} HTTP {r.status_code}")
        ok()

        topic_base = cfg.get("MQTT_TOPIC_BASE", "brawlifics")
        url = mqtt_url or cfg.get("MQTT_URL") or ws_url_from(base, cfg.get("MQTT_WS_PATH", "/mqtt"))

        step("challenge catalog")
        r = http.get("/api/challenges")
        check(r.status_code == 200, f"/api/challenges HTTP {r.status_code}")
        check(len(r.json().get("profiles", [])) >= 1, "no age profiles")
        ok(f"{len(r.json()['profiles'])} age profiles")

        step("create room (only ×, ÷ and units, level 1, 5 answers)")
        room = {"game_id": game_id, "operations": ["*", "/", "u"], "level": 1, "track_length": 5}
        r = http.post("/api/game", json=room)
        check(r.status_code == 200, f"create game HTTP {r.status_code}: {r.text[:200]}")
        created = True
        settings = r.json().get("settings", {})
        check(settings.get("operations") == ["*", "/", "u"] and settings.get("level") == 1,
              f"room settings {settings}")
        check(r.json().get("track_length") == 5, f"track_length {r.json().get('track_length')}")
        ok(game_id)

        step("refuse a second room with the same name")
        r = http.post("/api/game", json={"game_id": game_id})
        check(r.status_code == 409, f"expected 409, got {r.status_code}")
        ok()

        step(f"MQTT WebSocket {url}")
        player = Player(url, game_id, "smoke_a", topic_base)
        check(player.connected.wait(15), "no MQTT connection within 15 s")
        check(player.rc == 0, f"MQTT refused the connection: {player.rc}")
        ok()

        if health.get("human_check"):
            step("human check refuses a missing solution")
            r = http.post("/api/players", json={"name": "bot", "game_id": game_id,
                                                 "image_path": "images/bs_run01.gif"})
            check(r.status_code == 403, f"expected 403, got {r.status_code}")
            ok()

        step("register 2 players")
        t0 = time.time()
        payload = None
        for name in ("smoke_a", "smoke_b"):
            payload = solve(http.get("/api/human-check").json())
            r = http.post("/api/players", json={"name": name, "game_id": game_id,
                                                 "image_path": "images/bs_run01.gif",
                                                 "altcha": payload})
            check(r.status_code == 200, f"register {name} HTTP {r.status_code}: {r.text[:200]}")
        check(set(r.json()["players"]) == {"smoke_a", "smoke_b"}, f"players: {r.json()['players']}")
        ok(f"(proof-of-work {time.time() - t0:.1f} s)")

        if health.get("human_check"):
            step("human check refuses a replay")
            r = http.post("/api/players", json={"name": "smoke_c", "game_id": game_id,
                                                 "image_path": "images/bs_run01.gif",
                                                 "altcha": payload})
            check(r.status_code == 403, f"expected 403, got {r.status_code}")
            ok()

        step("start game and race")
        r = http.post(f"/api/game/{game_id}")
        check(r.status_code == 200, f"start game HTTP {r.status_code}: {r.text[:200]}")
        deadline = time.time() + timeout
        answered = 0
        ops: set[str] = set()
        with player.cond:
            while player.winner is None:
                remaining = deadline - time.time()
                check(remaining > 0, f"no winner after {timeout:.0f} s ({answered} answers sent)")
                if player.challenges:
                    challenge = player.challenges.pop(0)
                    ops.add("u" if " = ? " in challenge else challenge.split()[1])
                    player.answer(int(solve_challenge(challenge)))
                    answered += 1
                else:
                    player.cond.wait(min(remaining, 1.0))
        check(player.winner == "smoke_a", f"winner is {player.winner!r}, expected 'smoke_a'")
        check(ops <= {"*", "/", "u"}, f"challenges used operations {ops}, room allows * / u")
        check(answered == 5, f"{answered} answers to win, room has track_length 5")
        ok(f"(winner smoke_a after {answered} answers, operations {' '.join(sorted(ops))})")

        step("game finished")
        r = http.get(f"/api/game/{game_id}")
        check(r.json().get("status") == "finished", f"status {r.json().get('status')}")
        ok()
    finally:
        if player:
            player.close()
        if created:
            http.delete(f"/api/game/{game_id}")


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("base_url", help="game URL, e.g. https://brawlifics.riusbarbera.family")
    ap.add_argument("--mqtt-url", help="broker WebSocket URL (default: from /api/config or <base>/mqtt)")
    ap.add_argument("--timeout", type=float, default=60, help="seconds for the race (default 60)")
    args = ap.parse_args()
    print(f"Brawlifics smoke test: {args.base_url}")
    try:
        run(args.base_url, args.mqtt_url, args.timeout)
    except (SmokeError, httpx.HTTPError, OSError) as e:
        print(f"FAIL\n\nSMOKE TEST FAILED: {e}")
        return 1
    print("\nSMOKE TEST PASSED: the game works.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
