import pytest
from fastapi import HTTPException

from brawlifics.lib import challenges
from brawlifics.lib.challenges import ChallengeSettings, generate, recommend_profile, solve
from brawlifics.lib.game import Game
from brawlifics.lib.routes import GameCreateRequest, settings_from_request
from brawlifics.lib.utils import safe_eval

N = 300  # samples per case

# Highest result (and highest operand) we accept for each operation and level.
LIMITS = {
    ("+", 1): 10, ("+", 2): 20, ("+", 3): 198, ("+", 4): 1998, ("+", 5): 19998,
    ("-", 1): 10, ("-", 2): 20, ("-", 3): 100, ("-", 4): 1000, ("-", 5): 10000,
    ("*", 1): 100, ("*", 2): 50, ("*", 3): 100, ("*", 4): 891, ("*", 5): 9801,
    ("/", 1): 10, ("/", 2): 10, ("/", 3): 10, ("/", 4): 111, ("/", 5): 101,
}


@pytest.mark.parametrize("op", ["+", "-", "*", "/"])
@pytest.mark.parametrize("level", range(1, 6))
def test_results_are_natural_numbers_in_range(op, level):
    settings = ChallengeSettings(operations=[op], level=level)
    for _ in range(N):
        text = generate(settings)
        a, sign, b = text.split()
        assert sign == op
        result = safe_eval(text)
        assert result == int(result), text  # exact division
        assert 0 <= result <= LIMITS[(op, level)], text
        if op == "/":
            assert int(a) <= 9999 and int(b) >= 1, text


def test_only_selected_operations():
    settings = ChallengeSettings(operations=["*", "/"], level=3)
    ops = {generate(settings).split()[1] for _ in range(N)}
    assert ops == {"*", "/"}


def test_level_1_tables():
    settings = ChallengeSettings(operations=["*"], level=1)
    for _ in range(N):
        a, _, b = generate(settings).split()
        assert int(a) in (2, 5, 10) and 1 <= int(b) <= 10


@pytest.mark.parametrize("bad", [
    {"operations": []},
    {"operations": ["^"]},
    {"level": 0},
    {"level": 6},
    {"profile": "nope"},
])
def test_invalid_settings(bad):
    with pytest.raises(ValueError):
        ChallengeSettings(**bad)


def test_operations_keep_canonical_order():
    assert ChallengeSettings(operations=["/", "+"]).operations == ["+", "/"]


@pytest.mark.parametrize("age,profile", [
    (4, "p5-1r"), (6, "p5-1r"), (7, "2n-3r"), (8, "3r-4t"), (9, "3r-4t"),
    (10, "5e-6e"), (11, "5e-6e"), (12, "eso"), (16, "eso"),
])
def test_recommend_profile(age, profile):
    assert recommend_profile(age).id == profile


def test_profiles_are_valid():
    for p in challenges.PROFILES:
        ChallengeSettings(operations=p.operations, level=p.level, profile=p.id)
        assert p.track_length in challenges.TRACK_LENGTHS


def test_request_with_profile_only():
    settings, length = settings_from_request(GameCreateRequest(profile="p5-1r"))
    assert settings.operations == ["+", "-"] and settings.level == 1
    assert settings.profile == "p5-1r" and length == 5


def test_request_changes_profile_values():
    settings, length = settings_from_request(GameCreateRequest(profile="p5-1r", level=2))
    assert settings.level == 2 and settings.profile is None and length == 5


def test_request_without_settings_uses_default():
    settings, _ = settings_from_request(GameCreateRequest())
    default = challenges.PROFILES_BY_ID[challenges.DEFAULT_PROFILE]
    assert settings.operations == default.operations and settings.level == default.level


@pytest.mark.parametrize("bad", [
    {"profile": "nope"},
    {"operations": []},
    {"level": 9},
    {"track_length": 7},
])
def test_request_invalid(bad):
    with pytest.raises(HTTPException) as e:
        settings_from_request(GameCreateRequest(**bad))
    assert e.value.status_code == 422


def test_game_uses_room_settings():
    game = Game(game_id="t1", settings=ChallengeSettings(operations=["-"], level=1))
    player = game.add_player("Anna", "images/bs_run01.gif")
    game.start()
    a, op, b = player.challenge.split()
    assert op == "-" and int(a) <= 10 and int(b) <= 10


def test_label_and_response_roundtrip():
    from brawlifics.lib.routes import GameResponse
    game = Game(game_id="t2", settings=ChallengeSettings(operations=["*", "/"], level=2))
    assert game.settings.label == "× ÷ · Nivell 2 (Fàcil)"
    response = GameResponse(**game.model_dump())
    assert response.settings.operations == ["*", "/"]
    assert "label" in response.model_dump()["settings"]


