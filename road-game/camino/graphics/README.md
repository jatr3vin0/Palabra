# Mobile rendering

The offline HTML bundles include render.js, built from world.js using Three.js 0.174.0 and esbuild 0.25.4. The regular game build does not download modules. To change the renderer, edit world.js, run sh graphics/compile.sh from camino, then run node build.mjs. See THREE-LICENSE.txt for the license.

The roof and river use a perspective camera, instanced solid meshes and a directional shadow map. Art for many Spanish objectives is composited using the camera projection. Existing side views use projected scenery with the original illustrated animations and interactions. Context creation happens lazily. The Canvas drawing functions remain available if WebGL 2 is disabled or lost.

The live app measures the instruction header and the touch dock before clipping the playfield canvas. A temporary focus loss clears active pointers. A hidden tab does not advance simulation time. The Pause button and Escape open the pause menu.

For phone checks use Playwright with Chromium available at /usr/bin/chromium. From camino run these commands after a build.

    node journeys/layout.cjs
    FLAT=1 node journeys/layout.cjs
    node journeys/lens.cjs 0 1 9 39
    node journeys/phone.cjs
    node journeys/beginner.mjs
    npm run test:journeys

The layout script reports one-based game number and available playfield heights in CSS pixels for the portrait challenge, portrait route and landscape route. The lens script takes zero-based level IDs and writes screenshots under /tmp.
