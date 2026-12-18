# Silverilla Reloaded

You, 99 computer-controlled contestants and a gorilla on a volcanic island. You have a rock, 100 HP and at most three minutes. **Escape by boat or bring down the gorilla.** The last man standing can still lose.

The title screen orbits a live battle. Click the seed to revisit an island, shuffle for a different one or open `/?seed=89`. Play opens MrBest’s challenge briefing. The clock starts automatically after the briefing, or you can skip ahead. You start with 100 HP on the far side of the island. Starting a round resets the fight. The seed determines terrain, plant life, chest locations, loot rolls and the cast. The starting hour, eruptions and apple drops vary even on a retry.

## Run

Use a recent Node.js release compatible with Vite 7 and a WebGL 2 browser. Run these commands from the repository root.

```sh
npm ci
npm run dev
```

For a production build, run `npm run build`. Serve `dist/` from the root of a static site or open **`dist/Silverilla-Reloaded.html`** directly for offline play. The standalone file includes the engine, game, fonts, music and portraits. The sound indicator starts muted. The first click or tap unlocks audio, unless you explicitly muted it earlier. Settings, achievements and best times are saved in this browser when local storage is available.

## Controls

| Action | Desktop | Touch in landscape |
| --- | --- | --- |
| Move and sprint | WASD, hold Shift to sprint | Left stick, full tilt to sprint |
| Look | Mouse, or drag if pointer lock is unavailable | Drag the right side, including while attacking |
| Attack, shoot, mine or chop | Hold left mouse | Hold sword |
| Throw returning spear | Right mouse or R | Throw |
| Jump | Space | Up arrow |
| Dash | C or double-tap a movement key | Chevrons |
| Climb | Look up and move into the slope | Aim upward and push forward |
| Collect, open, launch | F | Take, Open or Sail |
| Inventory and crafting | E or I | Hammer |
| Heal | Q | Fruit |
| Light or extinguish torch | T | Tap torch in belt |
| Select slot or cycle tools | 1 to 9 or mouse wheel | Tap the hotbar |
| Swap hands or toggle torch | X | Tap the off-hand shortcut |
| Expand or shrink map | M | Tap the map |
| Pause | P or Escape | Pause or rotate to portrait |

On phones, rotate into landscape before starting. The stick, aim and action controls work simultaneously. Auto graphics adjusts the render scale. Dynamic shadows start off on touch devices and can be enabled independently in settings.

## Surviving the challenge

- The lightning bar tracks stamina. Sprinting and climbing drain it, jumps spend 8 and dashes spend 18. Walk or stop to recover. A drop of more than five metres can hurt you. Water cushions the landing.
- Walk over sticks, rocks and food. Hold attack while facing a trunk. A stone axe fells a tree in two hits. A tree yields four wood and can drop an apple.
- Berries grow in meadows and jungle. Mushrooms favor swamp and sheltered forest. Each food heals 30 HP. Craft an off-hand torch with one wood to see farther at night.
- Press F to open a chest, or hold attack to smash it. The split on the lid or trunk grows with each hit. Fists take eight hits on a chest. The axe is faster.
- Drag stacks between the 27 backpack spaces and the bottom row of nine quick slots. Tap a weapon to equip it. Select an ingredient and tap the 2×2 grid, or choose a recipe from the list beside the grid and take the result. Crafting only consumes the materials once you take the result.
- Tap the portrait for a close-up. The upper slot beside your portrait holds an iron chestplate. It costs five iron and absorbs 25% of incoming damage. The lower slot holds your off-hand item. Drag a spare tool or torch there, or tap the empty slot and then an item. Use X or tap the off-hand shortcut to swap weapons or toggle the torch.
- Craft a pickaxe and strike copper-colored ore three times for iron and stone. Try all three sword tiers, a returning spear or a bow with unlimited arrows.
- Common chests hold supplies. Rare and legendary chests can grant charms for the current run. The five mythic chests on remote ledges are the only source of the enchanted Emberblade, Thunder Axe and Spirit Bow. Look for the pink beacons.
- The other 99 men form eleven squads. Watch for their calls as they forage, arm themselves, flank and retreat. A nearby medic may patch you up. The gorilla’s rage meter fills with time and damage. During a frenzy, expect 43-metre leaps and wide shockwaves.
- The gorilla starts out of sight across the island. If you haven’t spotted it yet, it leaps into view during the first minute. It keeps fighting the others unless you deliberately close in, attack it or launch a boat. Rage lasts 12 seconds, with a peak size of 4× and a faster charge.
- A gorilla face on the map marks its location. The arrow beside the boss health bar points toward it relative to where you’re facing. White dots mark contestants, orange marks sharks, and chest markers match their rarity. Watch for warning circles. Jump over the outer edge of a shockwave and run out of its center.
- A boat costs 20 wood and 5 stone. Launch at a shallow stretch of ocean with a clear route out. Keep moving and change course after the gorilla aims. Dash sideways to avoid the landing, then sail past 181 metres from the center. Once you launch, the gorilla prioritizes you.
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
- `src/models*.js` builds and animates the gorilla, hunters, sharks, boat, arms and tools from local geometry.
- `src/combatSim.js` is the headless simulation. `src/combat.js` draws the cast and attack warnings.
- `src/game.js` and `src/rules.js` manage the player, interactions, crafting, time and win conditions. `src/traversal.js` handles momentum, climbing, dashing and sailing. `src/finale.js` handles the missile sequence.
- `src/main.js`, `src/input.js`, `src/hud.js`, the pixel artwork and styles handle menus, controls and HUD.

## Credits

A ground-up reimagining of [Kuberwastaken/Silverilla](https://github.com/Kuberwastaken/Silverilla). The three MrBest pixel portraits and the menu and ending music come from the original. The host dialogue is fictional. The game mixes [39 credited sound recordings](CREDITS.md) with original Web Audio cues. Three.js renders the world and nipplejs powers the touch stick. Bundled font licenses are under `public/fonts/`.
