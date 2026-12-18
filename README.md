# Silverilla Reloaded

You, 99 computer-controlled contestants and a silverback on a volcanic island. You have a rock, 100 HP and at most three minutes. **Escape by boat or bring down the silverback.** The last man standing can still lose.

The title screen orbits a live battle. Click the seed to revisit an island, shuffle for a different one or open `/?seed=89`. Starting a round resets the fight. The seed determines terrain, plant life, chest locations, loot rolls and the cast. The starting hour, eruptions and apple drops vary even on a retry.

## Run

Use a recent Node.js release compatible with Vite 7 and a WebGL 2 browser. Run these commands from the repository root.

```sh
npm ci
npm run dev
```

For a production build, run `npm run build`. Serve `dist/` from the root of a static site or open **`dist/Silverilla-Reloaded.html`** directly for offline play. The standalone file includes the engine, game, fonts, music and portraits. The browser may require an interaction before music starts. Settings, achievements and best times are saved in this browser when local storage is available.

## Controls

| Action | Desktop | Touch in landscape |
| --- | --- | --- |
| Move and sprint | WASD, hold Shift to sprint | Left stick, full tilt to sprint |
| Look | Mouse, or drag if pointer lock is unavailable | Drag the right side, including while attacking |
| Attack or chop | Hold left mouse | Hold sword |
| Throw returning spear | Right mouse or R | Throw |
| Jump | Space | Up arrow |
| Collect, open, launch | F | Take, Open or Sail |
| Craft | E | Hammer |
| Heal | Q | Fruit |
| Light or extinguish torch | T | Tap torch in belt |
| Equip weapon | 1 to 4 or mouse wheel | Tap weapon in belt |
| Pause | P or Escape | Pause or rotate to portrait |

On phones, rotate into landscape before starting. The stick, aim and action controls work simultaneously. Auto graphics adjusts the render scale. Dynamic shadows start off on touch devices and can be enabled independently in settings.

## Surviving the challenge

- Walk over sticks, rocks and food. Hold attack while facing a trunk. A stone axe fells a tree in two hits. A tree yields four wood and can drop an apple.
- Berries grow in meadows and jungle. Mushrooms favor swamp and sheltered forest. Each food heals 30 HP. Craft an off-hand torch with one wood to see farther at night.
- Common chests hold supplies. Rare and legendary chests also grant permanent enchantments for the current run until you have all four. Check Crafting to review active effects.
- Red on the map marks the silverback. White dots mark contestants, orange marks sharks, and chest markers match their rarity. Watch for warning circles. Jump over the outer edge of a shockwave and run out of its center.
- A boat costs 20 wood and 5 stone. Launch at a shallow stretch of ocean with a clear route out. Keep moving and change course after the silverback aims. Once you launch, the silverback prioritizes you.
- When 20 contestants remain or two minutes elapse, the host pulls out and the nuke countdown begins. Survive the final minute by finishing one of the two objectives before impact.

## Development

```sh
npm test
npm run build
npm run test:browser
```

The Node tests exercise procedural generation, collision and lava surfaces, tree animation, combat, crafting, launch conditions and timing. The browser test uses a local Chrome installation through Playwright. It opens the single-file build with networking disabled and checks desktop and emulated touch play.

- `src/engine.js` manages Three.js, lighting, the orbit camera and a separate first-person render pass.
- `src/world*.js` generates terrain, biomes, shader-driven water, lava and stars, instanced props and grass.
- `src/models*.js` builds and animates the silverback, hunters, sharks, boat, arms and tools from local geometry.
- `src/combatSim.js` is the headless simulation. `src/combat.js` draws the cast and attack warnings.
- `src/game.js` and `src/rules.js` manage the player, interactions, crafting, time and win conditions. `src/finale.js` handles the missile sequence.
- `src/main.js`, `src/input.js`, `src/hud.js`, the pixel artwork and styles handle menus, controls and HUD.

## Credits

A ground-up reimagining of [Kuberwastaken/Silverilla](https://github.com/Kuberwastaken/Silverilla). Only the two MrBeast pixel portraits and menu and ending music come from the original. The host dialogue is fictional. Game effects use Web Audio synthesis. Three.js renders the world and nipplejs powers the touch stick. Bundled font licenses are under `public/fonts/`.
