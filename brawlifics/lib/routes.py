import os
import re
import asyncio
from pathlib import Path
from typing import Optional, Dict, List
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from fastapi.responses import FileResponse, Response, JSONResponse, RedirectResponse
from fastapi import Depends, Request
from pydantic import BaseModel, ValidationError
import tomli
from brawlifics.lib.logger import logger
from brawlifics.lib.server import Server
from brawlifics.lib.mqtt_client import AsyncMqttClient, broker_ping
from brawlifics.lib.utils import get_first_frame
from brawlifics.lib.human import human_check
from brawlifics.lib import challenges
from brawlifics.lib.challenges import ChallengeSettings
from brawlifics.lib.config import config as app_config

# Player names go into MQTT topics: no "/", "+", "#" or control characters.
PLAYER_NAME_RE = re.compile(r"^[\w][\w .'-]{0,19}$", re.UNICODE)
IMAGE_NAME_RE = re.compile(r"[^A-Za-z0-9_.-]")
# Room names also go into MQTT topics and URLs.
GAME_ID_RE = re.compile(r"^[A-Za-z0-9]{1,20}$")
MAX_UPLOAD_BYTES = 5 * 1024 * 1024


def safe_asset(file_path: str, assets_folder: str = "assets") -> Path:
    """Resolve a file inside the assets folder, refuse path traversal."""
    root = Path(assets_folder).resolve()
    candidate = (root / file_path).resolve()
    if root not in candidate.parents and candidate != root:
        raise HTTPException(status_code=404, detail="File not found")
    if not candidate.is_file():
        raise HTTPException(status_code=404, detail="File not found")
    return candidate


def serve_asset(file_path: str, first_frame: bool, assets_folder: str = "assets"):
    requested_file = safe_asset(file_path, assets_folder)
    if requested_file.suffix == ".gif" and first_frame:
        try:
            return Response(get_first_frame(str(requested_file)), media_type="image/png")
        except ValueError:
            raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(str(requested_file))


def require_human(payload: Optional[str]) -> None:
    if app_config.HUMAN_CHECK and not human_check.verify(payload):
        raise HTTPException(status_code=403, detail="Human check failed")

router = APIRouter()


async def get_server(request: Request):
    return request.app.state.server


async def get_config(request: Request):
    return request.app.state.config


# Models for request/response
class PlayerCreateRequest(BaseModel):
    name: str
    game_id: str
    image_path: str
    altcha: Optional[str] = None


class PlayerResponse(BaseModel):
    name: str
    game_id: str
    image_path: str
    position: float
    status: str
    challenge: Optional[str] = None


class GameCreateRequest(BaseModel):
    game_id: Optional[str] = None
    # Challenge settings. A profile gives the default values; operations,
    # level and track_length, when sent, replace the values of the profile.
    profile: Optional[str] = None
    operations: Optional[List[str]] = None
    level: Optional[int] = None
    track_length: Optional[int] = None


class GameResponse(BaseModel):
    game_id: str
    status: str
    track_length: float
    players: Dict[str, PlayerResponse]
    settings: ChallengeSettings = ChallengeSettings()


def settings_from_request(request: GameCreateRequest) -> tuple[ChallengeSettings, float]:
    """Build the room settings, or raise 422 with a clear message."""
    profile = None
    if request.profile:
        profile = challenges.PROFILES_BY_ID.get(request.profile)
        if not profile:
            raise HTTPException(status_code=422, detail=f"Unknown profile: {request.profile}")
    base = profile or challenges.PROFILES_BY_ID[challenges.DEFAULT_PROFILE]
    try:
        settings = ChallengeSettings(
            operations=request.operations if request.operations is not None else base.operations,
            level=request.level if request.level is not None else base.level,
        )
    except ValidationError as e:
        detail = "; ".join(err["msg"].removeprefix("Value error, ") for err in e.errors())
        raise HTTPException(status_code=422, detail=detail)
    if request.track_length is not None:
        if request.track_length not in challenges.TRACK_LENGTHS:
            raise HTTPException(
                status_code=422,
                detail=f"track_length must be one of {list(challenges.TRACK_LENGTHS)}",
            )
        track_length = float(request.track_length)
    elif profile:
        track_length = float(profile.track_length)
    else:
        track_length = app_config.TRACK_LENGTH
    # Keep the profile name only when the teacher did not change its values.
    if profile and (
        settings.operations == profile.operations
        and settings.level == profile.level
        and track_length == profile.track_length
    ):
        settings.profile = profile.id
    return settings, track_length


@router.get("/api/version")
async def get_version():
    with open("pyproject.toml", "rb") as f:
        pyproject = tomli.load(f)
    return {"version": pyproject["project"]["version"]}


