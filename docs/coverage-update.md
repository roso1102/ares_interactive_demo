# Coverage and reveal update — 1 December 2026

Requested: ARES should win, cover more than 67%, and avoid the pile of overlapping balloon artwork.

- Both teams changed from 100 m to 200 m altitude. This is a disclosed planner assumption, not a claim about measured hardware. Nominal radius changed from 131.8 m to 274.6 m.
- The unchanged engine now computes 98.9731538293803% weighted coverage with five greedy placements. No display multiplier or artificial score was introduced.
- The game-side planner compares greedy and player-seeded placements, then uses up to eight improving one-site exchanges on each candidate. It scores every candidate with unchanged `covOfSet`. Consequently the returned score is never lower than the player's; a best human plan may tie. A strict win for identical placements cannot be guaranteed under identical rules.
- Timing includes the full placement search. Expensive physical coverage remains precomputed.
- Chooralmala contains most of the modelled priority-weighted demand. High-priority cells receive full credit from two balloons, so nearby launch sites can be correct. We did not move real launch anchors to make the map look more spread out.
- Balloon artwork now uses collision avoidance and connecting tethers. The reveal focuses on the occupied corridor and both teams' placements, instead of always fitting the entire 6 km study square.
- Covered people-grid cells receive a green overlay. Dark x-ray samples still show physical limits within the nominal footprint. Covered grid squares are modelled cells, not a precise continuous visibility boundary.

Checks: `npm test` passes 11 tests, including the new height, no-lower-score invariant across baseline and 30 deterministic player sets, truthful ties, sprite separation and comparison bounds. Actual browser acceptance page passed all ten reported checks: source score/order parity, correct height, coverage above 98%, no-lower-score invariant and real refined score. Inspected complete reveals at 1920×1080 and 375×812: ARES displays 99%, about 416 modelled people, separated sprites and green coverage cells. No browser console errors were recorded. Static output is approximately 1.529 MB.
