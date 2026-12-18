import * as T from 'three'
import {hotbar,selectWeapon,relics,labels,weapons, charms, craft, startPhase, timeOfDay, makePlayer, clearChannel, warning } from './rules.js'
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
    pitch = -0.026,
    move = 0,
    step = 0,
    landed = 0,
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
  let ending,
    meleeHits = 0,
    tip
  const { world, battle, fx, camera, hands, boat, cracks } = engine.start(
    seed,
    p,
    {
      damage,
      aid(amount,h){
        if(p.hp<=0||ending)return
        p.hp=min(100,p.hp+amount)
        hud.heal();notice(h.name+' patched you up')
      },
      fx: soundFx,
      kill(actor, source, sourceKind) {
        if (actor.kind === 'human') alive--
        if (actor.kind === 'gorilla' && source === 'player' && p.weapon === 'rock' && sourceKind==='melee')
          award('flint')
        if (actor.kind === 'shark' && source === 'player') award('shark')
      },
    },
    force
  )
  const { boss, sharks } = battle
  hands.userData.reset()
  hands.userData.equip(p.weapon)
  if(world.fall)yaw=.68*Math.atan2(p.x-world.fall.x,p.z-world.fall.z)
  hud.map(world)
  audio.fx('roar', 0.28)

  const has = (k) => p.owned.includes(k)
  const enchanted = (k) => p.charms.includes(k)
  function soundFx(type, x, y, z, hitPower, sourceKind) {
    let near = clamp(1 - hypot(x - p.x, z - p.z) / 68, 0, 1)
    if(type==='rage'){near=max(.45,near);shake=max(shake,.55*near)}
    if(type==='tremor')shake=max(shake,.37)
    if(type==='roar')near=max(.13,near)
    if (type === 'slam') shake = max(shake, 0.32 * near)
    if (type === 'hit' && hitPower > 0) {
      hud.hit(hitPower)
      if (p.hp > 0 && enchanted('leech')) p.hp = min(100, p.hp + 4)
      if (dist(boss, { x, z }) < 1) {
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
    if (invulnerable > 0 || ending || done) return
    const dmg = Math.ceil(amount * (enchanted('shell') ? 0.7 : 1))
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
    ending = { cause, win, elapsed: t, delay: cause === 'Nuclear blast' ? 4 : win ? 1.22 : 0.84 }
    if (cause === 'Nuclear blast') {
      award('boom')
      audio.fx('boom')
    }
    if (cause === 'Sea escape') {
      award('escape')
      if (deadline - t <= 5) award('clutch')
      if (t < 30) award('ghost')
      if (p.hp <= 15) award('lucky')
      if (!p.trees) award('eco')
    }
    if (cause === 'Silverback defeated') award('king')
    hud.finish(cause)
  }
  function equip(weapon) {
    if (!weapons[weapon] || !has(weapon) || weapon === p.weapon) return
    selectWeapon(p,weapon)
    hands.userData.equip(weapon)
    audio.fx('click')
    attack = null
  }
  function make(kind) {
    if (!craft(p, kind)) return false
    attack = null
    hands.userData.equip(p.weapon)
    audio.fx('craft')
    if (kind === 'boat') tip = 'Boat ready! Head for the outer coast.'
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
    if (random() > 0.27) return
    const obj = engine.apple(tree, p)
    drops.push(obj)
  }
  function pickup(a,broken=false) {
    if(a.removed||a.kind==="ore")return
    cracks.remove(a)
    if (a.kind === 'apple') a.remove()
    else world.remove(a,broken)
    audio.fx('loot')
    fx.burst('loot', a.x, a.y + 0.45, a.z)
    if (a.kind === 'stick') {
      p.wood++
      hud.gain('+1 wood')
    } else if (a.kind === 'rock') {
      p.stone++
      hud.gain('+1 stone')
    } else if (a.kind === 'chest') {
      if(!broken)audio.fx('chest')
      p.chests++
      const tier = ['common', 'rare', 'legendary','mythic'].indexOf(a.rarity)
      const wood = 2 + tier + Math.floor(loot() * 3),
        stone = 1 + tier + Math.floor(loot() * 2)
      p.wood += wood
      p.stone += stone
      if (tier === 2) award('loot')
      const available = Object.keys(charms).filter((k) => !enchanted(k))
      if(tier===3){
        const pool=relics.filter(k=>!has(k))
        if(pool.length){
          const reward=pool[Math.floor(loot()*pool.length)]
          p.owned.push(reward);equip(reward);award('relic');audio.fx('award')
          notice('Enchanted weapon • '+labels[reward])
        }else{p.iron+=5;notice('Mythic cache • +5 iron')}
      }else if (tier > 0 && available.length) {
        const key = available[Math.floor(loot() * available.length)]
        p.charms.push(key)
        if (p.charms.length === 4) award('scavenger')
        notice(charms[key][0] + ' • ' + charms[key][1])
      } else if (loot() < 0.35) {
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
    world.chop(tree, min(1, tree.cut / 6))
    shake = 0.12
    if (tree.cut >= 6) {
      world.remove(tree)
      p.wood += 4
      audio.fx('timber',.72)
      p.trees++
      fx.burst('chop', x, tree.y + 2, z)
      foodDrop(tree)
      hud.gain('+4 wood')
      if (p.weapon === 'rock') award('timber')
    }
  }
  function breakObject(a){
    const ore=a.kind==='ore'
    if(ore&&p.weapon!=='pickaxe'){notice('Use a pickaxe to mine iron');return}
    const power=ore?1:p.weapon==='enchantedAxe'?5:p.weapon==='axe'?3:p.weapon==='hand'?1:2
    const total=ore?3:8
    a.cut=(a.cut||0)+power
    hands.userData.impact(1)
    shake=.14
    cracks.hit(a,a.cut/total)
    const bearing=Math.atan2(p.x-a.x,p.z-a.z)
    fx.burst('chop',a.x+.68*sin(bearing),a.y+.73,a.z+.68*cos(bearing))
    audio.fx(ore?'mine':'chop')
    if(a.cut<total)return
    if(ore){
      world.remove(a)
      p.iron+=3;p.stone+=2
      award('miner');hud.gain('+3 iron  +2 stone')
      audio.fx('blade')
    }else{
      if(p.weapon==='hand')award('smash')
      audio.fx('timber',.52)
      pickup(a,true)
    }
  }
  function canLaunch() {
    return has('boat') && !p.boat && clearChannel(world.height, p.x, p.z)
  }
  function use() {
    if (canLaunch()) {
      p.boat = true
      p.y = 0.27
      yaw = Math.atan2(-p.x, -p.z)
      pitch = -0.265
      p.vx = p.vz = p.vy = 0
      audio.fx('splash')
    } else if (contact && !contact.removed) {
      if (contact.kind === 'tree'||contact.kind==='ore') swing()
      else pickup(contact)
    }
  }
  function swing(toss = false) {
    if (cool > 0 || attack || (p.weapon === 'spear' && battle.spearOut)) return
    if (toss && p.weapon !== 'spear') return
    attack = { age: 0, time: toss ? 1.4 : weapons[p.weapon].time, toss, spent: false }
    cool = attack.time
    if(!weapons[p.weapon].bow)audio.fx('swing',.47)
  }
  function strike(toss) {
    const item = weapons[p.weapon],
      power = enchanted('fury') ? 1.4 : 1
    if(item.bow){
      camera.getWorldDirection(direction)
      battle.shootArrow(direction.x,direction.y,direction.z,Math.round(power*item.damage),p.weapon==='enchantedBow')
      hands.userData.impact(.35);audio.fx('throw')
      return
    }
    if (toss) {
      const hitPower = Math.floor(50 * power)
      camera.getWorldDirection(direction)
      battle.throwSpear(direction.x, direction.y, direction.z, hitPower)
      return
    }
    const a = [boss, ...sharks].find((a) => {
      const r = a === boss ? 3.35 : 1.2,
        d = dist(a, p)
      const dot = ((p.x - a.x) * sin(yaw) + (p.z - a.z) * cos(yaw)) / (d || 1)
      return (
        a.hp > 0 &&
        d <= item.range + r &&
        dot > (d < r ? 0.03 : 0.51) &&
        a.y - p.y < (a === boss ? 4 : 3) &&
        p.y - a.y < (a === boss ? 8.6 : 2.5)
      )
    })
    if (a) {
      const hitPower = Math.floor(power * item.damage * (++meleeHits % 4 === 0 ? 1.4 : 1))
      battle.hit(a, hitPower, 'player')
      hands.userData.impact(1);if(p.weapon.endsWith('Sword'))audio.fx('blade',.5)
      shake = 0.1
    } else if (contact?.kind === 'tree'){chop(contact);hands.userData.impact(.86)}
    else if(['chest','ore'].includes(contact?.kind)&&!contact.removed)breakObject(contact)
  }
  function interact(name, value) {
    if (ending) return
    if (name === 'swing') swing()
    if (name === 'jump' && p.grounded && !p.boat) {
      p.vy = 8
      p.grounded = false
      audio.fx('swing', 0.45)
    }
    if (name === 'use') use()
    if (name === 'heal') heal()
    if (name === 'throw') swing(true)
    if (name === 'torch') {
      if (!has('torch')) return notice('Craft a torch with 1 wood')
      p.lit = !p.lit
      audio.fx('click')
    }
    if(name==='equip')equip(value)
    const belt = hotbar(p)
    if (name === 'slot') equip(belt[value])
    if (name === 'scroll') equip(belt[(belt.indexOf(p.weapon) + value + belt.length) % belt.length])
  }
  function motion(dt, input) {
    yaw -= input.dx
    pitch = clamp(pitch - input.dy, -1.43, 1.43)
    p.yaw = yaw
    p.pitch = pitch
    input.dx = input.dy = 0
    const n = hypot(input.x, input.z)
    const speed = (p.boat ? 8.5 : swimming ? 3.4 : input.walk ? 5.65 : 8.1) * (enchanted('wind') ? 1.25 : 1)
    const rate = speed / max(1, n)
    const response = 1 - Math.exp(-dt * (p.boat ? 4 : p.grounded ? 14 : 6))
    p.vx += ((cos(yaw) * input.x - sin(yaw) * input.z) * rate - p.vx) * response
    p.vz += ((-sin(yaw) * input.x - cos(yaw) * input.z) * rate - p.vz) * response
    const prevX = p.x,
      prevZ = p.z
    p.x += p.vx * dt
    p.z += p.vz * dt
    if (!p.boat) {
      if (dist(boss, p) < 3.43 && boss.y - p.y < 2.5 && boss.hp > 0) {
        const bearing = Math.atan2(p.x - boss.x, p.z - boss.z)
        p.x = boss.x + 3.43 * sin(bearing)
        p.z = boss.z + 3.43 * cos(bearing)
      }
      if (hypot(p.x, p.z) > 146) {
        const factor = 146 / hypot(p.x, p.z)
        p.x *= factor
        p.z *= factor
      }
      for (const a of world.trees) {
        if (a.removed || abs(p.x - a.x) > 2.6 || abs(p.z - a.z) > 2.6) continue
        const d = dist(a, p),
          r = a.r + 0.38
        if (d < r) {
          p.x = a.x + ((p.x - a.x) * r) / (d || 0.01)
          p.z = a.z + ((p.z - a.z) * r) / (d || 0.01)
        }
      }
      const h = world.height(p.x, p.z)
      if (h - p.y > 0.67) {
        p.x = prevX
        p.z = prevZ
      }
      swimming = h < -0.35
      const floor = max(-0.85, world.height(p.x, p.z))
      p.vy -= 23 * dt
      p.y += p.vy * dt
      if (p.y <= floor + 0.04 && p.vy <= 0) {
        if (!p.grounded && p.vy < -5) {
          landed = 0.19
          audio.fx(swimming ? 'splash' : 'step')
        }
        p.grounded = true
        p.y = floor
        p.vy = 0
      } else p.grounded = false
      if (p.grounded && world.biome(p.x, p.z) === 'lava') damage(14, 'Lava')
    } else {
      if (world.height(p.x, p.z) > 0.34) {
        p.x = prevX
        p.z = prevZ
      }
      boat.visible = true
      boat.position.set(p.x, 0, p.z)
      boat.rotation.y = yaw + PI
      boat.userData.animate(t)
      p.y = 0.25 + sin(t * 4) * 0.048
      if (hypot(p.x, p.z) >= 165) finish('Sea escape', true)
    }
    p.speed = min(n, 1)
    move += dt * p.speed * speed * 1.7
    step -= dt
    if (step <= 0 && p.speed > 0.3 && p.grounded) {
      audio.fx(swimming || p.boat ? 'splash' : 'step', 0.5)
      step = p.boat ? 0.73 : 2.3 / speed
    }
    landed = max(0, landed - dt)
    const bob = settings.motion ? sin(move * 2) * 0.03 * p.speed - landed * 0.72 : 0
    const jiggle = settings.motion ? shake : 0
    camera.position.set(p.x, p.y + 1.59 + bob + jiggle * (random() - 0.5) * 0.4, p.z)
    camera.rotation.set(
      pitch + jiggle * 0.093 * sin(55 * t),
      yaw + jiggle * 0.054 * cos(51 * t),
      jiggle * 0.06 * sin(t * 38),
      'YXZ'
    )
    camera.fov = settings.fov + (settings.motion && !input.walk ? p.speed * 3 : 0)
    camera.updateProjectionMatrix()
    shake *= Math.exp(-dt * 8)
  }
  function collect() {
    contact = null
    let score = Infinity
    for (const a of world.items) {
      if (a.removed || abs(p.x - a.x) > 4 || abs(p.z - a.z) > 4) continue
      const d = dist(a, p)
      if (a.kind !== 'chest' && a.kind!=='ore' && d < 1.75 && abs(a.y - p.y) < 2) {
        pickup(a)
        continue
      }
      const forward=((p.x-a.x)*sin(yaw)+(p.z-a.z)*cos(yaw))/(d||1)
      const rank=d-.8*forward
      if(d<3.55&&abs(a.y-p.y)<2.6&&rank<score&&(forward>.1||d<1.6)){
        score=rank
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
  function erupt() {
    eruption = t + 15 + random() * 39
    volcanoWarning = t + 4.2
    audio.fx('boom', 0.64)
    shake = 0.36
    const v = world.volcano
    const count = 12 + Math.floor(random() * 14)
    for (let i = 0; i < count; i++) {
      const angle = random() * PI * 2,
        r = random() * 120
      const x = i < 3 ? p.x + random() * 10 - 5 : r * sin(angle)
      const z = i < 3 ? p.z + random() * 10 - 5 : r * cos(angle)
      const y = max(0, world.height(x, z))
      fx.lava(v, x, y, z, 2.6 + random() * 2.8, (x, y, z) => {
        const d = dist({ x, z }, p)
        audio.fx('slam', max(0, 1 - d / 28))
        if (d < 4) damage(45, 'Volcanic bomb', 0, 0, 5)
        for (const a of [boss, ...battle.humans])
          if (dist({ x, z }, a) < 4) battle.hit(a, 59, 'Volcanic bomb')
      })
    }
  }
  function objectives() {
    const radius = hypot(p.x, p.z)
    const sea = has('boat')
    if (p.boat) objective = 'Dodge & sail • ' + Math.ceil(165 - radius) + ' m'
    else if (sea) objective = 'Launch your boat at the coast'
    else if (bossFight) objective = 'Bring down the silverback'
    else if (daylight < 0.32 && !p.lit)
      objective = has('torch') ? 'Light your torch' : 'Craft a torch • 1 wood'
    else if (swimming && radius > 96) objective = 'You need a boat to escape'
    else if (p.wood >= 20 && p.stone >= 5) objective = 'Craft your escape boat'
    else if (t < 8) objective = 'Gather supplies or fight the silverback'
    else objective = 'Boat  •  ' + p.wood + '/20 wood   ' + p.stone + '/5 stone'
    const w = boss.telegraph
    alert = warning(p, w, battle.waves)
    if (alert) return
    if (sharks.some((a) => a.telegraph && dist(a.telegraph, p) < 5)) alert = 'SHARK • TURN!'
    else if (t < volcanoWarning) alert = 'ERUPTION • KEEP MOVING!'
    else if (nuked && deadline - t < 10) alert = 'NUCLEAR IMPACT'
    bossFight = dist(p, boss) < 16 && p.damage > 0
  }
  function tick(dt, input) {
    t += dt
    if (done) return
    if (ending) {
      ending.delay -= dt
      if (ending.cause === 'Nuclear blast') {
        engine.finale(camera, p, ending.delay - 4)
        engine.draw(false)
      } else {
        battle.update(dt * 0.4, t)
        camera.rotation.z += ending.win ? 0 : dt * 0.92
        camera.position.y -= ending.win ? 0 : dt * 0.92
        engine.draw(false)
      }
      if (ending.delay <= 0 && !done) {
        done = true
        ui.over({ ...ending, p, t: ending.elapsed, alive, seed, boss })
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
    motion(dt, input)
    collect()
    if (input.swing) swing()
    if (attack) {
      attack.age += dt
      const u = attack.age / attack.time
      if (u >= (attack.toss ? 0.14 : 0.44) && !attack.spent) {
        strike(attack.toss)
        attack.spent = true
      }
      const pose = attack.toss ? (u < 0.14 ? u * 3.2 : 0.45 + (u - 0.14) * 0.58) : u
      hands.userData.animate(t, attack.toss ? 'throw' : weapons[p.weapon].bow?'shoot':'attack', min(1, pose), p.speed)
      if (u >= 1) attack = null
    } else hands.userData.animate(t, p.speed ? 'run' : 'idle', 0, p.speed)
    if (t >= eruption) erupt()
    if (
      !p.grounded &&
      p.vy !== 0 &&
      battle.waves.some(
        (w) => dist(w, p) > 4 && abs(dist(w, p) - w.r) < 0.78 && p.y - world.height(p.x, p.z) > 0.72
      )
    )
      award('drum')
    battle.update(dt, t)
    if (boss.hp <= 0 && p.hp > 0) finish('Silverback defeated', true)
    if (!nuked && (alive <= 20 || t >= 120)) {
      nuked = true
      deadline = min(deadline, t + 60)
      audio.fx('alarm')
      hud.radio('Way too violent for the video. We’re out! Also… we launched a nuke. GOOD LUCK!', 7)
    }
    if (alive <= 20 && p.hp > 0) award('last')
    const left = deadline - t
    if (left <= 0) finish('Nuclear blast')
    if (left <= 10 && Math.ceil(left) < Math.ceil(left + dt)) audio.fx('tick')
    if(Math.floor(t*4)!==Math.floor((t-dt)*4))audio.ambience(daylight,clamp((hypot(p.x,p.z)-89)/32,0,1),true)
    if (p.lit && random() < dt * 4) audio.fx('embers', 1, -0.4)
    if (p.hp <= 30 && Math.floor(t) > Math.floor(t - dt)) audio.fx('heart')
    daylight = engine.environment(dt, t, phase, p.lit)
    if (daylight < 0.3 && p.lit) award('night')
    if (daylight < 0.3 && !nightTip && !has('torch')) {
      nightTip = true
      notice('After dark • Light a torch to see farther')
    }
    if (left <= 7) engine.finale(camera, p, left)
    objectives()
    hud.update({
      camera,world,
      battle,
      t,
      phase,
      left,
      nuked,
      alive,
      pain,
      objective,
      alert,
      contact,
      canLaunch: canLaunch(),
      daylight,
      cool,
    })
    engine.draw()
  }
  return {
    tick,
    interact,
    p,
    make,
    get ending() {
      return !!ending
    },
  }
}
