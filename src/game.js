import {
  advanceBuild,
  atWreck,
  bill,
  buildSeconds,
  completeness,
  provision,
  shipReady,
  wreckImpact,
} from './voyage.js'
import { discovery } from './discovery.js'
import { runner } from './traversal.js'
import * as T from 'three'
import {
  hotbar,
  heldItem,
  selectedSlot,
  selectSlot,
  offhand,
  selectWeapon,
  relics,
  labels,
  weapons,
  charms,
  craft,
  startPhase,
  timeOfDay,
  makePlayer,
  warning,
} from './rules.js'
import { createHud } from './hud.js'
import { randomStream } from './worldTexture.js'
const { max, min, sin, cos, hypot, abs, random, PI } = Math
const clamp = T.MathUtils.clamp
const dist = (a, b) => hypot(a.x - b.x, a.z - b.z)
const direction = new T.Vector3()
export function runGame(engine, seed, settings, audio, ui, force = false) {
  const p = makePlayer()
  const { notice, award } = ui
  const hud = createHud(p)
  const discover = discovery()
  const scan = () => ui.unlocks.recipes(discover(p), p)
  let cliffTip = false,
    shipTip = false
  const loot = randomStream(seed ^ 0xc088e5)
  const start = startPhase()
  let t = 0,
    deadline = 180,
    nuked = false,
    alive = 100,
    phase = start,
    daylight = 1,
    shake = 0,
    pain = 0
  let yaw = 0,
    pose,
    regenDelay = 0,
    invulnerable = 0
  let contact,
    attack = null,
    cool = 0,
    eruption = 6 + random() * 38,
    volcanoWarning = 0,
    done = false
  let swimming = false,
    objective = '',
    alert = '',
    bossFight = false,
    nightTip = false
  let lastMineHint = -5
  let ending,
    meleeHits = 0,
    tip
  const workCues = {
    chop: 'chop',
    fell: 'timber',
    open: 'chest',
    collect: 'slot',
    craft: 'bind',
    finish: 'blade',
  }
  const { world, battle, fx, camera, hands, sea, cracks, cutaway, hero, scene } = engine.start(
    seed,
    p,
    {
      damage,
      aid(amount, h) {
        if (p.hp <= 0 || ending) return
        p.hp = min(100, p.hp + amount)
        hud.heal()
        notice(h.name + ' patched you up')
      },
      fx: soundFx,
      work(h, kind, target) {
        if (p.boat || ending) return
        const dx = target.x - p.x,
          dz = target.z - p.z
        const d = hypot(dx, target.y - p.y, dz)
        const pan = (dx * cos(yaw) - dz * sin(yaw)) / max(1, d)
        const volume = (kind === 'fell' ? 0.72 : 0.57) * max(0, 1 - d / 29) ** 1.5
        audio.fx(workCues[kind], volume, pan)
      },
      impact(x, y, z, radius, kind) {
        const distance = hypot(x - p.x, y - p.y, z - p.z)
        const strength = clamp(1 - distance / (17 + radius * 3), 0, 1) * min(1, radius / 6)
        if (strength <= 0 || ending || p.boat) return
        shake = max(shake, strength * 0.94)
        if (kind !== 'drum') audio.fx('mine', 0.78 * strength)
      },
      kill(actor, source, sourceKind) {
        if (actor.kind === 'human') alive--
        if (actor.kind === 'gorilla' && source === 'player' && p.weapon === 'rock' && sourceKind === 'melee')
          award('flint')
        if (actor.kind === 'shark' && source === 'player') award('shark')
      },
    },
    force
  )
  const { boss, sharks } = battle
  fx.bindVolcano(world, battle, p, cracks, damage, seed)
  const movement = runner(p, world, boss, camera, settings, audio, damage)
  hands.userData.reset()
  hands.userData.equip(heldItem(p))

  hud.map(world)
  audio.fx('roar', 0.28)

  const has = (k) => p.owned.includes(k)
  const enchanted = (k) => p.charms.includes(k)
  function soundFx(type, x, y, z, hitPower, sourceKind, targetKind) {
    if (ending?.follow) return
    let near = clamp(1 - hypot(x - p.x, z - p.z) / 68, 0, 1)
    if (type === 'sighting') {
      audio.fx('roar', 0.76)
    }
    if (type === 'rage') {
      near = max(0.45, near)
      shake = max(shake, 0.55 * near)
      if (!p.boat) notice('Silverback gorilla enraged!')
    }
    if (type === 'tremor') shake = max(shake, 0.37)
    if (type === 'roar') near = max(0.13, near)
    if (type === 'slam') shake = max(shake, 0.32 * near)
    if (type === 'hit' && hitPower > 0) {
      hud.hit(hitPower)
      if (targetKind !== 'human' && p.hp > 0 && enchanted('leech')) p.hp = min(100, p.hp + 4)
      if (targetKind === 'gorilla') {
        p.damage += hitPower
        if (p.damage >= 1000) award('solo')
        if (sourceKind === 'throw') award('spear')
      }
    }
    const pan = ((x - p.x) * cos(yaw) - (z - p.z) * sin(yaw)) / max(4, hypot(x - p.x, z - p.z))
    audio.fx(type, near, clamp(0.87 * pan, -1, 1))
    if (near > 0) fx.burst(type, x, y, z)
  }
  function damage(amount, cause, kx = 0, kz = 0, ky = 0) {
    if ((invulnerable > 0 && cause !== 'Fall damage') || ending || done) return
    if (p.boat) {
      invulnerable = 0.5
      pain = 1
      p.hull = max(0, p.hull - amount)
      hud.damage(cause, amount)
      fx.burst('splash', p.x, 1, p.z)
      audio.fx('damage')
      if (!p.hull) {
        p.hp = 0
        finish('Shipwreck • ' + cause)
      }
      return
    }
    const dmg = Math.ceil(amount * (p.armor ? 0.75 : 1) * (enchanted('shell') ? 0.7 : 1))
    p.hp = max(0, p.hp - dmg)
    invulnerable = 0.24
    regenDelay = 8
    pain = 0.92
    shake = 0.5
    p.vx += kx
    p.vz += kz
    p.vy = max(p.vy, ky)
    hud.damage(cause, dmg)
    audio.fx('damage')
    if (!p.hp) finish(cause)
  }
  function finish(cause, win = false) {
    if (ending || done) return
    const follow = !win && cause !== 'Nuclear blast'
    ending = {
      cause,
      win,
      elapsed: t,
      alive,
      boss: { hp: boss.hp, maxHp: boss.maxHp },
      follow,
      delay: cause === 'Nuclear blast' ? 4 : win ? 1.22 : 5.7,
    }
    if (follow) {
      if (p.boat) {
        scene.add(hero.body)
        hero.body.scale.setScalar(1)
      }
      cutaway.begin(p, world)
      ui.death(cause)
    }
    if (cause === 'Nuclear blast') {
      award('boom')
      audio.fx('boom')
    }
    if (cause === 'Sea escape') {
      award('escape')
      if (deadline - t <= 5) award('clutch')
      if (t < 85) award('ghost')
      if (p.voyage?.passed === 6) award('navigator')
      if (p.hp <= 15 || p.hull <= 15) award('lucky')
      if (!p.trees) award('eco')
    }
    if (cause === 'Gorilla defeated') award('king')
    ui.unlocks.clearHints()
    hud.finish(cause)
  }
  function equip(weapon) {
    if (!weapons[weapon] || !has(weapon) || (weapon === p.weapon && !p.selection)) return
    selectWeapon(p, weapon)
    hands.userData.equip(weapon)
    audio.fx('click')
    attack = null
  }
  function make(kind) {
    scan()
    if (!craft(p, kind)) return false
    attack = null
    hands.userData.equip(heldItem(p))
    audio.fx('craft', 1, 0, kind)
    award('diy')
    if (kind === 'planks') tip = 'Take planks to the gold ship marker.'
    if (kind === 'spear')
      tip = ui.touch() ? 'Use THROW to launch your spear' : 'Right-click to throw your spear'
    return true
  }
  function heal() {
    if (!p.berries) return notice('Find berries, mushrooms or apples')
    if (p.hp >= 100) return notice('Already at full health')
    p.berries--
    p.hp = min(100, p.hp + 30)
    award('bite')
    audio.fx('loot')
    hud.heal()
  }
  const drops = []
  function foodDrop(tree) {
    if (loot() > 0.18) return
    const obj = engine.apple(tree, p)
    drops.push(obj)
  }
  function pickup(a, broken = false) {
    if (a.removed || a.kind === 'ore') return
    cracks.remove(a)
    if (a.kind === 'apple') a.remove()
    else world.remove(a, broken, p)
    audio.fx('loot')
    fx.burst('loot', a.x, a.y + 0.45, a.z)
    if (a.kind === 'stick') {
      p.wood++
      hud.gain('+1 wood')
    } else if (a.kind === 'rock') {
      p.stone++
      hud.gain('+1 stone')
    } else if (a.kind === 'chest') {
      if (!broken) audio.fx('chest')
      p.chests++
      const tier = ['common', 'rare', 'legendary', 'mythic'].indexOf(a.rarity)
      const wood = tier === 0 ? 1 : 2,
        stone = 1 + Math.floor(loot() * 2)
      p.wood += wood
      p.stone += stone
      if (tier === 2) award('loot')
      const available = Object.keys(charms).filter((k) => !enchanted(k))
      if (tier === 3) {
        const pool = relics.filter((k) => !has(k))
        if (pool.length) {
          const reward = pool[Math.floor(loot() * pool.length)]
          p.owned.push(reward)
          equip(reward)
          award('relic')
          audio.fx('award')
          notice('Enchanted weapon • ' + labels[reward])
        } else {
          p.iron += 5
          notice('Mythic cache • +5 iron')
        }
      } else if (tier > 0 && available.length) {
        const key = available[Math.floor(loot() * available.length)]
        p.charms.push(key)
        if (p.charms.length === 4) award('scavenger')
        notice(charms[key][0] + ' • ' + charms[key][1])
      } else if (loot() < 0.23) {
        p.berries++
        notice('+1 food')
      }
      hud.gain('+' + wood + ' wood   +' + stone + ' stone')
    } else {
      p.berries++
      hud.gain('+1 ' + a.kind)
    }
  }
  function chop(tree) {
    if (tree.removed) return
    tree.cut = (tree.cut || 0) + weapons[p.weapon].wood
    const x = tree.x + sin(yaw) * tree.r,
      z = tree.z + cos(yaw) * tree.r
    audio.fx('chop')
    fx.burst('chop', x, p.y + 1.24, z)
    world.chop(tree, min(1, tree.cut / 6), p)
    shake = 0.12
    if (tree.cut >= 6) {
      world.remove(tree, false, p)
      p.wood += 4
      audio.fx('timber', 0.72)
      p.trees++
      fx.burst('chop', x, tree.y + 2, z)
      foodDrop(tree)
      hud.gain('+4 wood')
      if (p.weapon === 'rock') award('timber')
    }
  }
  function breakObject(a) {
    const ore = a.kind === 'ore'
    if (ore && p.weapon !== 'pickaxe') {
      if (t - lastMineHint > 3) {
        notice('Use a pickaxe to mine iron')
        lastMineHint = t
      }
      return
    }
    const power = ore
      ? 1
      : p.weapon === 'enchantedAxe'
        ? 5
        : p.weapon === 'axe'
          ? 3
          : p.weapon === 'hand'
            ? 1
            : 2
    const total = ore ? 3 : 8
    a.cut = (a.cut || 0) + power
    hands.userData.impact(1)
    shake = 0.14
    cracks.hit(a, a.cut / total)
    const bearing = Math.atan2(p.x - a.x, p.z - a.z)
    fx.burst('chop', a.x + 0.68 * sin(bearing), a.y + 0.73, a.z + 0.68 * cos(bearing))
    audio.fx(ore ? 'mine' : 'chop')
    if (a.cut < total) return
    if (ore) {
      world.remove(a)
      p.iron += 3
      p.stone++
      award('miner')
      hud.gain('+3 iron  +1 stone')
      audio.fx('blade')
    } else {
      if (p.weapon === 'hand') award('smash')
      audio.fx('timber', 0.52)
      pickup(a, true)
    }
  }
  function use() {
    if (atWreck(p, world.wreck)) {
      if (shipReady(p) && sea.launch()) {
        attack = null
        tip = null
        audio.track('chase')
        ui.unlocks.clearHints()
        audio.fx('splash')
        audio.fx('roar', 0.74)
        hud.sail()
        return
      }
      if (completeness(p) === 1) return
      if (!provision(p)) {
        notice(
          p.fitted.planks < bill.planks
            ? 'Craft planks in inventory • 2 wood → 4 planks'
            : 'Bring iron and food to the wreck.'
        )
        return
      }
      audio.fx('craft', 1, 0, 'boat')
      fx.burst('loot', world.wreck.x, 2, world.wreck.z)
      if (completeness(p) >= 1) {
        notice('Stay near the ship for ' + buildSeconds + ' seconds')
      } else notice('Supplies stored • Bring the rest')
    } else if (contact && !contact.removed) {
      if (contact.kind === 'tree' || contact.kind === 'ore') swing()
      else pickup(contact)
    }
  }
  function buildShip(dt) {
    const w = world.wreck
    const before = p.buildTime
    const finished = advanceBuild(p, w, dt)
    if (before === p.buildTime) return
    const strike = Math.floor(p.buildTime * 1.5)
    if (strike !== Math.floor(before * 1.5)) {
      const side = strike % 2 ? 1 : -1
      const along = (strike % 5) - 2
      fx.burst(
        'chop',
        w.x + side * cos(w.yaw) + along * sin(w.yaw),
        w.y + 1.25,
        w.z - side * sin(w.yaw) + along * cos(w.yaw)
      )
      audio.fx(strike % 3 ? 'bind' : 'craft', 0.65, side * 0.3, 'boat')
    }
    if (finished) {
      award('shipwright')
      fx.burst('loot', w.x, w.y + 3, w.z)
      audio.fx('loot')
      notice('Ship ready! Launch to begin the chase.')
    }
  }
  function swing(toss = false) {
    if (cool > 0 || attack || (p.weapon === 'spear' && battle.spearOut)) return
    if (toss && p.weapon !== 'spear') return
    attack = { age: 0, time: toss ? 1.4 : weapons[p.weapon].time, toss, spent: false }
    cool = attack.time
    if (!weapons[p.weapon].bow) audio.fx('swing', 0.47)
  }
  function strike(toss) {
    const item = weapons[p.weapon],
      power = enchanted('fury') ? 1.4 : 1
    if (item.bow) {
      camera.getWorldDirection(direction)
      battle.shootArrow(
        direction.x,
        direction.y,
        direction.z,
        Math.round(power * item.damage),
        p.weapon === 'enchantedBow'
      )
      hands.userData.impact(0.35)
      audio.fx('throw')
      return
    }
    if (toss) {
      const hitPower = Math.floor(50 * power)
      camera.getWorldDirection(direction)
      battle.throwSpear(direction.x, direction.y, direction.z, hitPower)
      return
    }
    camera.getWorldDirection(direction)
    const a =
      battle.meleeTarget(camera.position, direction, item.range) ||
      [boss, ...sharks].find((a) => {
        const r = a === boss ? 3.8 * (boss.size || 1) : 1.2,
          d = dist(a, p)
        const dot = ((p.x - a.x) * sin(yaw) + (p.z - a.z) * cos(yaw)) / (d || 1)
        return (
          a.hp > 0 &&
          d <= item.range + r &&
          dot > (d < r ? 0.03 : 0.51) &&
          battle.clearStrike(a) &&
          a.y - p.y < (a === boss ? 4 : 3) &&
          p.y - a.y < (a === boss ? 8.6 * (boss.size || 1) : 2.5)
        )
      })
    if (a) {
      const hitPower = Math.floor(power * item.damage * (++meleeHits % 4 === 0 ? 1.4 : 1))
      battle.hit(a, hitPower, 'player')
      hands.userData.impact(1)
      if (p.weapon.endsWith('Sword')) audio.fx('blade', 0.5)
      shake = 0.1
    } else if (contact?.kind === 'tree') {
      chop(contact)
      hands.userData.impact(0.86)
    } else if (['chest', 'ore'].includes(contact?.kind) && !contact.removed) breakObject(contact)
  }
  function interact(name, value) {
    if (ending) return
    if (p.boat) {
      if ((name === 'dash' || name === 'jump') && !p.dashCool) {
        sea.boost()
        audio.fx('dash')
      }
      return
    }
    if (name === 'swing') swing()
    if (name === 'jump') movement.jump()
    if (name === 'dash') movement.dash()
    if (name === 'use') use()
    if (name === 'heal') heal()
    if (name === 'throw') swing(true)
    if (name === 'torch') {
      if (!has('torch')) return notice('Craft a torch with 1 wood')
      if (p.offhand === 'torch') p.lit = !p.lit
      else offhand(p, 'torch')
      audio.fx('click')
    }
    if (name === 'equip') equip(value)
    if (name === 'swap') {
      if (p.offhand === 'torch') interact('torch')
      else if (p.offhand) equip(p.offhand)
      else if (p.weapon !== 'hand') interact('secondary', p.weapon)
    }
    if (name === 'secondary' && offhand(p, value)) {
      hands.userData.equip(heldItem(p))
      attack = null
    }
    if (name === 'slot') {
      const k = hotbar(p)[value]
      if (k === 'torch') return interact('torch')
      if (k === 'chestplate') {
        p.armor = true
        return
      }
      if (!selectSlot(p, value)) return
      attack = null
      audio.fx('slot', 0.6)
      if (k === 'berries' && p.hp < 100) heal()
      hands.userData.equip(heldItem(p))
      hud.gain(k ? labels[k] + (p[k] ? ' ×' + p[k] : '') : 'Empty hand')
    }
    if (name === 'scroll') {
      const belt = hotbar(p)
      const start = selectedSlot(p)
      for (let i = 1; i <= 9; i++) {
        const index = (start + Math.sign(value) * i + 9) % 9
        if (
          belt[index] &&
          belt[index] !== 'berries' &&
          belt[index] !== 'torch' &&
          belt[index] !== 'chestplate'
        )
          return interact('slot', index)
      }
    }
  }
  function collect() {
    contact = null
    let score = Infinity
    for (const a of world.items) {
      if (a.removed || abs(p.x - a.x) > 4 || abs(p.z - a.z) > 4) continue
      const d = dist(a, p)
      if (a.kind !== 'chest' && a.kind !== 'ore' && d < 1.75 && abs(a.y - p.y) < 2) {
        pickup(a)
        continue
      }
      const forward = ((p.x - a.x) * sin(yaw) + (p.z - a.z) * cos(yaw)) / (d || 1)
      const rank = d - 0.8 * forward
      if (d < 3.55 && abs(a.y - p.y) < 2.6 && rank < score && (forward > 0.1 || d < 1.6)) {
        score = rank
        contact = a
      }
    }
    for (const a of world.trees) {
      if (a.removed || abs(p.x - a.x) > 5 || abs(p.z - a.z) > 5) continue
      const d = dist(a, p),
        dot = ((p.x - a.x) * sin(yaw) + (p.z - a.z) * cos(yaw)) / (d || 1)
      if (d - a.r < 3 && dot > 0.66 && d - a.r < score) {
        contact = a
        score = d - a.r
      }
    }
    for (const a of drops) if (!a.removed && a.update(t, p)) pickup(a)
  }
  function volcanicHit(x, y, z, size, wet) {
    if (ending || done) return
    const radius = 4 * size
    const d = hypot(x - p.x, y - p.y, z - p.z)
    audio.fx(wet ? 'splash' : 'slam', max(0, 1 - d / 32))
    if (wet) return
    if (Math.abs(world.wreck.y - y) < 3 && wreckImpact(p, world.wreck, x, z, size)) {
      fx.burst('chop', x, y + 1, z)
      audio.fx('timber', max(0, 1 - d / 32))
      notice('Ship hit! Supplies saved • Rebuild the damaged section')
    }
    if (!p.boat && d < radius) damage(45, 'Volcanic bomb', 0, 0, 5)
    for (const a of [boss, ...battle.humans])
      if (hypot(x - a.x, y - a.y, z - a.z) < radius) battle.hit(a, 59, 'Volcanic bomb')
  }
  function erupt() {
    eruption = t + 15 + random() * 39
    volcanoWarning = t + 4.2
    audio.fx('boom', 0.64)
    shake = 0.36
    const v = world.volcano
    const count = 12 + Math.floor(random() * 14)
    const bearing = random() * PI * 2
    for (let i = 0; i < count; i++) {
      // Fan the three nearby targets apart so there's a route out between
      // markers. The rest of the eruption can land anywhere on the island.
      const near = i < 3
      const angle = near ? bearing + i * ((2 * PI) / 3) : random() * PI * 2
      const r = near ? (i === 0 ? 2 + random() * 2 : 6 + random() * 4) : Math.sqrt(random()) * 126
      const x = (near ? p.x : 0) + r * sin(angle)
      const z = (near ? p.z : 0) + r * cos(angle)
      const size = i === 1 || (!near && random() < 0.29) ? 1.2 + random() * 0.45 : 0.78 + random() * 0.36
      fx.lava(v, x, max(0, world.height(x, z)), z, 2.6 + random() * 2.8, volcanicHit, size)
    }
  }
  let warnedThrow
  function objectives() {
    if (p.boat) {
      const v = p.voyage
      const gate = v.course.gates.find((g) => !g.state)
      objective = !gate
        ? 'Sail through the finish flags!'
        : v.age < 2.6
          ? v.course.name +
            (v.course.variant === 'banana' ? ' • Dodge the bananas!' : ' • Find the green gates')
          : v.age < 4
            ? 'Steer between green flags to repair'
            : (gate.lane > v.offset + 4.5
                ? 'Steer right ››'
                : gate.lane < v.offset - 4.5
                  ? '‹‹ Steer left'
                  : 'On course') +
              ' • Gate ' +
              (v.course.gates.indexOf(gate) + 1)
      const fruit = boss.telegraph
      if (fruit?.type === 'banana') {
        if (warnedThrow !== fruit) {
          warnedThrow = fruit
          audio.fx('banana', 0.83, fruit.dodge * 0.62)
        }
        // Gate guidance must never direct the player back into the splash.
        const clear = abs(v.offset - fruit.lane) > fruit.radius + 0.7
        objective = clear ? 'Lane clear • Hold course' : 'Giant banana incoming!'
        alert = clear ? '' : fruit.dodge < 0 ? '‹‹ DODGE LEFT' : 'DODGE RIGHT ››'
        if (!clear) return
      }
      const hazards = [boss, ...sharks]
        .map((a) => a.telegraph)
        .filter((w) => w && (w.type === 'boulder' || w.type === 'bite'))
      alert = ''
      for (const w of hazards) {
        const d = hypot(w.x - p.x - p.vx * w.left, w.z - p.z - p.vz * w.left)
        if (d < w.radius + 1.35) {
          alert = w.type === 'bite' ? 'SHARK • TURN!' : 'BOULDER • TURN!'
          break
        }
      }
      return
    }
    if (boss.sighted && !boss.engaged && t - boss.sightTime < 6 && !p.boat)
      objective = 'Keep back or attack to engage'
    else if (p.exhausted) objective = 'Catch your breath'
    else if (p.climbing === 'cliff') objective = 'Too steep • Find another route'
    else if (p.climbing === 'ready') objective = 'Hold jump and move uphill'
    else if (p.climbing) objective = 'Climbing'
    else if (atWreck(p, world.wreck))
      objective = shipReady(p)
        ? 'Ship ready • Escape by sea'
        : completeness(p) === 1
          ? 'Stay near the ship to build'
          : 'Shipwreck • Deliver supplies'
    else if (completeness(p) === 1)
      objective =
        (shipReady(p) ? 'Return to sail' : 'Return to resume building') +
        ' • ' +
        Math.round(dist(p, world.wreck)) +
        ' m'
    else if (bossFight) objective = 'Bring down the gorilla'
    else if (daylight < 0.32 && !p.lit)
      objective = has('torch') ? 'Light your torch' : 'Craft a torch • 1 wood'
    else if (t < 6) objective = 'Defeat the gorilla or repair the wreck'
    else objective = 'Repair the wreck  •  ' + Math.round(dist(p, world.wreck)) + ' m'
    const w = boss.telegraph
    alert = (boss.engaged || p.boat) && !w?.reveal ? warning(p, w, battle.waves) : ''
    if (w?.reveal && !boss.engaged) alert = 'GORILLA INCOMING'
    if (alert) return
    if (sharks.some((a) => a.telegraph && dist(a.telegraph, p) < 5)) alert = 'SHARK • TURN!'
    else if (t < volcanoWarning) alert = 'ERUPTION • KEEP MOVING!'
    else if (nuked && deadline - t < 10) alert = 'NUCLEAR IMPACT'
    bossFight = dist(p, boss) < 16 + 3.8 * (boss.size || 1) && boss.engaged
  }
  let after = 0
  function followBattle(dt) {
    if (!ending?.follow) return
    after += dt
    const delta = dt * (after < 1.45 ? 0.36 : 0.9)
    t += delta
    battle.update(delta, t)
    if (p.boat) {
      sea.ship.position.y = -Math.min(5, after * 1.45)
      sea.ship.rotation.z = Math.min(1.12, after * 0.4)
    }
    engine.environment(delta, t, phase, false, true)
    cutaway.frame(dt, p, boss, world)
    engine.draw(false)
  }
  function tick(dt, input) {
    if (done) return
    if (!ending?.follow) t += dt
    if (ending) {
      ending.delay -= dt
      if (ending.follow) followBattle(dt)
      else if (ending.cause === 'Nuclear blast') {
        engine.finale(camera, p, ending.delay - 4)
        engine.draw(false)
      } else {
        battle.update(dt * 0.4, t)
        if (p.boat) {
          camera.position.y += dt * 3
          camera.lookAt(p.x, 2, p.z)
          sea.ship.userData.animate(t, 0.2)
        }
        engine.draw(false)
      }
      if (ending.delay <= 0 && !done) {
        done = true
        ui.over({ ...ending, p, t: ending.elapsed, seed })
      }
      return
    }
    if (tip) {
      notice(tip)
      tip = null
    }
    phase = timeOfDay(start, t)
    pain = max(0, pain - 1.9 * dt)
    invulnerable -= dt
    cool -= dt
    regenDelay -= dt
    if (regenDelay <= 0 && p.hp > 0 && p.hp < 100) p.hp = min(100, p.hp + dt * 0.6)
    if (p.boat) {
      input.dx = input.dy = 0
      const outcome = sea.advance(dt, input)
      if (outcome.reward > 0) {
        hud.gain('Hull +' + outcome.reward)
        audio.fx('loot')
      } else if (outcome.reward === 0 && outcome.crossed) {
        audio.fx('loot', 0.46)
        hud.gain('Clean pass • Boost ready')
      }
      if (Math.floor(p.voyage.age * 1.38) > Math.floor((p.voyage.age - dt) * 1.38)) audio.fx('splash', 0.36)
      if (outcome.finished) finish('Sea escape', true)
      yaw = p.yaw
    } else {
      pose = movement.move(dt, t, input, pain, shake)
      if (ending) return
      shake *= Math.exp(-dt * 8)
      swimming = movement.wet
      yaw = p.yaw
      collect()
      hands.userData.equip(heldItem(p))
      scan()
      if (input.swing) swing()
      if (attack) {
        const current = attack
        current.age += dt
        const u = current.age / current.time
        if (!current.spent && u >= (current.toss ? 0.14 : 0.44)) {
          current.spent = true
          strike(current.toss)
        }
        // A mythic reward can replace the held item on this frame.
        if (attack === current) {
          const phaseOfSwing = current.toss ? (u < 0.14 ? u * 3.2 : 0.45 + (u - 0.14) * 0.58) : u
          hands.userData.animate(
            t,
            current.toss ? 'throw' : weapons[p.weapon].bow ? 'shoot' : 'attack',
            min(1, phaseOfSwing),
            p.speed,
            pose
          )
          if (u >= 1) attack = null
        }
      } else hands.userData.animate(t, p.speed ? 'run' : 'idle', 0, p.speed, pose)
    }
    if (!p.boat) buildShip(dt)
    sea.update(p, t, battle)
    if (t >= eruption && !p.boat) erupt()
    if (
      !p.grounded &&
      p.vy !== 0 &&
      battle.waves.some(
        (w) => dist(w, p) > 4 && abs(dist(w, p) - w.r) < 0.78 && p.y - world.height(p.x, p.z) > 0.72
      )
    )
      award('drum')
    battle.update(dt, t)
    if (ending) return
    if (boss.hp <= 0 && p.hp > 0) finish('Gorilla defeated', true)
    if (!nuked && (alive <= 20 || t >= 120)) {
      nuked = true
      deadline = min(deadline, t + 60)
      audio.fx('alarm')
      ui.unlocks.clearHints()
      hud.radio('THIS IS WAY TOO VIOLENT FOR THE VIDEO! WE’RE OUT. OH… WE LAUNCHED A NUKE. GOOD LUCK!', 7, t)
    }
    if (alive <= 20 && p.hp > 0) award('last')
    const left = deadline - t
    if (left <= 0) finish('Nuclear blast')
    if (left <= 10 && Math.ceil(left) < Math.ceil(left + dt)) audio.fx('tick')
    if (Math.floor(t * 4) !== Math.floor((t - dt) * 4))
      audio.ambience(daylight, clamp((hypot(p.x, p.z) - 89) / 32, 0, 1), true)
    if (p.lit && random() < dt * 4) audio.fx('embers', 1, -0.4)
    if (!p.boat && p.hp <= 30 && Math.floor(t) > Math.floor(t - dt)) audio.fx('heart')
    daylight = engine.environment(dt, t, phase, p.lit)
    if (daylight < 0.3 && p.lit) award('night')
    if (daylight > 0.53) nightTip = false
    if (daylight < 0.3 && !nightTip && !p.lit && !p.boat && deadline - t > 12) {
      nightTip = true
      ui.unlocks.tip(
        'torch',
        "It's dark • Visibility is low",
        has('torch') ? 'Light your torch to see farther.' : 'Craft a torch with 1 wood to see farther.',
        () => daylight < 0.4 && !p.lit && !p.boat
      )
    }
    if (!shipTip && !p.boat && t > 6 && !nuked) {
      shipTip = true
      ui.unlocks.tip(
        'boat',
        'Escape by sea',
        'Follow the gold ship. Bring 36 planks, 3 iron and 3 food.',
        () => !p.boat && !nuked
      )
    }
    if (!cliffTip && p.climbing === 'cliff' && !p.boat) {
      cliffTip = true
      ui.unlocks.tip('pickaxe', 'Sheer rock face', 'Move sideways to find a slope, then hold jump.')
    }
    if (left <= 7) engine.finale(camera, p, left)
    objectives()
    hud.update({
      camera,
      world,
      battle,
      t,
      phase,
      left,
      nuked,
      alive,
      pain,
      objective,
      alert,
      contact: boss.sightTime != null && t - boss.sightTime < 3 ? null : contact,
      dock: atWreck(p, world.wreck),
      daylight,
      cool,
    })
    engine.draw(!p.boat)
  }
  return {
    region: world.region,
    tick,
    followBattle,
    skip() {
      if (ending?.follow) {
        ending.delay = 0
        after = 6
        cutaway.frame(6, p, boss, world)
      }
    },
    interact,
    p,
    make,
    get ending() {
      return !!ending
    },
  }
}
