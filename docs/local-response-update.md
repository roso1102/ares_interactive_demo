# Local readiness and pre-arrival intelligence

The game now tells a local-response story: pre-positioned ARES caches can be activated by nearby responders while NDRF is travelling. It ends at the chosen assumed arrival time, with an intelligence briefing rather than a two-hour head-to-head deployment result.

## Experience

1. The historical landslide scar is introduced with people hidden.
2. Three illustrative ARES caches are shown: H1 panchayat, H2 police, H3 hospital. These are scenario locations, not claims of real facilities or installed ARES equipment.
3. The visitor selects an assumed NDRF arrival window (30, 60 or 120 minutes) and has 45 real seconds to mark up to five geometric guess circles.
4. On locking guesses, a 20-second incident replay begins at the alert. Local activation, dispatch, setup, ascent, scanning, detections and map-analysis events appear progressively. Only detected people appear during scouting. Visitor matches remain hidden.
5. At arrival, ARES hands over modelled detections, first detection time, the interval from first detection to arrival, three ranked search priorities and available candidate access points. Both maps then reveal the same full fixed 420-person synthetic scenario and the visitor's geometric match count. A toggle hides undiscovered people again. Scrubbing back before arrival hides the truth and comparison counts.

## Timing

All incident durations are exhibition assumptions, not measured hardware performance or historical NDRF response times. Real visitor guessing and ARES browser computation times remain separate.

- Activation: T+2 minutes.
- Five parallel crews, each dispatched from the nearest illustrative cache.
- Transport: straight-line distance / assumed 20 km/h. This is not a ground-travel route prediction.
- Setup: 10 minutes; ascent: 200 m / 2 m/s.
- Scan: one 10-minute camera sweep by bearing. Camera, terrain and radio qualification still use the unchanged source engine.
- Access analysis: three minutes after activation, plus one minute for each additional candidate. This is map review, not aerial confirmation of road passability.
- The arrival cutoff excludes subsequent detections. Scouting head start is arrival minus first detection, rounded down to whole minutes; it is not a claim of rescue time saved.

## Candidate entry / exit and priorities

At build time, archived OSM roads are sampled at up to 20 m intervals and joined at shared coordinates. Road nodes within a two-cell observed-scar buffer are excluded. Each illustrative hub is placed on an available road outside the scar. Shortest connected approaches from hubs to near-scar road points are computed; up to three spatially separated endpoints are retained. The runtime shows gold dashed paths and candidate diamonds, with red crosses at mapped road/scar intersections. No route is labelled safe or verified; bridges, surfaces and real passability require ground verification.

Priority areas count unique detected people assigned to their earliest detecting balloon, ranked by count. The top three are displayed. This is search prioritisation, not medical triage.

ARES is still supplied the scenario population positions and terrain. The game demonstrates planning and early information under known model inputs; it does not establish unknown-survivor discovery, installed deployments or field-validated performance. No people are moved or scores inflated to force a win.

## Verification

28 Node tests pass, including nearest-cache timing, activation delay, overlapping detection ownership, arrival cutoff, no future log events, empty scans, fixed truth, and connected candidate paths outside the observed scar. The static build remains below 2 MB.

Browser checks cover desktop and 375 × 812 phone layouts, all three orientation stages, selecting a 30-minute arrival, circle placement, local activation, scrubbing to T+18 minutes, arrival handover, candidate approach inspection, hiding undiscovered people and replay. Desktop observed 100 geometric guess matches versus 268 ARES detections by T+60, with first detection T+14:15. The phone trial observed 269 ARES detections by T+30 (free visitor coordinates also enter the candidate pool).

This supersedes the previous two-hour timeline and earlier immediate-full-truth reveal descriptions.
