"""Math challenges: operations, difficulty levels and age profiles.

A room has ChallengeSettings: the operations, one difficulty level (1-5) and the
race length. An age profile is only a recommended set of these values; the teacher
can change them before creating the room.

Every challenge is "a <op> b" with ASCII operators (+ - * /), because the browser
and the backend both evaluate it. The result is always a natural number:
subtraction never gives a negative result and division is always exact.
"""

import random
from typing import Callable, Dict, List, Optional, Tuple

from pydantic import BaseModel, Field, computed_field, field_validator, model_validator

OPERATIONS: Dict[str, str] = {
    "+": "Sumes",
    "-": "Restes",
    "*": "Multiplicacions",
    "/": "Divisions",
}

# How the players see each operation.
SIGNS: Dict[str, str] = {"+": "+", "-": "−", "*": "×", "/": "÷"}

MIN_LEVEL, MAX_LEVEL = 1, 5
TRACK_LENGTHS = (5, 10, 15, 20)

# What each level means, per operation (shown in the backoffice).
LEVELS: Dict[int, Dict[str, str]] = {
    1: {"name": "Molt fàcil",
        "+": "resultat fins a 10", "-": "números fins a 10",
        "*": "taules del 2, 5 i 10", "/": "dividir per 2, 5 o 10"},
    2: {"name": "Fàcil",
        "+": "resultat fins a 20", "-": "números fins a 20",
        "*": "taules de l'1 al 5", "/": "dividir per 1 a 5"},
    3: {"name": "Mitjà",
        "+": "números fins a 100", "-": "números fins a 100",
        "*": "totes les taules (fins al 10)", "/": "divisions de les taules"},
    4: {"name": "Difícil",
        "+": "números fins a 1.000", "-": "números fins a 1.000",
        "*": "2 xifres per 1 xifra", "/": "fins a 3 xifres entre 1 xifra"},
    5: {"name": "Molt difícil",
        "+": "números fins a 10.000", "-": "números fins a 10.000",
        "*": "2 xifres per 2 xifres", "/": "fins a 4 xifres entre 2 xifres"},
}


class AgeProfile(BaseModel):
    id: str
    name: str
    ages: str
    operations: List[str]
    level: int
    track_length: int


# Recommended settings by age (Catalan school years). Only a starting point.
PROFILES: List[AgeProfile] = [
    AgeProfile(id="p5-1r", name="Infantil 5 anys - 1r", ages="5-6 anys",
               operations=["+", "-"], level=1, track_length=5),
    AgeProfile(id="2n-3r", name="2n - 3r de primària", ages="7-8 anys",
               operations=["+", "-", "*"], level=2, track_length=10),
    AgeProfile(id="3r-4t", name="3r - 4t de primària", ages="8-9 anys",
               operations=["+", "-", "*", "/"], level=3, track_length=10),
    AgeProfile(id="5e-6e", name="5è - 6è de primària", ages="10-11 anys",
               operations=["+", "-", "*", "/"], level=4, track_length=15),
    AgeProfile(id="eso", name="ESO", ages="12 anys o més",
               operations=["+", "-", "*", "/"], level=5, track_length=15),
]
PROFILES_BY_ID = {p.id: p for p in PROFILES}
DEFAULT_PROFILE = "3r-4t"


def recommend_profile(age: int) -> AgeProfile:
    """Return the recommended profile for the age of the youngest player."""
    if age <= 6:
        return PROFILES_BY_ID["p5-1r"]
    if age <= 7:
        return PROFILES_BY_ID["2n-3r"]
    if age <= 9:
        return PROFILES_BY_ID["3r-4t"]
    if age <= 11:
        return PROFILES_BY_ID["5e-6e"]
    return PROFILES_BY_ID["eso"]


