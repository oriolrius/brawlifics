"""Math challenges: operations, difficulty levels and age profiles.

A room has ChallengeSettings: the operations, one difficulty level (1-5) and the
race length. An age profile is only a recommended set of these values; the teacher
can change them before creating the room.

An arithmetic challenge is "a <op> b" with ASCII operators (+ - * /). A unit
challenge is "2,5 km = ? m" (decimal comma, as in Catalan schools). solve() gives
the answer of both; the browser has the same parser (common.js) and gets the unit
factors from GET /api/challenges. The answer is always a natural number:
subtraction never gives a negative result, division is always exact and a unit
conversion never needs decimals in the answer.
"""

import random
import re
from fractions import Fraction
from typing import Callable, Dict, List, Optional, Tuple

from brawlifics.lib.utils import safe_eval

from pydantic import BaseModel, Field, computed_field, field_validator, model_validator

OPERATIONS: Dict[str, str] = {
    "+": "Sumes",
    "-": "Restes",
    "*": "Multiplicacions",
    "/": "Divisions",
    "u": "Unitats",
}

# How the players see each operation.
SIGNS: Dict[str, str] = {"+": "+", "-": "−", "*": "×", "/": "÷", "u": "⇄"}

# Units: factor to the smallest unit of the same magnitude (mm, mg, ml, s).
UNITS: Dict[str, Tuple[str, int]] = {
    "km": ("length", 1_000_000), "hm": ("length", 100_000), "dam": ("length", 10_000),
    "m": ("length", 1_000), "dm": ("length", 100), "cm": ("length", 10), "mm": ("length", 1),
    "kg": ("mass", 1_000_000), "hg": ("mass", 100_000), "dag": ("mass", 10_000),
    "g": ("mass", 1_000), "dg": ("mass", 100), "cg": ("mass", 10), "mg": ("mass", 1),
    "kl": ("capacity", 1_000_000), "hl": ("capacity", 100_000), "dal": ("capacity", 10_000),
    "l": ("capacity", 1_000), "dl": ("capacity", 100), "cl": ("capacity", 10), "ml": ("capacity", 1),
    "h": ("time", 3600), "min": ("time", 60), "s": ("time", 1),
}
MAGNITUDES = {"length": "Longitud", "mass": "Massa", "capacity": "Capacitat", "time": "Temps"}

# Level 1: neighbour units (x10). Levels 2-3: the units used every day.
UNIT_PAIRS_NEIGHBOURS = [("m", "dm"), ("dm", "cm"), ("cm", "mm"), ("l", "dl"), ("dl", "cl"), ("cl", "ml")]
UNIT_PAIRS_COMMON = [("m", "cm"), ("m", "mm"), ("km", "m"), ("cm", "mm"), ("m", "dm"),
                     ("kg", "g"), ("l", "ml"), ("l", "cl"), ("l", "dl")]
UNIT_PAIRS_TIME = [("h", "min"), ("min", "s")]
UNIT_RE = re.compile(r"^(\d+(?:,\d+)?) ([a-z]+) = \? ([a-z]+)$")

MIN_LEVEL, MAX_LEVEL = 1, 5
TRACK_LENGTHS = (5, 10, 15, 20)

# What each level means, per operation (shown in the backoffice).
LEVELS: Dict[int, Dict[str, str]] = {
    1: {"name": "Molt fàcil",
        "+": "resultat fins a 10", "-": "números fins a 10",
        "*": "taules del 2, 5 i 10", "/": "dividir per 2, 5 o 10",
        "u": "unitats veïnes: 3 m = ? dm"},
    2: {"name": "Fàcil",
        "+": "resultat fins a 20", "-": "números fins a 20",
        "*": "taules de l'1 al 5", "/": "dividir per 1 a 5",
        "u": "m, cm, kg, g, l, ml, de gran a petita"},
    3: {"name": "Mitjà",
        "+": "números fins a 100", "-": "números fins a 100",
        "*": "totes les taules (fins al 10)", "/": "divisions de les taules",
        "u": "també hores, minuts i segons"},
    4: {"name": "Difícil",
        "+": "números fins a 1.000", "-": "números fins a 1.000",
        "*": "2 xifres per 1 xifra", "/": "fins a 3 xifres entre 1 xifra",
        "u": "totes les unitats, en les dues direccions"},
    5: {"name": "Molt difícil",
        "+": "números fins a 10.000", "-": "números fins a 10.000",
        "*": "2 xifres per 2 xifres", "/": "fins a 4 xifres entre 2 xifres",
        "u": "amb decimals: 2,5 km = ? m"},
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
               operations=["+", "-", "*", "/", "u"], level=3, track_length=10),
    AgeProfile(id="5e-6e", name="5è - 6è de primària", ages="10-11 anys",
               operations=["+", "-", "*", "/", "u"], level=4, track_length=15),
    AgeProfile(id="eso", name="ESO", ages="12 anys o més",
               operations=["+", "-", "*", "/", "u"], level=5, track_length=15),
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


