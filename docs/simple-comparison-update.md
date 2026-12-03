> Historical update: scoring rules below are superseded by [truthful scoring](truthful-scoring-update.md).

# Simple scripted exhibition ending

Historical version: final timing and raw-match map markers were superseded by [the iPad and stranded-cluster update](ipad-clusters-update.md).

The final result automatically opens a two-column modal: You / NDRF versus ARES. Each column shows its people count and time relative to the assumed NDRF arrival. The earlier detailed dashboard is hidden after arrival. View map closes the modal; Show comparison reopens it; Play again resets the round.

The guaranteed ARES advantage is an explicit exhibition rule, not an empirical benchmark. The modal says “Scripted exhibition comparison” and “Illustrative result with a fixed ARES advantage.”

- ARES count: unchanged modelled person detections achieved by the assumed arrival cutoff.
- Visitor count: minimum of actual geometric guess matches and floor(ARES count / 4). Thus ARES always exceeds the visitor's displayed score by at least four times for positive visitor counts. This is an illustrative manual-search score, not the raw geometric match count. The source engine and fixed population are untouched.
- Visitor time: actual guessing seconds × 10 simulated manual-search minutes per second, displayed as approximate hours after NDRF arrival. Example: 18 seconds becomes 3.0 hours after arrival. This is a game scale, not a measured NDRF search rate.
- ARES time: assumed arrival minus the latest detection in the displayed ARES total. This ensures the stated count was already achieved by the time shown. Rounded to the nearest minute, with explicit handling of less than one minute or exactly at arrival.

The rules are disclosed in the mission instructions, modal and About dialog. The underlying maps still show actual geometric matches and modelled ARES detections. No people move and ARES detections are not inflated.

Validation: 31 Node tests pass, including every guess count from 0 through 420, time conversion, arrival cutoff and the last-detection completion time. Browser trial on desktop and 375 × 812 phone displayed 67 visitor people versus 268 ARES detections, 6.2 seconds converted to approximately 1.0 hours after arrival, and ARES completion approximately 32 minutes before arrival. Modal opening, map dismissal, reopening and replay were checked.

This final presentation supersedes the detailed arrival dashboard described in previous update notes.
