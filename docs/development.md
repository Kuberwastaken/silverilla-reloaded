# Developer notes

[Play the game](https://kuber.studio/silverilla-reloaded/) · [Field guide](playing.md) · [Project README](../README.md) · [Deployment history](https://github.com/Kuberwastaken/silverilla-reloaded/actions/workflows/pages.yml)

## Start a local island

Use Node.js 24, npm and a browser with WebGL 2. The game runs entirely in the browser. Three.js renders the world and nipplejs handles the touch stick.

```sh
git clone https://github.com/Kuberwastaken/silverilla-reloaded.git
cd silverilla-reloaded
npm ci
npm run dev
```

Open the URL printed by Vite. Append `?seed=89` to start at the meadow used in the browser tests. For a physical phone on the same trusted network, run `npm run dev -- --host` and open the network URL in landscape.

The seed determines the terrain, resource layout and initial cast. Daylight and eruptions can vary between runs. When reporting a bug, include the seed, browser, device, graphics preset, remaining time and the steps leading up to it. A screenshot helps with terrain and touch issues.

## Follow a frame through the game

| Start here                                                                                                     | What happens                                                                                                                                          |
| -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| [main.js](../src/main.js) and [input.js](../src/input.js)                                                      | The frame loop switches between the live menu, briefing, gameplay and results. Keyboard, pointer and touch controls feed the same action dispatcher.  |
| [game.js](../src/game.js) and [traversal.js](../src/traversal.js)                                              | A round owns the player, clock and win conditions. Movement uses small time steps for collision, climbing and fall damage.                            |
| [world.js](../src/world.js), [worldRelief.js](../src/worldRelief.js) and [worldProps.js](../src/worldProps.js) | A seed generates the land and its resources. If the layout cannot support required placements, generation tries another deterministic candidate.      |
| [combatSim.js](../src/combatSim.js) and [npcStrategy.js](../src/npcStrategy.js)                                | The simulation chooses targets, updates squads and resolves hits. [combatSquads.js](../src/combatSquads.js) schedules work and interruptions.         |
| [engine.js](../src/engine.js) and [combat.js](../src/combat.js)                                                | The renderer updates sunlight, shadows and animation. A separate camera draws the first-person hands. The menu camera watches a demonstration battle. |
| [voyage.js](../src/voyage.js), [sea.js](../src/sea.js) and [seaCamera.js](../src/seaCamera.js)                 | An eight-second build follows the last delivery. The seed picks one of three courses in [seaRoutes.js](../src/seaRoutes.js).                          |
| [hud.js](../src/hud.js), [mobile.css](../src/mobile.css) and [landscape.js](../src/landscape.js)               | The HUD tracks health, inventory and threats. Rotation pauses a run and the landscape layout reserves room for both thumbs.                           |

### Details worth preserving

- **Terrain has to agree with collision.** A crater changes what the player sees and where they can stand. [worldCraters.js](../src/worldCraters.js) updates the ground and surface marks together. Nearby props settle onto the new height.
- **One chest pays out once.** The player can reach a claimed chest before an NPC opens it. The worker checks the object again at the end of the action. [NPC work tests](../tests/npcWork.test.js) exercise interruptions and inventory costs.
- **Lava follows the ground.** [Blast and pool tests](../tests/volcanicImpact.test.js) cover breakage, overlapping heat, cooling and water. [Wreck tests](../tests/voyage.test.js) cover the separate supply and construction stages.
- **The chase needs a clear view.** The gorilla jumps to dry ground ahead of the boat, while the sail fades when a hazard is incoming. [Camera tests](../tests/sea-camera.test.js) check the rider, gate framing and reduced-motion behavior.

## Build and test

| Command                | Result                                                                                                     |
| ---------------------- | ---------------------------------------------------------------------------------------------------------- |
| `npm test`             | Runs the Node test suite, including world generation, movement, combat, harvesting, inventory and sailing. |
| `npm run build`        | Writes the root-hosted web build to `dist/` and a standalone `dist/Silverilla-Reloaded.html`.              |
| `npm run test:browser` | Opens the standalone build in Chrome through Playwright with networking disabled. Run the build first.     |
| `npm run build:pages`  | Builds both editions and prepares the publishable project site in `dist/pages/`.                           |

The browser test uses local Chrome by default. It checks that closing inventory restores mouse look even if the browser refuses to lock the pointer. It checks audio playback, a round on desktop, inventory keys, touch interactions, portrait blocking and seven landscape layouts. If Chrome is unavailable, install the Playwright Chromium browser with `npx playwright install chromium` and use `BROWSER_CHANNEL=chromium npm run test:browser`.

To share an offline copy, send just the standalone HTML file. To serve the root web build locally, use `npm run preview`. Browser settings, records and achievements are stored locally and may differ between the hosted and offline versions.

## Publish on GitHub Pages

[The workflow](../.github/workflows/pages.yml) runs on pushes to `main` that change files outside the README and docs. You can also start a deployment manually from Actions. Node tests must pass before the build is uploaded. The browser suite runs separately on a machine with Chrome.

Vite builds the published site with the base `/silverilla-reloaded/`. GitHub Pages inherits `kuber.studio` from the account site. The game has no separate CNAME. Keep asset references in JavaScript relative to `import.meta.env.BASE_URL`. If you move the site, update the base in [package.json](../package.json) and the public preview URLs in [index.html](../index.html).

After a release, open [seed 89](https://kuber.studio/silverilla-reloaded/?seed=89), start a round, check sound and open the inventory. Then try the [single-file edition](https://kuber.studio/silverilla-reloaded/Silverilla-Reloaded.html) with the network disconnected.

## Artwork and credits

The [README header](cover.jpg) stages the game’s models on the island. The [social card](../public/jungle-card.png) uses a separate pixel-art jungle scene with the same [gorilla rig](../src/models-gorilla.js). To render it again, open `/scripts/social.html` on the Vite development server, set the viewport to 1200 × 630 with device scale 1, wait for the lettering and bananas, and save the viewport as a PNG. The Open Graph and X tags use this image on the game page.

[lettering.js](../src/lettering.js) defines the title and banana artwork. Run `node scripts/paint.mjs` from the project root to bake those two assets. Sound and music sources are listed in [CREDITS.md](../CREDITS.md).