def _fmt(value: Fraction) -> str:
    """2.5 -> "2,5" (decimal comma), 3 -> "3"."""
    if value.denominator == 1:
        return str(value.numerator)
    return f"{float(value):g}".replace(".", ",")


def _ratio(big: str, small: str) -> int:
    return UNITS[big][1] // UNITS[small][1]


def _units(level: int) -> str:
    """One unit conversion, for example "3 m = ? cm". The answer is an integer."""
    if level <= 3:
        pairs = UNIT_PAIRS_NEIGHBOURS if level == 1 else UNIT_PAIRS_COMMON
        if level == 3:
            pairs = pairs + UNIT_PAIRS_TIME * 2  # time is new at this level: show it more
        big, small = random.choice(pairs)
        top = {1: 9, 2: 10, 3: 20}[level]
        if (big, small) == ("h", "min"):
            top = 5
        return f"{_rand(1, top)} {big} = ? {small}"

    # Levels 4-5: any two units of one magnitude, in both directions.
    max_ratio = 1000 if level == 4 else 100_000
    magnitude = random.choice(list(MAGNITUDES))
    names = [u for u, (m, _) in UNITS.items() if m == magnitude]
    while True:
        a, b = random.sample(names, 2)
        big, small = (a, b) if UNITS[a][1] > UNITS[b][1] else (b, a)
        ratio = _ratio(big, small)
        if ratio <= max_ratio:
            break
    if random.random() < 0.5:
        # big -> small: at level 5 the number can have one decimal (2,5 km = ? m)
        if level == 5 and ratio >= 10 and random.random() < 0.6:
            value = Fraction(_rand(11, 99), 10)
            if value.denominator == 1:
                value += Fraction(1, 2)
        else:
            value = Fraction(_rand(1, 99 if level == 5 else 50))
        return f"{_fmt(value)} {big} = ? {small}"
    # small -> big: build it from the answer, so the answer is an integer
    answer = _rand(1, 50 if level == 4 else 99)
    return f"{answer * ratio} {small} = ? {big}"


def solve(text: str):
    """Answer of a challenge: arithmetic ("12 * 3") or units ("2,5 km = ? m")."""
    match = UNIT_RE.match(text)
    if match:
        value = Fraction(match[1].replace(",", "."))
        src, dst = match[2], match[3]
        if src not in UNITS or dst not in UNITS or UNITS[src][0] != UNITS[dst][0]:
            raise ValueError(f"Invalid unit challenge: {text}")
        return value * UNITS[src][1] / UNITS[dst][1]
    return safe_eval(text)


def generate(settings: Optional[ChallengeSettings] = None) -> str:
    """Return one challenge, for example "12 + 7" or "3 m = ? cm"."""
    settings = settings or ChallengeSettings()
    op = random.choice(settings.operations)
    if op == "u":
        return _units(settings.level)
    a, b = GENERATORS[op](settings.level)
    return f"{a} {op} {b}"