@router.get("/api/config")
async def get_api_config(
    request: Request,
    config: any = Depends(get_config),
) -> JSONResponse:
    # Only public values: no passwords or keys go to the browser.
    return JSONResponse(content=config.get_public_dict())


@router.get("/api/human-check")
async def get_human_check() -> JSONResponse:
    """ALTCHA-compatible challenge. The browser solves it in the background."""
    return JSONResponse(
        content=human_check.create_challenge(),
        headers={"Cache-Control": "no-store"},
    )


@router.get("/api/health")
async def get_health(server: Server = Depends(get_server)) -> JSONResponse:
    """Liveness + broker reachability, for monitors and the smoke test."""
    mqtt_ok = await asyncio.to_thread(broker_ping)
    body = {
        "status": "ok" if mqtt_ok else "degraded",
        "mqtt": mqtt_ok,
        "games": len(server.get_games()),
        "human_check": app_config.HUMAN_CHECK,
    }
    return JSONResponse(content=body, status_code=200 if mqtt_ok else 503)


@router.get("/api/challenges")
async def get_challenge_catalog(lang: str = "ca") -> JSONResponse:
    """Operations, levels and age profiles for the backoffice form (ca, es or en)."""
    return JSONResponse(challenges.catalog(lang))


@router.get("/api/challenges/examples")
async def challenge_examples(operations: str = "+,-,*,/", level: int = 3, n: int = 6) -> JSONResponse:
    """Example challenges for a settings choice (preview in the backoffice)."""
    try:
        settings = ChallengeSettings(
            operations=[op for op in operations.split(",") if op], level=level)
    except ValidationError as e:
        detail = "; ".join(err["msg"].removeprefix("Value error, ") for err in e.errors())
        raise HTTPException(status_code=422, detail=detail)
    n = max(1, min(n, 12))
    return JSONResponse({"examples": [challenges.generate(settings) for _ in range(n)]})


@router.get("/api/challenges/recommend")
async def recommend_challenges(age: int, lang: str = "ca") -> JSONResponse:
    """Recommended profile for the age of the youngest player."""
    if not 3 <= age <= 18:
        raise HTTPException(status_code=422, detail="age must be 3-18")
    return JSONResponse(challenges.profile_dict(challenges.recommend_profile(age).id, lang))


@router.get("/help")
async def get_help(lang: str = "ca"):
    """Manual on GitHub Pages: Catalan at the root, Spanish at es/, English at en/."""
    url = app_config.HELP_URL
    if lang in ("es", "en"):
        url = url.rstrip("/") + f"/{lang}/"
    return RedirectResponse(url)


# Backoffice static files
@router.get("/backoffice/{file_path:path}")
async def get_backoffice_assets(
    file_path: str, first_frame: bool = False, assets_folder: str = "assets"
):
    return serve_asset(file_path or "backoffice.html", first_frame, assets_folder)


# Front page
@router.get("/")
async def get_front_page():
    return FileResponse("assets/index.html")


@router.get("/local/{file_path:path}")
async def get_front_page_assets(file_path: str):
    return serve_asset(file_path, False)


# Game static files
@router.get("/game/{game_id}/{file_path:path}")
async def get_player_assets(
    game_id: str,
    file_path: str,
    first_frame: bool = False,
    assets_folder: str = "assets",
):
    return serve_asset(file_path or "game.html", first_frame, assets_folder)


# Gallery static files
@router.get("/gallery/{file_path:path}")
async def get_gallery_assets(
    file_path: str, first_frame: bool = False, assets_folder: str = "assets"
):
    return serve_asset(file_path or "gallery.html", first_frame, assets_folder)


class GalleryImageResponse(BaseModel):
    name: str
    path: str


@router.get("/api/gallery", response_model=List[GalleryImageResponse])
async def get_gallery_images() -> List[GalleryImageResponse]:
    images_dir = "assets/images"
    images = []
    for filename in sorted(os.listdir(images_dir)):
        if filename.endswith(".gif"):
            images.append(
                GalleryImageResponse(
                    name=filename.replace(".gif", ""), path=f"images/{filename}"
                )
            )
    return images


