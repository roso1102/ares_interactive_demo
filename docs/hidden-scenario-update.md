# Hidden scenario and timed detection comparison — 1 December 2026

The visitor still places five balloon/search zones freely. People are never rendered during the disaster introduction, mission briefing, placement round or the ARES placement animation. After ARES finishes, both maps reveal the same fixed synthetic scenario of 420 people.

## Fixed locations and counting

The unchanged source engine's `genPeople` creates the scenario once at build time with seed 7. It samples the real-data pack's building/hazard prior and disperses a background population across the study area. Coordinates are not resampled or moved after either plan. Browser coordinate arrays are frozen.

The source engine's `coverPeople` evaluates camera visibility and detection at each individual point. The game's joint rule also requires the source uplink margin to meet `fade`. Counts are unique person IDs, so overlap does not count a person twice. Both teams use identical detection rules. Free positions are evaluated with the same functions.

The main score is now **modelled people detected**, not the earlier priority-weighted belief-grid coverage. The old approximately 99% weighted score is not relabelled as 99% of people found. The ordinary person-level greedy baseline detects 264 of 420 scenario people; local refinement and player candidates can improve that total. The player plan remains a candidate, so the ARES result cannot have a lower final detection count. Equal best plans can tie.

ARES is given the scenario population locations and terrain model; the visitor chooses by eye with locations hidden. The About dialog and mission identify this information advantage. This demonstrates placement from known model inputs, not real-world discovery of completely unknown survivors. These are not verified Wayanad survivor coordinates.

## Time

Actual planning time is measured separately: the visitor's elapsed placement time, capped at the 45-second round, and the in-browser placement-search computation time. Precomputed physical coverage is not included in ARES computation time.

The two-hour **simulated** search clock begins at deployment. Each team has five parallel crews, the same base, an assumed straight-line travel speed of 20 km/h, 10 minutes of setup, 200 m ascent at 2 m/s, and one 10-minute camera sweep.

For each balloon:

`ready minutes = distance from base / (20,000 metres / 60) + 10 + 200 / (2 × 60)`

For each detectable person:

`detection minutes = ready minutes + bearing fraction × 10`

The earliest qualifying balloon determines that person's detection time. Points outside physical coverage remain undetected. Both plans use exactly the same assumptions. The 12-second animation represents 120 simulated minutes and can be paused, replayed or scrubbed; it is not measured hardware/search performance.

## Validation

All 21 automated tests pass, including fixed truth under both plans, source-engine point-detection parity, deduplication, free-position evaluation, no-lower-detection invariant, explicit timing arithmetic, monotone progress, identical timing for identical plans, and equality between two-hour counts and physical detections.

Browser checks at 1920×1080 and 375×812 confirmed blind placement and ARES deployment, the shared point reveal, counts and first-detection times, measured planning time, and the timeline's Home/End controls. One desktop round returned 188 human detections and 268 ARES detections. Rewinding to zero returned both counts to zero without moving any people. A phone round returned 172 human detections and 268 ARES detections, with calculated first detections at 14m 53s and 14m 01s respectively. Also verified automatic 45-second expiry with an empty plan, and the 2h-result shortcut. The phone view exposes a scrollable assumptions/inspection area. All 19 real-browser acceptance checks passed. No console errors were recorded.
