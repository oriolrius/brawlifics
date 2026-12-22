## v0.18.0 (2026-12-22)

### Feat

- **ui**: start page links to the backoffice to create a room

## v0.17.0 (2026-12-22)

### Feat

- **ui**: link to riusbarbera.family in the page footer

## v0.16.1 (2026-11-30)

### Fix

- **i18n**: language buttons reload the page when the URL has a hash

## v0.16.0 (2026-11-30)

### Feat

- **i18n**: game, backoffice and manual in Catalan, Spanish and English

## v0.15.1 (2026-11-30)

### Fix

- **backoffice**: delete room, clean up and close all did nothing; confirm dialog in the game style

## v0.15.0 (2026-11-30)

### Feat

- **backoffice**: tabs Nova sala / Sales; after creating a room, go to Sales and show its QR code

## v0.14.1 (2026-11-30)

### Fix

- **tests**: check challenge answers with challenges.solve, not eval (random failure with unit challenges)

## v0.14.0 (2026-11-30)

### Feat

- **challenges**: unit conversions (length, mass, capacity, time) as a new operation with 5 levels

## v0.13.0 (2026-11-30)

### Feat

- **backoffice**: new teacher page in the game style, with age chips, profile cards, operation tiles, star levels, live challenge examples, room cards and QR codes

## v0.12.0 (2026-11-30)

### Feat

- **challenges**: each room has its own operations, difficulty level and race length, with age profiles

### Fix

- **security**: do not write MQTT passwords and HUMAN_CHECK_KEY to the debug log

## v0.11.0 (2026-11-28)

### Feat

- **release**: GitHub release with the commitizen notes on every tag; just release recipe

## v0.10.2 (2026-11-28)

### Fix

- **ci**: stop the smoke-test backend so the uv cache step does not hang

## v0.10.1 (2026-11-28)

### Fix

- **tests**: remove unused imports so the CI lint step passes

## v0.10.0 (2026-11-28)

### Feat

- fix player connection, add transparent human check, health endpoint and smoke test

### Fix

- **security**: patched CA bundle and certifi 2026.10.19
