# Validation — 1 December 2026

## Engine and geographic data

- All six copied engine files compared byte-for-byte with source commit `4a60647a2f98cc1ae6d41cf34b518d5b6f7f4fed`: unchanged.
- AOI overridden to 6000 m and pack latitude/longitude. Height 100 m; wind-derived drift 11 m; five balloons.
- 570 valid and 482 rejected sites. Nominal radius 131.81480067421143 m.
- Greedy order: 400, 406, 191, 178, 378. Weighted coverage: 0.6722905428566222.
- Inspected `alignment-check.jpg`: +y is north; no JPG flip. Rejected debris crosses follow the visible scar. Valid sites generally lie outside it, with the source engine retaining mapped bridge exceptions. Source mapping: scene.js UV v=(y+S/2)/S, standard TextureLoader flipY; Canvas therefore uses image v=0.5-y/S.

## Automated checks

`npm test`: all six tests passed, covering browser-IIFE versus Node scoring to 1e-9, greedy order, snapping, rejection strings, coordinate inversion, people counts and x-ray mask codes.

Real browser run at `/tests/browser.html` on the development server: all six reported checks passed. Fixed set `[0,5,10,15,20]` scored `0.000020178465773885365`, exactly matching Node. Browser greedy order and coverage exactly matched Node. One observed placement-only duration was 2.40 ms; this is a test observation, not a hard-coded game value.

`npm run build`: static output below 2 MB; full inventory in `build-report.json`. Coverage data plus imagery: 1,311,735 bytes. No external runtime assets or external fetch calls. Dependency installer reported zero vulnerabilities after updating Vite.

## Desktop browser — 1920 × 1080

- Intro comparison renders both dated Sentinel-2 captures and original ARES character.
- Started round, placed balloons, received original invalid-site messages, deployed early, watched sequential greedy placements and changing score bars.
- Observed a human score of 34% and ARES 67%; displayed people estimates were separate from weighted scores.
- Opened a balloon x-ray and replayed.

## Phone browser — 375 × 812

- Intro and play controls remain usable. Intro scrolls vertically to retain the imagery and event caption.
- Played a full 45-second timer round; it ended automatically, revealed ARES 67%, and enabled Play again.
- Played another round with manual placement and a successful balloon drag; deployed early.
- Switched Your plan / ARES plan and inspected balloons on both maps. Inspection zooms into the footprint.
- Fixed the mobile score bars after visual inspection; confirmed they render.
- Confirmed no browser console errors on the checked game page.
- Final camera bounds visually checked after the zoom/pan correction; the initial phone map fills its board without an empty band. Keyboard arrow/Enter placement and Delete removal also verified in the browser. About dialog displays the required model assumptions, hardware distinction and data credits.

## Practical limits

- This is an exhibition model, not an operational disaster-response tool. Fine x-ray samples and the people scoring grid have different resolutions; both are explained in the UI.
- Real hardware measurements, weather choice, live feeds and backend features are outside v1.
- No public Vercel deployment was performed; connect the team's account and import this folder to deploy.
