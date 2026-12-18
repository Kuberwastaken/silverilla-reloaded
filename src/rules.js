export const weapons = {
  rock: { damage: 10, time: 0.48, range: 2.55, wood: 1 },
  axe: { damage: 23, time: 0.44, range: 3.1, wood: 3 },
  spear: { damage: 28, time: 0.58, range: 4.7, wood: 1 },
  sword: { damage: 39, time: 0.43, range: 3.25, wood: 1 },
}
export const recipes = {
  torch: [1, 0, 'Carry fire in your free hand'],
  axe: [2, 1, 'Chop trees three times faster'],
  spear: [3, 2, 'Throw it and it flies back'],
  sword: [4, 5, 'Highest melee damage'],
  boat: [20, 5, 'Launch in coastal water to escape'],
}
export const charms = {
  fury: ['Primal fury', '40% more weapon damage'],
  shell: ['Turtle shell', '30% less damage taken'],
  wind: ['Tailwind', '25% faster movement and sailing'],
  leech: ['Blood moon', 'Heal 4 HP per hit'],
}
export const awards = {
  timber: ['Timber!', 'Fell a tree with a rock.'],
  loot: ['Finders keepers', 'Open a legendary chest.'],
  night: ['Scared of the dark', 'Light your torch at night.'],
  bite: ['Snack break', 'Eat wild food to recover health.'],
  drum: ['On the beat', 'Jump over a shockwave.'],
  spear: ['Return to sender', 'Hit a silverback with a thrown spear.'],
  shark: ['Bigger boat', 'Defeat a shark.'],
  last: ['Final cut', 'Make the last 20 contestants.'],
  boom: ['Wrong kind of viral', 'Stay for the nuclear finale.'],
  escape: ['Nope', 'Escape the island by boat.'],
  ghost: ['Left the group chat', 'Escape in under 30 seconds.'],
  lucky: ['Calculated.', 'Escape with 15 HP or less.'],
  scavenger: ['Loot goblin', 'Collect all four enchantments in one run.'],
  eco: ['Save the rainforest', 'Escape without cutting down a tree.'],
  flint: ['Rock beats gorilla', 'Land the killing blow with your starting rock.'],
  clutch: ['Photo finish', 'Escape with five seconds or less.'],
  solo: ['Built different', 'Deal 1,000 damage to the silverback.'],
  king: ['One man was enough', 'Defeat the silverback.'],
}
export function craft(p, kind) {
  const cost = recipes[kind]
  if (!cost || p.owned.includes(kind) || p.wood < cost[0] || p.stone < cost[1]) return false
  p.wood -= cost[0]
  p.stone -= cost[1]
  p.owned.push(kind)
  if (kind === 'torch') p.lit = true
  if (weapons[kind]) p.weapon = kind
  return true
}
export const clock = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0')
export const dayTime = (phase) =>
  [Math.floor(phase * 24), Math.floor(phase * 1440) % 60].map((v) => String(v).padStart(2, '0')).join(':')
export function startPhase() {
  // Every run crosses at least one twilight, and most start near golden hour.
  const r = Math.random()
  return r < 0.42 ? 0.23 + Math.random() * 0.13 : r < 0.82 ? 0.59 + Math.random() * 0.13 : Math.random()
}
export function timeOfDay(start, seconds) {
  return (start + seconds / 144) % 1
}
export function makePlayer() {
  return {
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    pitch: 0,
    hp: 100,
    boat: false,
    weapon: 'rock',
    owned: ['rock'],
    wood: 0,
    stone: 0,
    berries: 0,
    lit: false,
    speed: 0,
    charms: [],
    damage: 0,
    trees: 0,
    chests: 0,
    grounded: true,
  }
}

// A good launch has open water ahead, even on seeds with an inland lagoon
// or a sandbar between the shallows and the ocean.
export function clearChannel(height, x, z) {
  const r = Math.hypot(x, z)
  if (r <= 66 || height(x, z) > 0.34) return false
  for (let d = r + 0.3; d <= 98; d += 0.3) {
    if (height((x * d) / r, (z * d) / r) > 0.32) return false
  }
  return true
}

export function warning(p, w, waves) {
  const distance = (o) => Math.hypot(o.x - p.x, o.z - p.z)
  for (const pulse of waves) {
    const d = distance(pulse)
    if (d > 4 && d <= pulse.radius && d > pulse.r && (d - pulse.r) / 21 <= 0.46 && !p.boat) return 'JUMP!'
  }
  if (!w) return ''
  if (w.type === 'charge') {
    const dx = w.x - w.fromX,
      dz = w.z - w.fromZ
    const u = ((p.x - w.fromX) * dx + (p.z - w.fromZ) * dz) / (dx * dx + dz * dz || 1)
    if (u >= 0 && u <= 1 && distance({ x: w.fromX + u * dx, z: w.fromZ + u * dz }) < w.radius + 0.6)
      return 'CHARGE • SIDESTEP!'
  }
  const d = distance(w)
  if (d > w.radius + 0.7) return ''
  if (w.type === 'slam' || w.type === 'drum' || w.type === 'jump') {
    if (d < 4.25 || p.boat) return 'MOVE AWAY!'
    const impact = w.type === 'drum' ? w.left - w.duration * (1 - 0.29 - w.beats * 0.22) : w.left
    if (impact >= 0 && impact + d / 21 <= 0.46) return 'JUMP!'
    return w.type === 'drum'
      ? 'DRUMS • GET READY'
      : w.type === 'jump'
        ? 'LEAP • GET READY'
        : 'SLAM • GET READY'
  }
  return { charge: 'CHARGE!', boulder: 'BOULDER!', swipe: 'SWIPE!' }[w.type] || ''
}
