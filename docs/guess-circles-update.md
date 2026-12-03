> Historical update: scoring rules below are superseded by [truthful scoring](truthful-scoring-update.md).

# Guesses versus ARES coverage

The visitor marks five unrestricted circles, each with the same fixed nominal radius (about 275 m). They are guesses about where people might be. The visitor map and tray show numbered dashed circles, with no aerostat sprites, winches or tethers.

After ARES finishes placing its balloons, both maps reveal the same 420 fixed seeded synthetic people. The visitor result is the geometric union of people inside their guess circles, with overlap counted once. Blue people indicate matches. This count is static throughout playback and has no deployment or detection time.

ARES alone uses the camera/terrain/radio detection model and the illustrative deployment timeline. Green people indicate detections achieved by the current simulated minute. Measured visitor guessing time and ARES computation time are separate from that simulation.

These are different measures, labelled explicitly. ARES is given the fixed scenario population locations and terrain inputs. Counts are not altered to force ARES to win. The planner's fallback ensures at least the physical detection performance of a supplied candidate plan, not a guarantee against geometric guess counts.

This supersedes descriptions of visitor hardware or a shared two-team deployment simulation in earlier update notes. The source engine and seeded people generator are unchanged.
