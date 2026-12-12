# LANTERNFALL

[![make.fun](https://img.shields.io/badge/make.fun-bounty-7c3aed)](https://make.fun/c/best-maze-game-20261212-1200)
[![Play](https://img.shields.io/badge/play-in%20browser-0ea5e9)](https://make.fun/c/best-maze-game-20261212-1200)
[![License: MIT](https://img.shields.io/badge/license-MIT-22c55e)](LICENSE)

**Five depths. One little light.** You are Wren, the last lantern-keeper of a drowned city. Descend through seeded stone labyrinths to relight the Heart Lantern. Brass seals demand detours; ember shards reward dead ends. Your map remembers, your golden thread leads home, and the spirits steal both oil and time. Carry light carefully—or burn a flare and change the chase.

## How to play

Find each brass key in a side passage, approach its matching gate to open it, then reach the emerald portal. The gold map beacon always marks your way out. Explore to fill the map, collect orange shards for score and stars, and drink oil flasks to sustain your lantern. Empty oil slows Wren and emboldens wisps; it never ends a run. A wisp touch adds five seconds, drains oil, and briefly protects you from another touch.

| Control | Action |
| --- | --- |
| WASD / arrows | Move immediately; any key cancels walking orders |
| Mouse hover / click | Preview a dotted route / walk to a corridor |
| Shift | Dash while stamina lasts |
| Q | Burn a flare: reveal a large map region and repel spirits |
| E | Leave a chalk arrow at a junction |
| T | Show / hide your golden breadcrumb thread |
| P / Esc | Pause / resume |
| R | Restart this depth |
| H | Field guide |
| M | Mute / unmute synthesized audio |
| Enter | Begin / resume / continue |

Finish a depth for a timed summary, steps, shard count, spirits repelled, and one to three stars. Three stars require at least 75% of the shards and a finish within par. Depth unlocks and best records survive in localStorage when available. The campaign ends with combined time, steps, shards, stars, and score.

## Run locally

Requires Node 22. Run `node serve.ts`, then open **http://localhost:8080**. There is no build or install step. The game uses no runtime dependencies, external fonts, images, audio files, or network services. You can also serve `game/` with any static HTTP server.

Package the submission with `MAKEFUN_OUTPUT_DIR=out node main.ts`. It copies `game/` and `screenshots/` to the destination and creates the canonical dossier with the bounty caps. Run `node --test tests/` (or `node --test tests/*.test.mjs`) for the generation and pathfinding suite.

## The five depths

| Depth | Maze | What changes | Par |
| --- | --- | --- | --- |
| I · The Sunken Steps | 15 × 11 | One seal; no spirits; learn the keeper's tools | 2:30 |
| II · Mossmarket | 19 × 13 | Looping lanes and the first patrolling wisp | 3:30 |
| III · The Drowned Archive | 23 × 15 | Two seals, two spirits, faster oil drain | 4:45 |
| IV · Bellfoundry Deep | 27 × 17 | Long passages, three spirits, tighter oil | 6:05 |
| V · Heart of the Dark | 31 × 21 | Three seals, four spirits, deepest darkness | 8:00 |

## Technical notes

Original Canvas 2D vector art at 1280 × 720 logical resolution, scaled for devicePixelRatio. A seeded recursive backtracker carves the maze; braiding adds loops only within gate-separated regions. Each key occupies an off-solution branch in the region before its gate. Generation checks gate-aware BFS reachability before accepting a map. Circle-versus-grid collision, responsive acceleration, stamina, line-of-sight spirit AI, camera easing, seeded effects, synthesized WebAudio, and safely guarded persistence complete the game.

Source modules have single responsibilities: `config`, `rng`, `maze-gen`, `pathfinding`, `state`, `input`, `player`, `wisps`, `particles`, `audio`, `render-world`, `render-hud`, `screens`, `staging`, and the `main` orchestrator. Tests live outside the shipped game. The vendor dossier library is the unchanged official file.

`?seed=1937` reproduces a campaign. `?shot=cover|depths|dark|victory&seed=1937` composes deterministic states through the actual game renderer with a fixed animation phase. The parent directory's `shots.mjs` captures the four JPEGs with Playwright, rejects page errors and external requests, and enforces 256 KiB per image. These staged photographs do not alter normal campaign rules.

Made for [make.fun · Make the best maze game](https://make.fun/c/best-maze-game-20261212-1200). Code and original procedural art © 2026 Yunyi Jian, MIT licensed.
