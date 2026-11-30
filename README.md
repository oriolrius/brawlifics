# Brawlifics = Brawl Stars + Scientifics

## Introduction

Brawlifics is a math-based racing game that combines Brawl Stars characters with educational challenges. Players compete by solving math problems to advance their character along a race track.

## How It Works

1. Manager access backoffice and create a game room and share the room name, or the room link.
   The room has its own challenge settings: operations (+ − × ÷ and unit conversions such as
   `3 m = ? cm` for length, mass, capacity and time), difficulty level (1-5) and
   race length (5, 10, 15 or 20 correct answers). An age profile fills them in.
1. Players join a game room.
   - Enters their name
   - Selects or uploads a character sprite (stored in `assets/images/`)
   - Waits for other players to join
1. During the game:
   - Players receive math challenges, only with the operations and level of the room
   - Solving challenges correctly moves their character forward
   - Progress is shown on a race track visualization
   - First player to reach the finish line wins
   - Winner gets a celebration
   - Manager can see the progress in the backoffice

[![Video: HowTo](https://img.youtube.com/vi/jG4_qs6_E4E/0.jpg)](https://www.youtube.com/watch?v=jG4_qs6_E4E)

## Languages

The game, the backoffice and the manual are in **Catalan**, **Spanish** and **English**.
The **CA · ES · EN** buttons (top right) change the language; `?lang=xx` in a link also works.
The first visit uses the browser language. Texts: `assets/js/i18n.js` and `TRANSLATIONS` in
`brawlifics/lib/challenges.py`.

## Player manual

The player and teacher manual, with screenshots, is on GitHub Pages:
[Català](https://oriolrius.github.io/brawlifics/) · [Castellano](https://oriolrius.github.io/brawlifics/es/) ·
[English](https://oriolrius.github.io/brawlifics/en/) (source in [`docs/`](docs/index.md)).
Every page of the game has a **Help** button; `/help?lang=xx` redirects to the manual in that language.

## Architecture

### Parts

- `Frontend` for players where they can join the game.
- `Backoffice` for managers to create and monitor games.
- `Backend` server to manage game state and communication.

### Backend

- Built with `FastAPI`, `Python` and using `uv` for project management
- MQTT broker (Mosquitto) handles real-time communication
- Synchronous communication uses HTTP
- Game state management through [`Server`](brawlifics/lib/server.py) class
- No database, all state is in-memory
- Configuration via environment variables (see `.env.example`)
- `Justfile`  is a handy way to save and run project-specific commands. More info [here](https://just.systems/)

### Frontend

- Pure JavaScript with HTML/CSS
- Real-time updates via MQTT over WebSocket
- Key components:
  - [game.js](assets/js/game.js): Main game logic and UI
  - [backoffice.js](assets/js/backoffice.js): Admin interface
- Player states are stored in the browser's `localStorage`

### MQTT Topics

- `brawlifics/game/{game_id}/player/{player}`: Player information
- `brawlifics/game/{game_id}/player/{player}/challenge`: Math challenges
- `brawlifics/game/{game_id}/player/{player}/result`: Players sent challenge results
- `brawlifics/game/{game_id}/status`: Game state updates
- `brawlifics/game/{game_id}/winner`: Winner announcements

## Backoffice

The backoffice interface (`/backoffice`) allows administrators to:

- Create new game rooms, with their challenge settings. Enter the age of the youngest
  player to get the recommended profile (`brawlifics/lib/challenges.py` has the profiles
  and what each level means; API `GET /api/challenges`, `GET /api/challenges/recommend?age=N`)
- Monitor active games
- Start/remove games
- Clean up finished games

## Security

- Not a production-grade application: the backoffice has no authentication.
- `/api/config` sends only public values (no passwords or keys).
- Browsers connect to the broker **anonymously**; the Mosquitto ACL (`etc/acl`) lets them
  read `brawlifics/#` and write only `brawlifics/game/+/player/+/result`. The backend uses
  the `backend` user.
- **Transparent human check**: registering a player and uploading a character need an
  ALTCHA-compatible proof-of-work (`brawlifics/lib/human.py`, `assets/js/common.js`).
  The browser solves it in the background (< 1 s), no clicks, no cookies, no third party.
  Each solution is valid once, for 5 minutes. Settings: `HUMAN_CHECK`, `HUMAN_CHECK_KEY`,
  `HUMAN_CHECK_MAX_NUMBER`.
- Uploads: GIF only (magic bytes), 5 MB max, safe file names, no overwrite.
- Static files are served only from inside `assets/` (no path traversal).

## Health and smoke test

- `GET /api/health` → `200 {"status":"ok","mqtt":true,...}`, or `503` when the backend
  cannot reach the broker.
- `scripts/smoke.py` plays a full game against any instance: health, config without secrets,
  pages, anonymous MQTT WebSocket, human check (missing solution and replay refused),
  2 players, race until the winner, room deleted at the end.

  ```bash
  just smoke https://brawlifics.riusbarbera.family
  just smoke http://localhost:8000 --mqtt-url ws://localhost:9001/mqtt
  ```

- CI (`.github/workflows/publish.yml`) runs the unit tests and the smoke test against a
  fresh broker + backend before it publishes the image.

## Development Setup

1. MQTT broker is required, if you don't have one, you can use the provided `compose.yml` file to start one:

   ```bash
   docker-compose up mqtt -d
   ```

1. Then start the server:

   ```bash
   uv run uvicorn brawlifics.server:app --reload --log-level debug --host 0.0.0.0 --port 8000
   ```

### Trick for doing it at once

```bash
just run_server_dev
```

## Testing

There are unit tests for player, game, and server classes. Run them with:

```bash
just test_player
just test_game
just test_server
```

Full backend testing simulating varios players with various game rooms:

```bash
just test_player_journey
```

## Deployment

Based on Docker, there is a GitHub Action that builds and pushes the image to the GitHub Container Registry.

In the folder `deploy`, there are files to deploy the application using Docker Compose.

If you already have an MQTT broker, just configure .env with the proper credentials and remove the `mqtt` service from the `compose.yml` file.

Typical steps:

1. Adjust the `.env` file inspired by `deploy/.env.example`.
1. Put a reverse proxy in front (TLS). On the game host:
   - `/` → backend `:8000`
   - `/mqtt` → broker `:9001` with **WebSockets upgrade on**
   The browser connects to `wss://<game-host>/mqtt` (same origin), so the broker needs no
   certificate and no public port.
1. Check the `compose.yml` file and adjust it if necessary.
1. `compose.yml` maps folder `images` because players can upload images and they have to persist between container restarts.
1. Run the following command:

   ```bash
   docker-compose up -d
   ```

Then application is ready in your URL for players, and in `/backoffice` for managers.

## References

- [Brawl Stars font details](https://fontmeme.com/brawl-stars-font/)
- [Nougat Font](https://fontmeme.com/fonts/nougat-font/)

## License

This project is licensed under the terms of the [GNU General Public License v3.0](LICENSE). You are free to use, modify, and distribute this software as long as you follow the terms of the license.