@router.post("/api/gallery", response_model=GalleryImageResponse)
async def upload_image(
    file: UploadFile = File(...), altcha: Optional[str] = Form(None)
) -> GalleryImageResponse:
    require_human(altcha)
    filename = IMAGE_NAME_RE.sub("_", os.path.basename(file.filename or ""))
    if not filename.lower().endswith(".gif") or len(filename) > 64:
        raise HTTPException(status_code=400, detail="Only GIF files are allowed")
    data = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="File too large (max 5 MB)")
    if not data.startswith((b"GIF87a", b"GIF89a")):
        raise HTTPException(status_code=400, detail="Only GIF files are allowed")
    file_location = Path("assets/images") / filename
    if file_location.exists():
        raise HTTPException(status_code=409, detail="A character with this name exists")
    try:
        file_location.write_bytes(data)
    except OSError as e:
        logger.error(f"Upload failed: {e}")
        raise HTTPException(status_code=500, detail="Upload failed")
    return GalleryImageResponse(
        name=filename[:-4], path=f"images/{filename}"
    )


# Create game
@router.post("/api/game")
async def create_game(
    request: GameCreateRequest,
    server: Server = Depends(get_server),
    config: str = Depends(get_config),
) -> GameResponse:
    logger.debug(f"Creating game with request: {request}")
    game_id = (request.game_id or "").strip() or None
    if game_id is not None:
        if not GAME_ID_RE.match(game_id):
            raise HTTPException(status_code=422, detail="Invalid room name")
        if server.get_game(game_id):
            raise HTTPException(status_code=409, detail="A room with this name exists")
    settings, track_length = settings_from_request(request)
    game = server.create_game(game_id=game_id, track_length=track_length, settings=settings)
    logger.debug(f"Game created: {game}")
    logger.debug(f"Config: {config.MQTT_BROKER}")
    mqtt_client = AsyncMqttClient(
        config.MQTT_BROKER, config.MQTT_PORT, game, config.RESULT_TOPIC
    )
    await mqtt_client.connect()
    game.set_mqtt_client(mqtt_client)
    return GameResponse(**game.model_dump())


# Game status
@router.get("/api/game/{game_id}")
async def get_game(game_id: str, server: Server = Depends(get_server)) -> GameResponse:
    game = server.get_game(game_id)
    if not game:
        raise HTTPException(status_code=404, detail="Game not found")

    return GameResponse(**game.model_dump())


# Start game
@router.post("/api/game/{game_id}")
async def start_game(
    game_id: str, server: Server = Depends(get_server)
) -> GameResponse:
    if server.start_game(game_id):
        # Game.start() sends the first challenge to every player, and
        # Game.handle_answer() sends the next one after a correct answer.
        return server.get_game(game_id)
    raise HTTPException(status_code=404, detail="Game not found")


class CloseAllGamesResponse(BaseModel):
    games_removed: int


@router.delete("/api/game")
async def close_all_games(
    server: Server = Depends(get_server),
) -> CloseAllGamesResponse:
    return CleanupGamesResponse(games_removed=server.close_all_games())


class GameDeleteResponse(BaseModel):
    message: str


@router.delete("/api/game/{game_id}")
async def delete_game(
    game_id: str, server: Server = Depends(get_server)
) -> GameDeleteResponse:
    if server.remove_game(game_id):
        return GameDeleteResponse(message="Game deleted")
    raise HTTPException(status_code=404, detail="Game not found")


class CleanupGamesResponse(BaseModel):
    games_removed: int


@router.patch("/api/game")
async def cleanup_games(server: Server = Depends(get_server)) -> CleanupGamesResponse:
    return CleanupGamesResponse(games_removed=server.cleanup_games())


class GamesListResponse(BaseModel):
    games: List[GameResponse]


@router.get("/api/game", response_model=GamesListResponse)
async def get_games_as_list(server: Server = Depends(get_server)) -> GamesListResponse:
    games = server.get_games()
    games_list = [GameResponse(**game.model_dump()) for game in games]
    return GamesListResponse(games=games_list)


# Add player to game
@router.post("/api/players")
async def add_player_to_game(
    request: PlayerCreateRequest, server: Server = Depends(get_server)
) -> GameResponse:
    logger.debug(f"Adding player to game: {request.name} -> {request.game_id}")
    require_human(request.altcha)
    name = request.name.strip()
    if not PLAYER_NAME_RE.match(name):
        raise HTTPException(status_code=422, detail="Invalid player name")
    game = server.get_game(request.game_id)
    logger.debug(f"Game: {game}...")
    if not game:
        logger.debug(f"Game not found: {request.game_id}")
        raise HTTPException(status_code=404, detail="Game not found")
    elif len(game.players) >= app_config.MAX_PLAYERS:
        logger.debug(f"Game is full: {request.game_id}")
        raise HTTPException(status_code=405, detail="Game is full")
    elif game.status != "waiting":
        logger.debug(f"Game already started: {request.game_id}")
        raise HTTPException(status_code=400, detail="Game already started")

    game.add_player(name, request.image_path)
    logger.debug(f"Player added to game: {request}")
    return GameResponse(**game.model_dump())
