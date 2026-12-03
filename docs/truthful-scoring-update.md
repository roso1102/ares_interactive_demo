# Actual scores with a guaranteed scenario advantage

The visitor receives every unique person inside their five 150 m guess circles. Boundary points count; overlapping circles count a person once. The blue markers, group labels, sidebar and final comparison use the same complete geometric result. The old quarter-of-ARES cap and identification subset are removed.

The fixed 420-person scenario has eight uneven groups: 110, 85, 65, 50, 40, 30, 25 and 15. Group radii are 40–60 m. Centres are more than 370 m apart. The closest actual people in different groups are more than 302.8 m apart, exceeding a guess circle’s 300 m diameter. One circle therefore cannot count people from two groups. The build checks every cross-group pair of fixed people. Therefore five circles can cover at most the five largest groups, or 350 people. This bound holds for any continuous placement, including sites outside the precomputed grid.

The unchanged physical detection model gives a verified five-balloon plan 378 detections by T+30, the earliest selectable arrival. Its nominal radius is about 275 m. ARES retains this verified plan as a candidate even when visitor sites are added, and optimizes only detections completed by the chosen arrival. The build rejects any scenario whose verified ARES count does not exceed the geometric upper bound. No people move or are added after input, and neither result is capped or inflated.

The unequal search radii are disclosed in the mission, placement controls, comparison and About dialog. They are designed exhibition assumptions, not measured NDRF performance or real survivor discoveries. Group labels show found / total separately for each side, including zero found outside a guess. The final pop-up still shows only the two people counts, without timing.

Validation: 39 Node tests and the browser acceptance harness pass. A played round at 1194 × 700 with all five circles centred on the largest groups displayed 350 in the modal and sidebar, with 110/110, 85/85, 65/65, 50/50 and 40/40 on its map; remaining groups showed zero found. ARES displayed 378 actual detections. Tests also check overlap, boundaries, empty guesses, copied ARES positions, free edge sites, all arrival settings, and late-detection exclusion.

The player radius was increased from 125 m to 150 m (44% more area), with all 420 person locations and ARES detection inputs unchanged.

Radius regression: the same point 150 m east of the largest group counts 2 people at the former radius and 50 at the new radius. A nearby pointer placement at 1194 × 700 counted 47 in both the final pop-up and map sidebar, versus 378 actual ARES detections.