class ChallengeSettings(BaseModel):
    """Challenge settings of one room."""

    operations: List[str] = Field(
        default_factory=lambda: list(PROFILES_BY_ID[DEFAULT_PROFILE].operations))
    level: int = PROFILES_BY_ID[DEFAULT_PROFILE].level
    profile: Optional[str] = None

    @field_validator("operations")
    @classmethod
    def _check_operations(cls, value: List[str]) -> List[str]:
        ops = [op for op in OPERATIONS if op in value]  # keep the canonical order
        unknown = set(value) - set(OPERATIONS)
        if unknown:
            raise ValueError(f"unknown operations: {sorted(unknown)}")
        if not ops:
            raise ValueError("select at least one operation")
        return ops

    @field_validator("level")
    @classmethod
    def _check_level(cls, value: int) -> int:
        if not MIN_LEVEL <= value <= MAX_LEVEL:
            raise ValueError(f"level must be {MIN_LEVEL}-{MAX_LEVEL}")
        return value

    @model_validator(mode="after")
    def _check_profile(self) -> "ChallengeSettings":
        if self.profile is not None and self.profile not in PROFILES_BY_ID:
            raise ValueError(f"unknown profile: {self.profile}")
        return self

    @computed_field
    @property
    def label(self) -> str:
        """Short text for the players, for example "+ − × ÷ · Nivell 3 (Mitjà)"."""
        signs = " ".join(SIGNS[op] for op in self.operations)
        return f"{signs} · Nivell {self.level} ({LEVELS[self.level]['name']})"


def _rand(lo: int, hi: int) -> int:
    return random.randint(lo, hi)


def _add(level: int) -> Tuple[int, int]:
    if level == 1:
        a = _rand(0, 10)
        return a, _rand(0, 10 - a)
    if level == 2:
        a = _rand(1, 19)
        return a, _rand(1, 20 - a)
    top = {3: 99, 4: 999, 5: 9999}[level]
    return _rand(10, top), _rand(10, top)


def _sub(level: int) -> Tuple[int, int]:
    top = {1: 10, 2: 20, 3: 100, 4: 1000, 5: 10000}[level]
    a, b = _rand(1, top), _rand(1, top)
    return max(a, b), min(a, b)


def _mul(level: int) -> Tuple[int, int]:
    if level == 1:
        return random.choice([2, 5, 10]), _rand(1, 10)
    if level == 2:
        return _rand(1, 5), _rand(1, 10)
    if level == 3:
        return _rand(2, 10), _rand(2, 10)
    if level == 4:
        return _rand(11, 99), _rand(2, 9)
    return _rand(11, 99), _rand(11, 99)


def _div(level: int) -> Tuple[int, int]:
    # Build the division from a multiplication, so the result is always exact.
    if level == 1:
        b, q = random.choice([2, 5, 10]), _rand(1, 10)
    elif level == 2:
        b, q = _rand(1, 5), _rand(1, 10)
    elif level == 3:
        b, q = _rand(2, 10), _rand(2, 10)
    elif level == 4:
        b, q = _rand(2, 9), _rand(11, 999 // 9)
    else:
        b, q = _rand(11, 99), _rand(11, 9999 // 99)
    return b * q, b


GENERATORS: Dict[str, Callable[[int], Tuple[int, int]]] = {
    "+": _add, "-": _sub, "*": _mul, "/": _div,
}


def generate(settings: Optional[ChallengeSettings] = None) -> str:
    """Return one challenge, for example "12 + 7"."""
    settings = settings or ChallengeSettings()
    op = random.choice(settings.operations)
    a, b = GENERATORS[op](settings.level)
    return f"{a} {op} {b}"


def catalog() -> dict:
    """Everything the backoffice needs to show the settings form."""
    return {
        "operations": [{"op": op, "sign": SIGNS[op], "name": name}
                       for op, name in OPERATIONS.items()],
        "levels": [{"level": n, **info} for n, info in LEVELS.items()],
        "profiles": [p.model_dump() for p in PROFILES],
        "default_profile": DEFAULT_PROFILE,
        "track_lengths": list(TRACK_LENGTHS),
    }
