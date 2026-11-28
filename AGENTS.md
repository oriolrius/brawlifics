# Brawlifics — agent instructions

Math racing game: FastAPI backend (`brawlifics/`), plain JS frontend (`assets/`),
Mosquitto broker (MQTT over WebSockets for browsers). UI language: Catalan.

## Repos and deploy

- Code: Gitea `oriolrius/brawlifics` (origin) and GitHub `oriolrius/brawlifics`.
  GitHub Actions builds `ghcr.io/oriolrius/brawlifics` (tags `latest` + version).
- Production: k5 `/docker-data/brawlifics` (hand-managed compose, repo
  `oriolrius/brawlifics-k5`). Runbook: infra-kb `sources/services/brawlifics.md`.
- Manual (GitHub Pages): `docs/` → https://oriolrius.github.io/brawlifics/

## Rules

- Python with `uv` only. Lint: `uv run ruff check brawlifics scripts tests`.
- Unit tests: `just test_unit`. After a change in the game flow, run the smoke test:
  `just smoke <url>` (local: start Mosquitto with `etc/` and the backend first).
- Never send secrets to the browser: `/api/config` returns `Config.PUBLIC_KEYS` only.
- Browsers are anonymous MQTT clients; keep `etc/acl` and `deploy/etc/acl` in sync.
- Release: conventional commits, then `just release` (cz bump, push `origin` and `github`
  with tags, Gitea release with the cz notes). The CI job `release` makes the GitHub release
  with the same notes. Never publish a release with empty notes.
- When the UI changes, update the screenshots in `docs/img/` and `docs/index.md`.
