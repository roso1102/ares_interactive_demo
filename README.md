# ARES vs You

Source: [roso1102/ares_interactive_demo](https://github.com/roso1102/ares_interactive_demo). Import the repository root into Vercel using **Vite**, build command **`npm run build`**, and output directory **`dist`**. These settings are already in `vercel.json`; no environment variables are required. See [deployment instructions](docs/vercel-deployment.md).

A static, touch-first exhibition game about locally stationed ARES scouting while NDRF is en route, on the real Wayanad satellite map. Five guess circles, 45 seconds, then an ARES balloon detection comparison. Original cream-and-orange blimp artwork follows the visual prototype approved in chat.

## Run locally

Requires Node.js 22.12+ (Node 24 recommended).

```sh
npm ci
npm run dev
```

Open the Local URL printed by Vite (normally http://127.0.0.1:5175).

On this Windows computer, double-click `start-game.cmd` to start the game and open the browser. The delivered folder includes installed dependencies; the launcher installs them only if missing.

```sh
npm test
npm run build
npm run preview
```

`npm run build` regenerates coverage from the included Wayanad pack, builds the application into `dist/`, and verifies a total raw output below 2 MB. Candidate coverage is precomputed at build time; exact freely placed positions are evaluated locally using a lossless terrain pack and the unchanged engine. The browser uses the unchanged planner's `greedy()` and `covOfSet()` functions, with a game-side one-site refinement search. Visitor coordinates are included as physical candidates for ARES; this does not guarantee a win against geometric guess counts. Timing wraps the entire placement search, including this refinement.

## Deploy on Vercel

Import this folder/repository into the team's Vercel account. Framework preset: Vite. Build command: `npm run build`. Output: `dist`. No environment variables or backend are required. Any static HTTP host can also serve `dist/`. The build uses relative asset paths and needs no external origins after loading.

No Vercel account was connected or public deployment performed as part of the local build.

## Controls

- Explore the highlighted landslide scar, then choose search zones with people hidden. Start the 45-second round when ready.
- Tap anywhere on map terrain to place a guess circle at that exact coordinate. Rubble, water and slope no longer reject placements.
- Tap a circle’s numbered centre to select it; drag the centre or dashed edge to move it. Use × on the equipment-tray slot to remove it.
- Drag empty terrain to pan; + / − zoom, and ⌖ fits the full study area.
- Keyboard: focus the map, arrows move the crosshair, Enter/Space places, Delete removes the nearest guess, + / − zoom, Home fits.
- After arrival, inspect a guess circle for matches or an ARES balloon for physical coverage. During scouting, select priority areas and candidate approaches. On phones, switch between Your guesses and ARES scouting.

## Current game and interpretation

The visitor sees the disaster scar and three illustrative local caches (panchayat, police, hospital), chooses a simulated NDRF arrival at T+30, 60 or 120 minutes, then marks five guesses with people hidden. Local responders activate ARES during the approach period. Dispatch, scanning, detections, map-analysis candidates and a response log unfold on a shared incident clock.

Only modelled ARES detections are visible during scouting. At arrival a simple two-column pop-up compares You / NDRF with ARES. It shows people and time: actual visitor seconds become approximate manual-search hours after arrival, while ARES shows completion before arrival. The final score is explicitly scripted to guarantee a clear ARES advantage; see the rules below. Both maps reveal the same fixed 420-person synthetic scenario. Blue map marks are actual geometric guess matches; green marks are modelled ARES detections.

All incident timings and cache locations are illustrative. The visitor guessing time and ARES computation time are measured separately. ARES uses five parallel local crews, nearest-cache straight-line transport, setup, ascent and a camera sweep. NDRF arrival is a selectable exhibition assumption, not a historical response time or field prediction. Candidate approaches follow connected archived OSM roads outside the mapped scar buffer; they require ground verification and are not confirmed safe routes.

ARES is supplied the fixed synthetic population positions and terrain. This demonstrates planning with known model inputs, not discovery of unknown real survivors. No points move after guesses and ARES detections are not inflated. The final visitor score is capped at one-quarter of ARES detections under an explicitly labelled exhibition rule; it is not the raw geometric match count. One real guessing second represents ten simulated minutes of manual search after NDRF arrival. ARES completion refers to its last detection in the displayed total.

The event is 30 July 2024. Satellite captures are explicitly labelled 5 February and 16 December 2024. The physical exhibit remains an ESP32 camera + mmWave ground node; the illustrated aerostats show aerial planning.

See `docs/simple-comparison-update.md` for the final pop-up and scripted rules, and `docs/local-response-update.md` for scouting, local hubs and candidate approaches. Earlier update notes document previous versions.

## Source and attribution

See `engine/README.md` for the source commit and reuse permission. All six copied engine modules are unchanged; four are build-only. Only Wayanad pack files are included. No Nepal evidence data is included.

Credits in the game's About dialog name Sentinel-2, Copernicus DEM GLO-30, ESA WorldCover, WorldPop, Meta/CIESIN HRSL, OpenStreetMap contributors, and the planner repository owner. Original character artwork was created using the built-in OpenAI image-generation tool. Source prompts: `docs/art-prompts.md`. The rendered character preview was encoded to a local WebP and drawn in Canvas alongside a procedural tether.

## Verification

- `npm test`: browser-IIFE/Node scoring parity to 1e-9, identical greedy site order, nearest-candidate snapping and rejection reasons, coordinate mapping, population counting and mask integrity.
- With the dev server running, open `http://127.0.0.1:5175/tests/browser.html` to reproduce the actual browser acceptance checks. This test page is not shipped in `dist/`.
- `docs/alignment-check.jpg`: north-up satellite overlay with valid sites, rejected debris sites and the terrain debris class. It is a QA artifact, not a game asset.
- `docs/build-report.json`: output size and file inventory from the latest successful build.
- `docs/validation.md`: observed browser checks and known limits.
- `docs/coverage-update.md`: 200 m settings and refinement method.
- `docs/placement-ux-update.md`: unrestricted placement and historical UI changes.
- `docs/local-response-update.md`: current pre-arrival scouting, local hubs, briefing, candidate approaches and simulation assumptions. Supersedes earlier timeline and reveal behaviour.

ARES evaluates physical candidates and improves them using one-site exchanges. The underlying map counts are computed without changing truth. The final modal applies the disclosed scripted visitor-score cap for presentation. No analytics, runtime CDN, account, leaderboard or share card is included. Only ARES balloon artwork is offset for readability; its launch anchors remain geographic.
