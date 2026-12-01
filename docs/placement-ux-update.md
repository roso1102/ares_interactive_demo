# Placement and introduction update — 1 December 2026

The visitor now places balloons freely at their exact tapped or dragged map coordinates. Rubble, debris, water, steep ground and canopy no longer reject a placement. Launch-safety constraints are intentionally omitted from this exhibition exercise; terrain obstruction, camera detection and radio limitations still affect the resulting coverage.

The original engine remains unchanged. A compact lossless terrain pack loads in the browser. Each free placement is evaluated with the source engine's `coverCells` on that exact position. The ARES search can use the player's positions as candidates and still cannot return a lower score. X-rays for arbitrary positions are computed on demand with the same physical functions.

The new pre-round sequence is visitor-controlled:

1. Show the mapped landslide scar with a gentle pulse and animated directional marks along a trace derived from the main mapped hazard component. Direction starts near the source engine's inferred incident origin. These marks illustrate the event, not measured flow motion or velocity.
2. Show gently animated figures at the highest-demand belief-cell centres. Figures represent modelled groups, not observed individual survivors.
3. Only the explicit **Start 45-second round** button starts the timer and enables placement.

The event badge identifies a historical replay of 30 July 2024 and labels motion and people as illustrative/modelled. The real Sentinel-2 background and map orientation are preserved. Reduced-motion preferences disable waving, pulses and moving flow marks.

Tapping a placed blimp selects it rather than accidentally deleting it. Dragging moves it. A visible × on its equipment slot removes it. Ground hit targets are smaller so nearby placements do not unnecessarily select an existing anchor.

Verification: all 15 automated tests pass, including accepted placements at formerly rejected points, exact-coordinate parity against the full source terrain, free-placement x-rays, and the no-lower-score invariant. Desktop (1920×1080) and phone (375×812) browser rounds each accepted five taps across debris and surrounding terrain with no error messages. Also verified scoring, an arbitrary-position x-ray, selection/dragging, explicit tray removal, and the introduction waiting for the visitor with no running timer. All 13 actual-browser acceptance checks passed, including free-placement scoring and the no-lower-score invariant. Terrain is transported as gzip-compressed base64 text to avoid static-host Content-Encoding ambiguity.
