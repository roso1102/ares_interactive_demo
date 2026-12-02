# Larger iPad landscape layout

The previous landscape layout stacked the incident strip, tabs, map and scouting panel vertically. Safari's reduced available height made the map feel small, even when it filled the width. Landscape tablets now use a full-height map stage with a dedicated right-hand control panel.

- The app is a bounded grid using the visible viewport height, including visual viewport resize events from browser bars.
- The header is 70 pixels and the incident strip 52 pixels. The rest of the height is available to the map and sidebar.
- Mission instructions, the five guess slots, scouting controls and final actions occupy the sidebar in their respective phases. Map tabs and comparison counts also live there, freeing the map from large overlays.
- Map controls are 48 pixels; primary actions are at least 50–58 pixels high. Text and counts are larger than the previous compressed landscape controls.
- The default landscape camera frames a roughly 3.2 km vertical valley extent while preserving geographic scale and filling the canvas. The local-readiness overview still fits the full study area.
- A landscape touch viewport can use this layout up to 1600 CSS pixels wide, covering iPad desktop-width touch mode. Portrait layout is retained on rotation.
- The arrival selector wraps vertically without creating extra flex columns or horizontal scrolling. Stranded-group labels move above a group if there is no room beneath it.

Validation: 36 Node tests pass. Browser checks included intro, all mission stages, circle placement, scouting, counts-only pop-up, map results and rotation. At 1194 × 834, 1194 × 700, 1180 × 650 and 1024 × 600, the main controls stayed inside the viewport. Scouting map heights measured 712, 578, 528 and 478 pixels respectively. The sidebar content fit its height without scrolling at the checked scouting sizes, and no horizontal page overflow was observed. At 1024 × 600, the intro play button ended at y=474, inside the viewport.

These are desktop-browser viewport checks representing iPad landscape dimensions and browser-bar space; physical iPad/Safari rendering was not directly measured. Scoring, population, engine and timing rules are unchanged.
