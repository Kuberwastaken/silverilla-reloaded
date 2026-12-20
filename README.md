[![Silverilla Reloaded — 100 men vs 1 gorilla](docs/cover.jpg)](https://kuber.studio/silverilla-reloaded/)

<p align="center">
  <strong><a href="https://kuber.studio/silverilla-reloaded/">Play now</a></strong> ·
  <a href="https://kuber.studio/silverilla-reloaded/Silverilla-Reloaded.html">Offline edition</a> ·
  <a href="docs/playing.md">Field guide</a> ·
  <a href="docs/development.md">Developer notes</a> ·
  <a href="CREDITS.md">Credits</a>
</p>

# Silverilla Reloaded

**Built for YC Astra Games and OpenAI Astra Worlds.** You can play Silverilla Reloaded on **Astra Worlds** or [open it directly in your browser](https://kuber.studio/silverilla-reloaded/).

You have a rock. The other 99 men have opinions. The gorilla has a 43-metre vertical leap.

MrBest has stranded you on a volcanic island to settle the internet’s dumbest argument. **Defeat the gorilla or repair a wreck and escape by sea.** You have three minutes at most. When the camera crew leaves, they launch a nuke.

Silverilla Reloaded is a single-player, first-person survival game built with Three.js. Use a WebGL 2 browser on desktop or turn your phone sideways. No account or install needed. The first click or tap enables sound.

| On the island | Off the island |
| --- | --- |
| [![First-person view of the starting camp](docs/landing.jpg)](docs/playing.md#your-first-run) | [![Third-person boat chase past the gorilla](docs/chase.jpg)](docs/playing.md#repair-the-wreck) |
| Gather supplies, craft weapons and watch the eleven squads work out who’s going first. | Take one of three 260-metre escape routes. Dodge sharks, boulders and the occasional giant banana. |

## Pick your landing

Each link opens the game with that island selected. Hit **Play** to start.

[**Dunes** · 0](https://kuber.studio/silverilla-reloaded/?seed=0) · [**Jungle** · 1](https://kuber.studio/silverilla-reloaded/?seed=1) · [**Volcanic ridge** · 2](https://kuber.studio/silverilla-reloaded/?seed=2) · [**Meadow** · 4](https://kuber.studio/silverilla-reloaded/?seed=4) · [**Beach** · 7](https://kuber.studio/silverilla-reloaded/?seed=7) · [**Swamp** · 18](https://kuber.studio/silverilla-reloaded/?seed=18)

Try the [meadow on seed 89](https://kuber.studio/silverilla-reloaded/?seed=89) for a first run. Watch the two contestants near camp. One chops down a tree and makes an axe. The other opens a chest and builds a spear. Take their supplies first and see what happens.

The seed also picks your escape route. Try [Reef Run](https://kuber.studio/silverilla-reloaded/?seed=87), [Riptide Bend](https://kuber.studio/silverilla-reloaded/?seed=88) or [Banana Strait](https://kuber.studio/silverilla-reloaded/?seed=89). On Banana Strait, a giant banana skips across the water before it hits. Follow the yellow arrows to dodge.

## Make it out alive

- **On foot** · Move with WASD, hold Shift to sprint, and hold Space to climb. Left-click to swing. Press F to interact, E to craft and M to expand the map.
- **On mobile** · Move with the left stick and drag to aim. Hold the crossed swords to attack or gather. Tap the backpack to craft.
- **At the wreck** · Bring **36 planks, 3 iron and 3 food** from inland. Stay near the ship for eight seconds after the last delivery, then allow about 24 seconds to sail out.

The [field guide](docs/playing.md) covers the full controls, all ten recipes, the rage cycle and the escape route. There are 24 achievements. For *Rock beats gorilla*, land the final blow with your starting rock.

## Why I made this

I made [the original Silverilla](https://github.com/Kuberwastaken/Silverilla) to play out the 100 men vs 1 gorilla meme. I came back to it to test the limits of AI’s creativity in a browser game. Reloaded was built with **GPT 6.3 Astra on High with Sol subagents**.

The question I kept coming back to was what the other 99 men would do if you stood still. They form squads, raid chests, share supplies, patch up the wounded and sometimes run for cover. They can even get in the way of your best shot. The title screen gives you a front-row seat to a live simulation.

## Run locally

With Node.js 24 and npm installed, run the following from the repository root.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. For a single HTML file you can take offline, run `npm run build` and open `dist/Silverilla-Reloaded.html`. The [developer notes](docs/development.md) cover the engine, tests, artwork and GitHub Pages deployment.

---

Another dumb game by [Kuber Mehta](https://x.com/kuberwastaken) · [Original game](https://silverilla.kuber.studio/) · [Report a bug](https://github.com/Kuberwastaken/silverilla-reloaded/issues/new)

MrBest and the prizes are fictional. The [credits](CREDITS.md) list the music, sound recordings and portrait sources.
