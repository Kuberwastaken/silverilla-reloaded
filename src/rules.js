export const escapeRadius = 181
const arm = (damage, time, range, wood = 1, bow = false) => ({ damage, time, range, wood, bow })
export const weapons = {
  hand: arm(5, 0.33, 2.4, 0.65),
  rock: arm(10, 0.48, 2.55),
  axe: arm(27, 0.43, 3.1, 3),
  spear: arm(29, 0.54, 4.7),
  pickaxe: arm(23, 0.48, 3),
  bow: arm(34, 0.76, 120, 0, true),
  woodSword: arm(19, 0.38, 3.1),
  stoneSword: arm(32, 0.4, 3.28),
  ironSword: arm(45, 0.39, 3.55),
  enchantedSword: arm(62, 0.32, 4.65),
  enchantedBow: arm(65, 0.59, 150, 0, true),
  enchantedAxe: arm(79, 0.53, 4.1, 6),
}
export const relics = ['enchantedSword', 'enchantedBow', 'enchantedAxe']
export const labels = {
  hand: 'Fists',
  chestplate: 'Iron chestplate',
  offhand: 'Off hand',
  rock: 'Rock',
  wood: 'Wood',
  stone: 'Stone',
  iron: 'Iron',
  berries: 'Food',
  torch: 'Torch',
  planks: 'Planks',
  axe: 'Axe',
  pickaxe: 'Pickaxe',
  bow: 'Bow',
  spear: 'Spear',
  woodSword: 'Wooden sword',
  stoneSword: 'Stone sword',
  ironSword: 'Iron sword',
  enchantedSword: 'Emberblade',
  enchantedAxe: 'Thunder axe',
  enchantedBow: 'Spirit bow',
}
export const recipes = {
  torch: [1, 0, 'Light the night with your free hand'],
  axe: [2, 1, 'Fell a tree in two swings'],
  pickaxe: [2, 2, 'Mine iron from orange-veined rocks'],
  woodSword: [3, 0, 'Fast, light cuts • 19 damage'],
  spear: [3, 2, 'Throw and recall • 50 damage'],
  bow: [5, 1, 'Unlimited arrows • 34 damage'],
  stoneSword: [2, 3, 'Close combat • 32 damage'],
  ironSword: [2, 0, 'Heavy strikes • 45 damage', 3],
  chestplate: [0, 0, 'Wear to take 25% less damage', 5],
  planks: [2, 0, 'Cut four planks to repair the wreck'],
}
export function canMake(p, k) {
  const c = recipes[k]
  return (
    !!c &&
    Array.isArray(c) &&
    !p.owned.includes(k) &&
    p.wood >= c[0] &&
    p.stone >= c[1] &&
    p.iron >= (c[3] || 0)
  )
}
export const supplies = ['wood', 'stone', 'iron', 'berries', 'planks']
// The first nine cells are the quick bar. Stacks reference quantities on the
// player, so spending ingredients can never leave stale copies of an item.
export function syncPack(p) {
  const available = new Set([...p.owned, ...supplies.filter((k) => p[k] > 0)])
  if (p.offhand) available.delete(p.offhand)
  if (p.armor) available.delete('chestplate')
  for (let i = 0; i < 36; i++) {
    if (!available.delete(p.slots[i])) p.slots[i] = null
  }
  for (const k of available) {
    const i = p.slots.indexOf(null)
    if (i >= 0) p.slots[i] = k
  }
  if (p.selection && p.slots[p.selection.index] !== p.selection.key) p.selection = null
  return p.slots
}
export function hotbar(p) {
  return syncPack(p).slice(0, 9)
}
export function moveStack(p, from, to) {
  if (![from, to].every((i) => Number.isInteger(i) && i >= 0 && i < 36)) return false
  const slots = syncPack(p)
  if (!slots[from]) return false
  ;[slots[from], slots[to]] = [slots[to], slots[from]]
  if (p.selection) {
    const index = slots.indexOf(p.selection.key)
    p.selection = p.selection.key && index < 9 ? { key: p.selection.key, index } : null
  }
  return true
}
// A stack is held with the same reach and power as a bare hand. Never
// put it in the weapon table or let a swap move it into the off hand.
export function heldItem(p) {
  const key = p.selection?.key
  return key && p[key] > 0 ? key : p.weapon
}
export function selectedSlot(p) {
  return p.selection?.index ?? p.slots.indexOf(p.weapon)
}
export function selectSlot(p, index) {
  if (!Number.isInteger(index) || index < 0 || index >= 9) return false
  const key = syncPack(p)[index]
  if (weapons[key]) return selectWeapon(p, key)
  if (key && !supplies.includes(key)) return false
  p.weapon = 'hand'
  p.selection = { index, key }
  return true
}
export function offhand(p, k) {
  if (k && (!p.owned.includes(k) || k === 'hand' || (!weapons[k] && k !== 'torch'))) return false
  if (k === p.weapon) p.weapon = 'hand'
  p.offhand = k || null
  p.lit = k === 'torch'
  syncPack(p)
  return true
}
export function selectWeapon(p, k) {
  if (!p.owned.includes(k) || !weapons[k]) return false
  p.selection = null
  if (p.offhand === k) {
    p.offhand = p.weapon === 'hand' ? null : p.weapon
    p.lit = false
  }
  const slots = syncPack(p)
  const i = slots.indexOf(k)
  if (i >= 9) {
    let dest = slots.slice(0, 9).indexOf(null)
    if (dest < 0)
      dest = slots.slice(0, 9).findLastIndex((a) => a !== p.weapon && a !== 'hand' && a !== 'rock')
    moveStack(p, i, dest)
  }
  p.weapon = k
  return true
}
export const charms = {
  fury: ['Primal fury', '40% more weapon damage'],
  shell: ['Turtle shell', '30% less damage taken'],
  wind: ['Tailwind', '25% faster movement and sailing'],
  leech: ['Blood moon', 'Heal 4 HP per hit'],
}
export const awards = {
  diy: ['Some assembly required', 'Craft your first item.'],
  timber: ['Timber!', 'Fell a tree with a rock.'],
  loot: ['Finders keepers', 'Open a legendary chest.'],
  night: ['Scared of the dark', 'Light your torch at night.'],
  bite: ['Snack break', 'Eat wild food to recover health.'],
  drum: ['On the beat', 'Jump over a shockwave.'],
  spear: ['Return to sender', 'Hit a gorilla with a thrown spear.'],
  shark: ['Bigger boat', 'Defeat a shark.'],
  last: ['Final cut', 'Make the last 20 contestants.'],
  boom: ['Wrong kind of viral', 'Stay for the nuclear finale.'],
  escape: ['Nope', 'Sail the repaired wreck to freedom.'],
  shipwright: ['Shipshape', 'Finish every repair on the wreck.'],
  navigator: ['Thread the needle', 'Sail through all six repair gates.'],
  ghost: ['Left the group chat', 'Escape in under 85 seconds.'],
  lucky: ['Calculated.', 'Escape with 15 HP or less.'],
  scavenger: ['Loot goblin', 'Collect all four enchantments in one run.'],
  eco: ['Save the rainforest', 'Escape without cutting down a tree.'],
  flint: ['Rock beats gorilla', 'Land the killing blow with your starting rock.'],
  clutch: ['Photo finish', 'Escape with five seconds or less.'],
  solo: ['Built different', 'Deal 1,000 damage to the gorilla.'],
  smash: ['No key required', 'Punch a chest apart with your bare hands.'],
  miner: ['Iron age', 'Mine your first vein of iron.'],
  relic: ['Worth the climb', 'Find a mythic weapon.'],
  king: ['One man was enough', 'Defeat the gorilla.'],
}
export function craft(p, kind) {
  const cost = recipes[kind]
  if (!canMake(p, kind)) return false
  p.iron -= cost[3] || 0
  p.wood -= cost[0]
  p.stone -= cost[1]
  if (kind === 'planks') {
    p.planks += 4
    return true
  }
  p.owned.push(kind)
  if (kind === 'torch') offhand(p, 'torch')
  if (kind === 'chestplate') p.armor = true
  if (weapons[kind]) selectWeapon(p, kind)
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
    stamina: 100,
    exhausted: false,
    boat: false,
    planks: 0,
    buildTime: 0,
    fitted: { planks: 0, iron: 0, berries: 0 },
    hull: 100,
    weapon: 'rock',
    selection: null,
    owned: ['rock', 'hand'],
    slots: ['hand', 'rock', ...Array(34).fill(null)],
    armor: false,
    offhand: null,
    iron: 0,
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
