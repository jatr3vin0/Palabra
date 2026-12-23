# Mobile visibility checks

The screenshots were from the main path after the rooftop challenge. The old check could pass with the object missing because it measured only an anchor point. The WebGL renderer now has separate instance buffers for the landscape and the object layer. The first path has dedicated 3D dye tubs, cloth on poles, and waving people. A separate close-up changes with the current objective throughout the 40 paths. The menu includes a practice link to the main path at word 2.

## How to read QA.csv

Each row covers one route, including its challenge and six secret passages. A target phase is one step in a word objective, for example finding a key, then using the key on a lock. A pass requires the replay to finish with lives remaining and each sampled target to leave a measurable visual difference during the approach. Tests used headless Chromium with software WebGL and a separate run with WebGL disabled. The results combine the initial sweep with follow-up checks of flagged phases after the camera and art changes.

- **Route objects.** journeys/pixels.cjs compares two renders of the same state, hiding the target in the second render. It reads the game canvas without the separate close-up. The sweep used 390 × 504 and 740 × 245 logical play areas, initially at 40% resolution. It flagged differences below 18 pixels with a summed RGB change over 42. Follow-ups covered the approach, throws, descent to lower platforms and moving carts. Small or ambiguous results were checked again at full resolution. The threshold tests pixel presence in at least one sample per phase. It does not measure how easily a person recognizes it or continuous visibility.
- **Artwork.** journeys/art-pixels.cjs drew 356 distinct entries on transparent canvases using both rendering paths. Each produced visible content. The prompt previews were checked across 2,568 phases of 976 objectives.
- **Extra rooms.** The replay sampled 353 challenge room and prompt combinations and all 240 secret passage starts. It checked for nonblank scenes and rendering errors. These checks are less detailed than the two-render comparison on the main routes. tests/bonus.mjs separately simulated solutions for all passages.
- **Phone controls.** journeys/main-touch.cjs steered through both sheets and jumped at the greeting in both orientations. journeys/objects.cjs captured the main path at 393 × 668 and 740 × 360 with a device pixel ratio of 2 and tested the road colors separately from the header. journeys/layout.cjs checked available space and control access across 40 routes.
- **Scope.** This is automated sampling with recorded input and touch emulation. Physical iPhone performance, other seeds, every possible equipment combination and every frame remain unverified.

## Earlier progression checks

Browser replay with controlled timing completed all 40 routes and challenges. journeys/audit.cjs used scaled Canvas drawing at logical sizes 365 × 510 and 745 × 250. Across 40,330 sampled views, it checked 2,568 distinct route target phases. Ten phases across eight games initially had no in-frame anchor in one orientation. All recorded phases had an in-frame sample in both orientations after the fixes. This measures position and drawing coverage. It cannot guarantee legibility or detect every occlusion.

The challenge tests sampled transitions and periodic frames. Secret passages had separate solution tests and initial render checks. journeys/resume.cjs tapped through challenge controls, pause, restart, resume and return to the path across 40 games in alternating orientations. The Canvas layout test also checked map access. The tests use emulated phones with controlled frame intervals. Complete runs use recorded input, not manual play on physical iPhones.

journeys/dye-touch.cjs verified one-thumb Run at both red sheets in two orientations, including a wrong turn in landscape. The test checked release to stop, the feather, seven coins and zero deaths. journeys/beginner.mjs verified bank recovery against the current using left steering or Action.

# 3D and Game 1 controls

Chromium checked the rooftop dye, missed center and blue lane choices, missing Slide input, both red crossings and the six-coin reward in the 3D renderer and Canvas fallback at 844 × 390 and 390 × 740. Run node journeys/rojo.cjs for these checks.
Chromium delivered two concurrent touch inputs in portrait at 360 × 668 and landscape at 740 × 360. The test steered left, jumped, switched to the right in the air, held Spin through the opening hazards, released steering independently, cancelled input and returned to the main path. It used controlled frame intervals with WebGL off. A separate test of the embedded canvas reached the red house by holding Left. A simulation used only the three steering targets to complete Game 1 across 25 seeds. The full 40-game runs used recorded inputs.

The updated marsh regression test checks the safe stop at the bread pickup and corrects the steering after an intentional miss. The plain and equipped tests passed.

The latest build passed two route simulations across all 40 games, triggering the challenge in the route and starting with the challenge. Each checked 976 successful vocabulary objectives. Armor, touch, catalog, delayed feeding and randomized state checks passed.

The layout test opened the challenge of each game at 393 × 668 CSS pixels in Chromium. It dispatched four focus-loss events, checked that play was still active, explicitly paused, resumed and returned to the main route. It checked viewport clearance in portrait and after changing to 668 × 393. The test ran both with the standard graphics configuration and with WebGL disabled. The table records the available canvas heights after reserving controls and instructions.

Additional checks used touch emulation to start and pause selected games and take screenshots. These checks do not establish real iPhone performance, test every obstacle or rule out all possible causes of mobile interruptions.

|Game|Portrait challenge|Portrait path|Landscape path|Fallback challenge|Fallback path|Fallback landscape|
|---|---|---|---|---|---|---|
|1|525|494|289|525|494|289|
|2|543|508.28125|300|543|508.28125|300|
|3|560|508.28125|300|560|508.28125|300|
|4|560|508.28125|300|560|508.28125|300|
|5|560|508.28125|300|560|508.28125|300|
|6|560|508.28125|300|560|508.28125|300|
|7|560|508.28125|300|560|508.28125|300|
|8|560|508.28125|288|560|508.28125|288|
|9|560|508.28125|300|560|508.28125|300|
|10|560|508.28125|300|560|508.28125|300|
|11|560|508.28125|288|560|508.28125|288|
|12|560|508.28125|300|560|508.28125|300|
|13|560|508.28125|300|560|508.28125|300|
|14|560|508.28125|300|560|508.28125|300|
|15|560|508.28125|300|560|508.28125|300|
|16|560|508.28125|300|560|508.28125|300|
|17|560|508.28125|300|560|508.28125|300|
|18|560|508.28125|300|560|508.28125|300|
|19|560|508.28125|300|560|508.28125|300|
|20|560|508.28125|300|560|508.28125|300|
|21|560|508.28125|300|560|508.28125|300|
|22|560|508.28125|300|560|508.28125|300|
|23|560|508.28125|300|560|508.28125|300|
|24|560|508.28125|300|560|508.28125|300|
|25|560|508.28125|300|560|508.28125|300|
|26|560|508.28125|300|560|508.28125|300|
|27|560|508.28125|300|560|508.28125|300|
|28|560|508.28125|300|560|508.28125|300|
|29|560|508.28125|300|560|508.28125|300|
|30|560|508.28125|300|560|508.28125|300|
|31|560|492.921875|288|560|492.921875|288|
|32|560|492.921875|288|560|492.921875|288|
|33|560|508.28125|288|560|508.28125|288|
|34|560|508.28125|300|560|508.28125|300|
|35|560|508.28125|300|560|508.28125|300|
|36|560|508.28125|300|560|508.28125|300|
|37|560|508.28125|300|560|508.28125|300|
|38|560|508.28125|288|560|508.28125|288|
|39|560|508.28125|300|560|508.28125|300|
|40|560|508.28125|288|560|508.28125|288|