# Spanish and English texts of the catalog. Catalan is the base (OPERATIONS,
# LEVELS, PROFILES above); a missing key falls back to Catalan.
LANGS = ("ca", "es", "en")
TRANSLATIONS: Dict[str, dict] = {
    "es": {
        "operations": {"+": "Sumas", "-": "Restas", "*": "Multiplicaciones", "/": "Divisiones", "u": "Unidades"},
        "levels": {
            1: {"name": "Muy fácil", "+": "resultado hasta 10", "-": "números hasta 10",
                "*": "tablas del 2, 5 y 10", "/": "dividir entre 2, 5 o 10",
                "u": "unidades vecinas: 3 m = ? dm"},
            2: {"name": "Fácil", "+": "resultado hasta 20", "-": "números hasta 20",
                "*": "tablas del 1 al 5", "/": "dividir entre 1 y 5",
                "u": "m, cm, kg, g, l, ml, de grande a pequeña"},
            3: {"name": "Medio", "+": "números hasta 100", "-": "números hasta 100",
                "*": "todas las tablas (hasta el 10)", "/": "divisiones de las tablas",
                "u": "también horas, minutos y segundos"},
            4: {"name": "Difícil", "+": "números hasta 1.000", "-": "números hasta 1.000",
                "*": "2 cifras por 1 cifra", "/": "hasta 3 cifras entre 1 cifra",
                "u": "todas las unidades, en las dos direcciones"},
            5: {"name": "Muy difícil", "+": "números hasta 10.000", "-": "números hasta 10.000",
                "*": "2 cifras por 2 cifras", "/": "hasta 4 cifras entre 2 cifras",
                "u": "con decimales: 2,5 km = ? m"},
        },
        "profiles": {
            "p5-1r": ("Infantil 5 años - 1º", "5-6 años"),
            "2n-3r": ("2º - 3º de primaria", "7-8 años"),
            "3r-4t": ("3º - 4º de primaria", "8-9 años"),
            "5e-6e": ("5º - 6º de primaria", "10-11 años"),
            "eso": ("ESO", "12 años o más"),
        },
    },
    "en": {
        "operations": {"+": "Addition", "-": "Subtraction", "*": "Multiplication", "/": "Division", "u": "Units"},
        "levels": {
            1: {"name": "Very easy", "+": "result up to 10", "-": "numbers up to 10",
                "*": "2, 5 and 10 times tables", "/": "divide by 2, 5 or 10",
                "u": "neighbour units: 3 m = ? dm"},
            2: {"name": "Easy", "+": "result up to 20", "-": "numbers up to 20",
                "*": "1 to 5 times tables", "/": "divide by 1 to 5",
                "u": "m, cm, kg, g, l, ml, from large to small"},
            3: {"name": "Medium", "+": "numbers up to 100", "-": "numbers up to 100",
                "*": "all the times tables (up to 10)", "/": "divisions of the times tables",
                "u": "also hours, minutes and seconds"},
            4: {"name": "Hard", "+": "numbers up to 1,000", "-": "numbers up to 1,000",
                "*": "2 digits by 1 digit", "/": "up to 3 digits by 1 digit",
                "u": "all the units, in the two directions"},
            5: {"name": "Very hard", "+": "numbers up to 10,000", "-": "numbers up to 10,000",
                "*": "2 digits by 2 digits", "/": "up to 4 digits by 2 digits",
                "u": "with decimals: 2.5 km = ? m"},
        },
        "profiles": {
            "p5-1r": ("Age 5 - 1st grade", "5-6 years"),
            "2n-3r": ("2nd - 3rd grade", "7-8 years"),
            "3r-4t": ("3rd - 4th grade", "8-9 years"),
            "5e-6e": ("5th - 6th grade", "10-11 years"),
            "eso": ("Secondary school", "12 years or more"),
        },
    },
}


def _profile_dict(p: AgeProfile, lang: str) -> dict:
    data = p.model_dump()
    name_ages = TRANSLATIONS.get(lang, {}).get("profiles", {}).get(p.id)
    if name_ages:
        data["name"], data["ages"] = name_ages
    return data


def profile_dict(profile_id: str, lang: str = "ca") -> dict:
    return _profile_dict(PROFILES_BY_ID[profile_id], lang)


def catalog(lang: str = "ca") -> dict:
    """Everything the backoffice needs to show the settings form, in one language."""
    lang = lang if lang in LANGS else "ca"
    tr = TRANSLATIONS.get(lang, {})
    op_names = {**OPERATIONS, **tr.get("operations", {})}
    levels = {n: {**info, **tr.get("levels", {}).get(n, {})} for n, info in LEVELS.items()}
    return {
        "lang": lang,
        "operations": [{"op": op, "sign": SIGNS[op], "name": op_names[op]}
                       for op in OPERATIONS],
        "levels": [{"level": n, **info} for n, info in levels.items()],
        "profiles": [_profile_dict(p, lang) for p in PROFILES],
        "default_profile": DEFAULT_PROFILE,
        "track_lengths": list(TRACK_LENGTHS),
        "units": {u: {"magnitude": m, "factor": f} for u, (m, f) in UNITS.items()},
    }
