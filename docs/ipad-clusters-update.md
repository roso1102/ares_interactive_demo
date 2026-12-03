> Historical update: scoring rules below are superseded by [truthful scoring](truthful-scoring-update.md).

# Counts-only results, wider terrain and iPad layout

The final pop-up shows only people counts for You / NDRF and ARES. Timing, real seconds and seconds-to-hours conversion have been removed from the final comparison and its result model. The 45-second placement round and illustrative pre-arrival scouting clock remain part of gameplay.

## Consistent scripted scoring

The manual identification budget is min(actual geometric guess matches, floor(ARES detections / 4)). The game uses one identified-person subset for the blue markers, map heading, progress row and final pop-up. People inside a guessed circle are not automatically marked identified. The subset is spread deterministically across the guessed groups. This fixes the previous mismatch between raw geometric matches on the map and the capped final visitor score.

The scripted advantage remains disclosed in the mission, final modal and About dialog. ARES detections still come from the unchanged camera/terrain/radio engine. No person moves after placement and no ARES counts are inflated. Even copying the ARES placement cannot make the visitor score tie or approach ARES in this exhibition mode.

## Stranded population

The new build-time scenario generator creates 420 fictional stranded people in eight unequal, compact groups: 150, 100, 65, 45, 30, 18, 8 and 4. Groups use distinct terrain patches near different parts of the observed scar; seeded bounded Gaussian offsets stay on land. There is no uniform background population. Group labels and denser figures communicate the difference between crowded stranded pockets and a few isolated people.

The scenario is fixed with seed 7 before either player acts. It is not a reconstruction of real Wayanad survivor locations. The original upstream engine files are unchanged; this is a game-owned scenario generator.

## Terrain and tablet interaction

The canvas uses a uniform geographic scale and fills its viewport width and height by default. It is not stretched horizontally. Dragging explores cropped terrain; the overview control fits the entire study area. Touch support includes two-finger pinch zoom with a stable geographic anchor, and prevents a pinch from accidentally placing a circle.

Below 1280 pixels, the comparison uses full-width map tabs. The 744–1279 pixel tablet layout adds larger touch targets, a compact scouting panel, iPad portrait/landscape layouts, safe-area padding and a counts-only modal. The canvas pixel ratio is capped at 2.

## Validation

34 Node tests pass, including all possible raw visitor counts (0–420), copied ARES plans, marker/result agreement, fixed clustered truth, source model parity and pinch-camera coordinates. Static output remains below 2 MB.

Browser checks used 834 × 1194 and 1194 × 834, plus 820 × 1180 and 1180 × 820 tablet-sized viewports. Checked placement, dragging a guess, scouting controls, orientation changes, full-width maps, count-only result and map/result agreement. One trial showed 99 identified versus 396 detected on both the map and the modal. No horizontal overflow was observed at 820 pixels. These are browser viewport checks; physical iPad/Safari gesture performance has not been measured.

This supersedes earlier uniform-background, raw-match map scoring and final time-conversion descriptions.
