# Silverilla Reloaded

You, 99 computer-controlled contestants and a gorilla on a volcanic island. You have a rock, 100 HP and at most three minutes. **Escape by boat or bring down the gorilla.** The last man standing can still lose.

The title screen orbits a live battle. Click the seed for a chart of the current island, enter a number, or pick a sample landing. Try `/?seed=0` for dunes, `1` for jungle, `2` for volcanic rock, `4` for meadow, `7` for a beach or `18` for swamp. Coastlines, plateaus, river networks, lakes, optional waterfalls, volcanoes, camps and shipwreck positions all come from the seed.

Play opens MrBest’s challenge briefing. The clock starts automatically after the briefing, or you can skip ahead. You start with 100 HP on the far side of the island. Starting a round resets the fight. The seed determines terrain, plant life, chest locations, loot rolls and the cast. The starting hour, eruptions and apple drops vary even on a retry.

## Run

Use a recent Node.js release compatible with Vite 7 and a WebGL 2 browser. Run these commands from the repository root.

```sh
npm ci
npm run dev
```

For a production build, run `npm run build`. Serve `dist/` from the root of a static site or open **`dist/Silverilla-Reloaded.html`** directly for offline play. The standalone file includes the engine, game, fonts, music and portraits. The sound indicator starts muted. The first click or tap unlocks audio, unless you explicitly muted it earlier. Settings, achievements and best times are saved in this browser when local storage is available.

## Controls

| Action                          | Desktop                                       | Touch in landscape                             |
| ------------------------------- | --------------------------------------------- | ---------------------------------------------- |
| Move and sprint                 | WASD, hold Shift to sprint                    | Left stick, full tilt to sprint                |
| Look                            | Mouse, or drag if pointer lock is unavailable | Drag the right side, including while attacking |
| Attack, shoot, mine or chop     | Hold left mouse                               | Hold crossed swords                            |
| Throw returning spear           | Right mouse or R                              | Throw                                          |
| Jump                            | Space                                         | Up arrow                                       |
| Dash                            | C or double-tap a movement key                | Chevrons                                       |
| Climb                           | Move uphill and hold Space                    | Push uphill and hold jump                      |
| Collect, open, repair or launch | F                                             | Take, Open, Fix or Sail                        |
| Steer the ship                  | A/D or left/right arrows                      | Left stick                                     |
| Change speed / boost            | W/S and Space                                 | Left stick and chevrons                        |
| Inventory and crafting          | E or I                                        | Backpack                                       |
| Heal                            | Q                                             | Fruit                                          |
| Light or extinguish torch       | T                                             | Tap torch in belt                              |
| Select slot or cycle tools      | 1 to 9 or mouse wheel                         | Tap the hotbar                                 |
| Swap hands or toggle torch      | X                                             | Tap the off-hand shortcut                      |
| Expand or shrink map            | M                                             | Tap the map                                    |
| Pause                           | P or Escape                                   | Pause or rotate to portrait                    |

The game only runs in a landscape window. On supported phones, tap **Switch to landscape** to enter fullscreen and request rotation. Otherwise, turn the device sideways. Rotating upright during a run pauses the clock until you turn back and tap Resume. The stick, aim and action controls work simultaneously. Auto graphics adjusts the render scale. Dynamic shadows start off on touch devices and can be enabled independently in settings.

## Surviving the challenge