def test_examples_endpoint():
    import asyncio
    import json
    from brawlifics.lib.routes import challenge_examples
    r = asyncio.run(challenge_examples(operations="*", level=1, n=5))
    examples = json.loads(r.body)["examples"]
    assert len(examples) == 5 and all(" * " in e for e in examples)
    with pytest.raises(HTTPException):
        asyncio.run(challenge_examples(operations="", level=1))


@pytest.mark.parametrize("level", range(1, 6))
def test_unit_answers_are_integers(level):
    settings = ChallengeSettings(operations=["u"], level=level)
    for _ in range(N):
        text = generate(settings)
        match = challenges.UNIT_RE.match(text)
        assert match, text
        src, dst = match[2], match[3]
        assert challenges.UNITS[src][0] == challenges.UNITS[dst][0], text
        answer = solve(text)
        assert answer == int(answer) and answer > 0, text
        if level <= 3:
            assert challenges.UNITS[src][1] > challenges.UNITS[dst][1], text  # big -> small
        if level < 5:
            assert "," not in text, text


def test_unit_levels_use_the_right_units():
    neighbours = {f"{a}>{b}" for a, b in challenges.UNIT_PAIRS_NEIGHBOURS}
    for _ in range(N):
        m = challenges.UNIT_RE.match(generate(ChallengeSettings(operations=["u"], level=1)))
        assert f"{m[2]}>{m[3]}" in neighbours
    seen = set()
    for _ in range(N):
        m = challenges.UNIT_RE.match(generate(ChallengeSettings(operations=["u"], level=3)))
        seen.add(challenges.UNITS[m[2]][0])
    assert "time" in seen


@pytest.mark.parametrize("text,answer", [
    ("3 m = ? cm", 300), ("2,5 km = ? m", 2500), ("4000 g = ? kg", 4),
    ("1 h = ? min", 60), ("8,5 min = ? s", 510), ("250 cl = ? dl", 25),
    ("12 * 3", 36), ("12 / 4", 3),
])
def test_solve(text, answer):
    assert solve(text) == answer


@pytest.mark.parametrize("text", ["3 m = ? kg", "3 xx = ? m"])
def test_solve_refuses_bad_units(text):
    with pytest.raises(ValueError):
        solve(text)


def test_player_accepts_unit_answer():
    from brawlifics.lib.player import Player
    p = Player(name="Anna", game_id="g", image_path="x")
    p.challenge = "2,5 km = ? m"
    assert p.check_challenge("2499") is False
    assert p.check_challenge("2500") is True


def test_catalog_has_units():
    units = challenges.catalog()["units"]
    assert units["km"] == {"magnitude": "length", "factor": 1_000_000}


@pytest.mark.parametrize("lang", ["ca", "es", "en"])
def test_catalog_languages(lang):
    cat = challenges.catalog(lang)
    assert cat["lang"] == lang
    ops = {o["op"]: o["name"] for o in cat["operations"]}
    assert set(ops) == set(challenges.OPERATIONS)
    for level in cat["levels"]:
        for key in ["name", *challenges.OPERATIONS]:
            assert level[key], (lang, level["level"], key)
    for p in cat["profiles"]:
        assert p["name"] and p["ages"]
    if lang == "es":
        assert ops["+"] == "Sumas" and cat["levels"][0]["name"] == "Muy fácil"
    if lang == "en":
        assert ops["u"] == "Units" and cat["profiles"][-1]["name"] == "Secondary school"


def test_catalog_unknown_language_is_catalan():
    assert challenges.catalog("xx")["lang"] == "ca"


def test_translations_cover_every_key():
    for lang, tr in challenges.TRANSLATIONS.items():
        assert set(tr["operations"]) == set(challenges.OPERATIONS), lang
        for n, info in challenges.LEVELS.items():
            assert set(tr["levels"][n]) == set(info), (lang, n)
        assert set(tr["profiles"]) == set(challenges.PROFILES_BY_ID), lang


@pytest.mark.parametrize("lang,suffix", [("ca", ""), ("es", "es/"), ("en", "en/"), ("xx", "")])
def test_help_redirect_language(lang, suffix):
    import asyncio
    from brawlifics.lib.config import config
    from brawlifics.lib.routes import get_help
    r = asyncio.run(get_help(lang))
    assert r.headers["location"] == config.HELP_URL.rstrip("/") + "/" + suffix if suffix else config.HELP_URL