- The lightning bar tracks stamina. Sprinting and climbing drain it, jumps spend 8 and dashes spend 18. Walk or stop to recover. Drops up to seven metres are safe. Short falls beyond that cost a few HP, while tall cliffs can kill you. Sheer rock faces block climbing even when you jump or dash. Water cushions the landing.
- Walk over sticks, rocks and food. Hold attack while facing a trunk. A stone axe fells a tree in two hits. A tree yields four wood and can drop an apple. Only 15 loose sticks are scattered across the whole island. The starting stick, stone and common chest provide enough for an axe or pickaxe.
- Berries grow in meadows and jungle. Mushrooms favor swamp and sheltered forest. Each food heals 30 HP. Craft an off-hand torch with one wood to see farther at night.
- Press F to open a chest, or hold attack to smash it. The split on the lid or trunk grows with each hit. Fists take eight hits on a chest. The axe is faster.
- Drag stacks between the 27 backpack spaces and the bottom row of nine quick slots. Press 1–9 to hold any stack or select an empty hand. Hover over a backpack item and press a number to put it in that slot. Tap a weapon to equip it. Select an ingredient and tap the 2×2 grid, or choose a recipe from the list beside the grid and take the result. Crafting only consumes the materials once you take the result.
- Tap the portrait for a close-up. The upper slot beside your portrait holds an iron chestplate. It costs five iron and absorbs 25% of incoming damage. The lower slot holds your off-hand item. Drag a spare tool or torch there, or tap the empty slot and then an item. Use X or tap the off-hand shortcut to swap weapons or toggle the torch.
- Craft a pickaxe and strike copper-colored ore three times for iron and stone. Try all three sword tiers, a returning spear or a bow with unlimited arrows.
- Common chests hold supplies. Rare and legendary chests can grant charms for the current run. The five mythic chests on remote ledges are the only source of the enchanted Emberblade, Thunder Axe and Spirit Bow. Look for the pink beacons.
- Watch the two workers near camp. One fells a tree and assembles an axe, while another opens a chest and makes a spear. You can reach the supplies first or interrupt either job. The other 99 men form eleven squads, with fifteen specialties including treasure hunters, gatherers, skirmishers, bodyguards, medics and survivalists. They form camps, share supplies, hide, rally, respond to casualties and mount coordinated attacks. Look at a nearby contestant to see their role and current goal. Your swings, arrows and spears can hurt or eliminate other contestants. Their bodies flash red on impact. The gorilla’s rage meter fills with time and damage. During a frenzy, expect 43-metre leaps and wide shockwaves.
- The gorilla starts out of sight across the island. If you haven’t spotted it yet, it leaps into view during the first minute. It keeps fighting the others unless you deliberately close in, attack it or launch a boat. Rage lasts 12 seconds, with a peak size of 4× and a faster charge.
- A gorilla face on the map marks its location. The arrow beside the boss health bar points toward it relative to where you’re facing. White dots mark contestants, orange marks sharks, and chest markers match their rarity. Watch for warning circles. Jump over the outer edge of a shockwave and run out of its center. Heavy blows leave craters and throw debris. Turn off camera motion in Settings to disable shake.
- New recipes and nighttime advice slide into the top right. A recipe appears once per run when you have the materials. The full recipe list stays visible in the inventory.
- Follow the gold ship and its direction arrow to the wreck. Install **36 planks, 3 iron and 3 food** with F or Fix. Two wood craft four planks. Make the planks in your inventory before fitting them. Partial deliveries stay installed, and the hull and rigging change as you repair them.
- Launch with F or Sail. Your ship follows the coast automatically for a 260-metre chase. Steer away from the attack circles. Sharks lunge at the hull, and the enraged gorilla throws boulders from dry land. Each pair of green flags you pass between restores up to 18 hull points and immediately recharges boost. Cross the checkered finish before the nuke hits.
- When 20 contestants remain or two minutes elapse, the host pulls out and the nuke countdown begins. MrBest announces the deadline, which remains visible next to the clock. Leave time for about 24 seconds of sailing.
- After an elimination, the camera pulls away from your avatar and finds the live gorilla battle. Press Space or tap Skip to get to the results right away.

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
- `src/game.js` and `src/rules.js` manage the player, interactions, crafting, time and win conditions. `src/traversal.js` handles movement. `src/voyage.js` and `src/sea.js` run ship repairs and the chase. `src/cutaway.js` controls the death camera and `src/finale.js` handles the missile sequence.
- `src/main.js`, `src/input.js`, `src/hud.js`, the pixel artwork and styles handle menus, controls and HUD.

## Credits

A ground-up reimagining of [Kuberwastaken/Silverilla](https://github.com/Kuberwastaken/Silverilla). The three MrBest pixel portraits and the menu, island and ending music come from the original. The third-person boat chase uses an edit of Kevin MacLeod’s “Volatile Reaction” (CC BY 4.0). The host dialogue is fictional. The game mixes [39 credited sound recordings](CREDITS.md) with original Web Audio cues. Three.js renders the world and nipplejs powers the touch stick. Bundled font licenses are under `public/fonts/`.
