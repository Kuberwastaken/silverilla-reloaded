import { bill, boostCooldown, buildSeconds, completeness, shipReady } from './voyage.js'
import { dashCost } from './traversal.js'
import { belt } from './inventory.js'
import { Vector3 } from 'three'
import { sprite } from './sprites.js'
import { escapeRadius, clock, dayTime, labels, weapons } from './rules.js'

const $ = (id) => document.getElementById(id)
const set = (id, value) => {
  const el = $(id)
  if (el.textContent !== String(value)) el.textContent = value
}
const show = (el, v) => {
  if (el.hidden === v) el.hidden = !v
}
const colors = {
  meadow: '#8fbd51',
  jungle: '#337b46',
  desert: '#ffc061',
  swamp: '#618952',
  beach: '#ffe297',
  water: '#2a91c0',
  lava: '#ff5825',
  basalt: '#574859',
}
const rarity = { mythic: '#ff384f', common: '#ffca41', rare: '#45f7ff', legendary: '#ff57fb' }
export function terrainChart(world) {
  const base = document.createElement('canvas')
  base.width = base.height = 2 * escapeRadius
  const b = base.getContext('2d')
  for (let z = -escapeRadius; z < escapeRadius; z++)
    for (let x = -escapeRadius; x < escapeRadius; x++) {
      b.fillStyle = colors[world.biome(x, z)] || colors.water
      b.fillRect(x + escapeRadius, z + escapeRadius, 1, 1)
      const slope = world.height(x, z) - world.height(x - 1, z - 1)
      b.fillStyle =
        slope > 0.3
          ? '#ffffff34'
          : slope < -0.3
            ? '#10153347'
            : world.height(x, z) < -2
              ? '#07286566'
              : '#00000000'
      b.fillRect(x + escapeRadius, z + escapeRadius, 1, 1)
    }
  return base
}
function makeMap(world) {
  const base = terrainChart(world),
    ctx = $('map').getContext('2d')
  const wreck = $('shipPin')
  wreck.innerHTML = $('shipIcon').innerHTML = sprite('boat')
  wreck.style.left = 50 + (world.wreck.x * 50) / escapeRadius + '%'
  wreck.style.top = 50 + (world.wreck.z * 50) / escapeRadius + '%'
  const chests = world.items.filter((o) => o.kind === 'chest')
  let next = 0
  return (p, battle, t) => {
    if (t < next) return
    next = t + 0.065
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.drawImage(base, 0, 0, 282, 282)
    ctx.translate(141, 141)
    ctx.scale(141 / escapeRadius, 141 / escapeRadius)
    function dot(o, r, color) {
      ctx.fillStyle = '#101322'
      ctx.fillRect(o.x - r - 1, o.z - r - 1, r * 2 + 2, r * 2 + 2)
      ctx.fillStyle = color
      ctx.fillRect(o.x - r, o.z - r, r * 2, r * 2)
    }
    for (const c of chests) if (!c.removed) dot(c, c.rarity === 'mythic' ? 6 : 3.1, rarity[c.rarity])
    ctx.fillStyle = '#fffce2'
    for (const h of battle.humans) if (h.hp > 0) ctx.fillRect(h.x - 1.4, h.z - 1.4, 2.8, 2.8)
    for (const s of battle.sharks) if (s.hp > 0) dot(s, 2.25, '#ff830a')
    const boss = battle.boss
    if (p.boat) {
      ctx.beginPath()
      for (let s = p.voyage.progress; s < p.voyage.course.length; s += 2) {
        const pt = p.voyage.course.sample(s)
        ctx.lineTo(pt.x, pt.z)
      }
      ctx.strokeStyle = '#ffe764'
      ctx.lineWidth = 6
      ctx.stroke()
    }
    for (const w of battle.waves) {
      ctx.strokeStyle = '#ffb72e'
      ctx.lineWidth = 2.2
      ctx.beginPath()
      ctx.arc(w.x, w.z, w.r, 0, 2 * Math.PI)
      ctx.stroke()
    }
    const pin = $('gorillaPin')
    show(pin, boss.hp > 0)
    if (boss.hp > 0) {
      const dx = boss.x - p.x,
        dz = boss.z - p.z
      // Displace the face from the player's arrow when they are close.
      // A leader line connects its badge to the exact location.
      const d = Math.hypot(dx, dz) || 1
      const offset = Math.max(0, 48 - d)
      const px = boss.x + (dx / d) * offset,
        pz = boss.z + (dz / d) * offset
      const fit = Math.max(1, Math.hypot(px, pz) / (escapeRadius - 21))
      const x = px / fit,
        z = pz / fit
      pin.style.left = 50 + (50 * x) / escapeRadius + '%'
      pin.style.top = 50 + (50 * z) / escapeRadius + '%'
      pin.classList.toggle('hot', boss.raging)
      ctx.beginPath()
      ctx.moveTo(boss.x, boss.z)
      ctx.lineTo(x, z)
      ctx.strokeStyle = '#411320'
      ctx.lineWidth = 6
      ctx.stroke()
      ctx.strokeStyle = '#ff7c43'
      ctx.lineWidth = 3
      ctx.stroke()
      dot(boss, 4, '#ff493a')
      ctx.beginPath()
      ctx.moveTo(p.x, p.z)
      ctx.lineTo(boss.x, boss.z)
      ctx.setLineDash([4, 7])
      ctx.lineWidth = 2.6
      ctx.strokeStyle = '#fff8bfcd'
      ctx.stroke()
      ctx.setLineDash([])
    }
    ctx.save()
    ctx.translate(p.x, p.z)
    ctx.rotate(-p.yaw)
    ctx.beginPath()
    ctx.moveTo(0, -14)
    ctx.lineTo(9, 9)
    ctx.lineTo(0, 5)
    ctx.lineTo(-9, 9)
    ctx.closePath()
    ctx.strokeStyle = '#111327'
    ctx.lineWidth = 5
    ctx.stroke()
    ctx.fillStyle = '#fff'
    ctx.fill()
    ctx.restore()
  }
}

export function createHud(p) {
  const use = document.querySelector('[data-press=use]'),
    toss = document.querySelector('[data-press=throw]')
  const flash = $('flash')
  const handIcons = ['wood', 'rock', 'berry', 'heart', 'man']
  for (const key of handIcons) document.querySelector('#hud [data-icon=' + key + ']').innerHTML = sprite(key)
  $('hud').classList.remove('vanish')
  $('resources').querySelector('[data-icon=rock]').innerHTML = sprite('stone')
  $('ironIcon').innerHTML = sprite('iron')
  $('bossFace').innerHTML = sprite('gorilla')
  $('gorillaPin').innerHTML = sprite('gorilla')
  $('radar').classList.remove('zoomed')
  const mapBtn = $('radar').querySelector('button')
  mapBtn.setAttribute('aria-expanded', 'false')
  mapBtn.setAttribute('aria-label', 'Expand map')
  $('notices').replaceChildren()
  $('radio').hidden = true
  $('hud').classList.remove('sailing', 'atDock')
  $('parts').innerHTML = Object.keys(bill)
    .map((k) => '<span>' + sprite(k) + '<strong id="supply-' + k + '"></strong></span>')
    .join('')

  let lastGate = 0
  function sail() {
    $('hud').classList.remove('atDock')
    $('hud').classList.add('sailing')
    $('hullIcon').innerHTML = sprite('boat')
    const course = p.voyage.course
    $('gateTicks').replaceChildren(
      ...course.gates.map((g) => {
        const tick = document.createElement('i')
        tick.style.left = (100 * g.s) / course.length + '%'
        return tick
      })
    )
    $('notices').replaceChildren()
    $('numbers').replaceChildren()
    $('radar').classList.remove('zoomed')
  }
  function route(dock) {
    if (p.boat) {
      const v = p.voyage
      set('hullHP', p.hull)
      set('knots', v.knots + ' kn')
      $('hullMeter').style.width = p.hull + '%'
      $('boostMeter').style.transform = 'scaleX(' + (1 - p.dashCool / boostCooldown) + ')'
      set('boostStatus', p.dashCool > 0 ? p.dashCool.toFixed(1) + 's' : 'Ready')
      $('boostStatus').classList.toggle('ready', !p.dashCool)
      if (lastGate !== v.progress && v.progress > 0) {
        for (const [i, g] of v.course.gates.entries()) {
          if (g.state && g.s > lastGate)
            $('gateTicks').children[i].className = g.state === 1 ? 'made' : 'miss'
        }
        lastGate = v.progress
      }
      set('raceLeft', Math.ceil(v.course.length - v.progress) + ' m')
      set('repairs', v.passed + ' / 6 gates')
      $('raceBar').style.width = (100 * v.progress) / v.course.length + '%'
      $('hullHP').classList.toggle('low', p.hull < 40)
      const touch = document.body.classList.contains('mobile')
      set(
        'courseHint',
        touch
          ? 'Stick to steer  •  Green gates repair + recharge'
          : 'A D   Steer    W S   Speed    Space   Boost    Gates repair + recharge'
      )
      return
    }
    $('hud').classList.toggle('atDock', dock)
    const dx = site.x - p.x,
      dz = site.z - p.z
    set('wreckRange', Math.round(Math.hypot(dx, dz)) + 'm')
    $('wreckDir').style.transform = 'rotate(' + (Math.atan2(dx, -dz) + p.yaw) + 'rad)'
    const done = shipReady(p)
    const building = !done && completeness(p) === 1
    show($('parts'), !building && !done)
    show($('shipWork'), building)
    set('wreckName', done ? 'Ready to sail' : building ? (dock ? 'Building' : 'Paused') : 'Shipwreck')
    if (building) {
      const step = Math.floor((p.buildTime * 4) / buildSeconds)
      set('workStage', ['Hull', 'Rails', 'Mast', 'Sails'][step])
      set('buildLeft', Math.ceil(buildSeconds - p.buildTime) + 's')
      $('buildBar').max = buildSeconds
      $('buildBar').value = p.buildTime
      set('dockHint', dock ? 'Stay close to build' : 'Return to resume')
      return
    }
    for (const [k, need] of Object.entries(bill)) {
      const available = p.fitted[k] + p[k]
      const el = $('supply-' + k)
      set(el.id, Math.min(need, available) + '/' + need)
      el.parentElement.classList.toggle('met', available >= need)
    }
    set('dockHint', dock ? (done ? 'Launch to escape' : 'Planks • Iron • Food') : 'Craft 2 wood → 4 planks')
  }
  let site
  $('numbers').replaceChildren()
  let until = 0,
    now = 0,
    lastBelt = '',
    radar,
    talkFrame = -1
  function radio(text, seconds, start = now) {
    set('line', text)
    until = start + seconds
    $('radio').hidden = false
  }
  function animate(text, kind) {
    const node = document.createElement('span')
    if (kind === 'gain') {
      if (p.boat) $('numbers').querySelector('.gain')?.remove()
      const existing = $('numbers').querySelectorAll('.gain')
      existing.forEach((other, i) => (other.style.translate = '0 -' + (existing.length - i) * 1.18 + 'em'))
      if (existing.length > 2) existing[0].remove()
    }
    node.className = kind
    node.textContent = text
    $('numbers').append(node)
    node.onanimationend = () => node.remove()
    setTimeout(() => node.remove(), 1650)
  }
  function hit(n) {
    animate('−' + n, 'strike')
    $('hitmark').animate(
      [
        { opacity: 1, transform: 'scale(1.35)' },
        { opacity: 0, transform: 'scale(.75)' },
      ],
      260
    )
  }
  const point = new Vector3()
  const bubbles = Array.from({ length: 3 }, () => {
    const el = document.createElement('div')
    el.className = 'callout'
    el.hidden = true
    return el
  })
  $('voices').replaceChildren(...bubbles)
  function speech(camera, battle, world, t) {
    camera.updateMatrixWorld()
    let count = 0
    for (const h of battle.humans) {
      if (h.hp <= 0) continue
      const talking = h.shout && h.shoutUntil >= t
      if (!talking && count > 0) continue
      const d = Math.hypot(h.x - p.x, h.z - p.z)
      const working = h.work && h.action !== 'eat'
      if (d > (talking ? 25 : working ? 16 : 9)) continue
      point.set(h.x, h.y + 2.35, h.z).project(camera)
      if (point.z > 1 || point.z < 0 || Math.abs(point.x) > 0.82 || point.y > 0.57 || point.y < -0.44)
        continue
      if (!talking && Math.abs(point.x) > 0.092) continue
      // Keep the speech bubble and its pointer out from under the
      // instrument panels, even when the character is near a screen edge.
      if (
        document.body.classList.contains('mobile') &&
        ((point.y > 0.07 && Math.abs(point.x) > 0.26) || (point.y > 0.38 && Math.abs(point.x) < 0.48))
      )
        continue
      let visible = true
      for (let k = 0.12; k < 1; k += 0.13)
        if (world.height(p.x + (h.x - p.x) * k, p.z + (h.z - p.z) * k) > p.y + 1.6 + (h.y + 0.5 - p.y) * k) {
          visible = false
          break
        }
      if (!visible) continue
      const el = bubbles[count++]
      el.hidden = false
      el.style.left = 50 + 50 * point.x + '%'
      el.style.top = 50 - 50 * point.y + '%'
      const message = talking
        ? h.shout
        : h.work?.recipe
          ? 'Crafting ' + labels[h.work.recipe].toLowerCase()
          : h.action === 'chop'
            ? 'Chopping timber'
            : h.action === 'open'
              ? 'Opening chest'
              : h.goal || h.state
      const health = h.hp < h.maxHp ? ' · ' + Math.ceil(h.hp) + ' HP' : ''
      if (el.dataset.msg !== h.name + message + health) {
        el.dataset.msg = h.name + message + health
        el.innerHTML =
          '<span>' + h.name + ' · ' + (h.strategy || h.personality) + health + '</span>' + message
      }
      if (count === bubbles.length) break
    }
    for (let i = count; i < bubbles.length; i++) bubbles[i].hidden = true
  }
  function update({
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
    contact,
    dock,
    daylight,
    cool,
  }) {
    now = t
    route(dock)
    speech(camera, battle, world, t)
    if (t < until && !p.boat) $('hud').classList.add('receiving')
    else $('hud').classList.remove('receiving')
    const boss = battle.boss
    $('boss').classList.toggle('enraged', !!boss.raging)
    $('rageFill').style.width = 100 * boss.rage + '%'
    const amount = Math.round(boss.rage * 100)
    $('rageMeter').setAttribute('aria-valuenow', amount)
    set('rageValue', p.boat ? 'HUNT' : boss.raging ? Math.ceil(boss.rageLeft) + 's' : amount + '%')
    const dx = boss.x - p.x,
      dz = boss.z - p.z
    set('bossTitle', boss.raging ? 'GORILLA ×' + Math.round(boss.size || 1) : 'GORILLA')
    set('distance', Math.round(Math.hypot(dx, dz)) + 'm')
    $('direction').style.transform = 'rotate(' + (Math.atan2(dx, -dz) + p.yaw) + 'rad)'
    const charged = Math.max(0, 1 - (p.dashCool || 0) / (p.boat ? boostCooldown : 1.45))
    $('dashFill').style.transform = 'scaleX(' + charged + ')'
    if (p.dashCool > 0 || $('dash').classList.contains('charging'))
      $('dash').style.setProperty('--charge', charged * 360 + 'deg')
    $('dash').classList.toggle(
      'charging',
      p.dashCool > 0 || (!p.boat && (p.exhausted || p.stamina < dashCost))
    )
    $('dashGauge').classList.toggle('waiting', p.exhausted || p.stamina < dashCost)
    const touch = document.body.classList.contains('mobile')
    if (t >= until) $('radio').hidden = true
    else if (talkFrame !== Math.floor(t * 7)) {
      talkFrame = Math.floor(t * 7)
      $('radio').querySelector('img').src =
        talkFrame % 2 ? `${import.meta.env.BASE_URL}mc.png` : `${import.meta.env.BASE_URL}mo.png`
    }
    $('hurt').style.opacity = pain
    $('vignette').style.opacity = 0.28 + 0.58 * (1 - daylight)
    set('health', Math.ceil(p.hp))
    set('energy', Math.floor(p.stamina))
    $('staminaFill').style.transform = 'scaleX(' + p.stamina / 100 + ')'
    $('stamina').classList.toggle('tired', p.exhausted || p.stamina < dashCost)
    $('stamina').setAttribute('aria-valuenow', Math.floor(p.stamina))
    $('hpFill').style.width = p.hp + '%'
    const ratio = battle.boss.hp / battle.boss.maxHp
    $('bossFill').style.width = 100 * ratio + '%'
    set('bossHp', Math.ceil(100 * ratio) + '%')
    set('alive', alive)
    set('mission', objective)
    const timer = clock(Math.max(0, Math.ceil(left)))
    set('clock', timer)
    show($('nukeLabel'), nuked)
    if (nuked && t < until) $('impactTime').lastElementChild.textContent = timer
    $('time').classList.toggle('critical', nuked && left <= 10)
    $('time').classList.toggle('danger', nuked)
    set('alert', alert)
    $('alert').classList.toggle(
      'bananaWarning',
      p.boat && boss.telegraph?.type === 'banana' && !!alert && alert.includes('DODGE')
    )
    set('sunTime', (daylight > 0.42 ? '☀ ' : '☾ ') + dayTime(phase))
    for (const k of ['wood', 'stone', 'iron', 'berries']) set(k, p[k])
    let hint = '',
      label = 'USE',
      enable = false,
      tint = '#fff2bf'
    if (dock) {
      const ready = shipReady(p)
      enable = ready || completeness(p) < 1
      hint = ready ? 'Launch ship • Start the chase' : enable ? 'Deliver supplies' : ''
      label = ready ? 'SAIL' : 'FIX'
    } else if (contact && !contact.removed) {
      if (contact.kind === 'tree') {
        hint = touch ? 'Hold attack to chop' : 'Hold LMB to chop'
        if (contact.cut) hint = ''
      } else if (contact.kind === 'ore') {
        hint =
          p.weapon === 'pickaxe' ? (contact.cut ? '' : 'Strike to mine iron') : 'Iron ore • Equip a pickaxe'
        tint = '#ffc873'
      } else {
        const chest = contact.kind === 'chest'
        hint = chest
          ? 'Open ' + contact.rarity + ' chest' + (contact.cut ? '' : '  •  Attack to break')
          : 'Pick up ' + contact.kind
        enable = true
        label = chest ? 'OPEN' : 'TAKE'
        if (chest) {
          tint = rarity[contact.rarity]
          if (contact.cut && cool > 0) hint = ''
        }
      }
    }
    if (hint && !touch && enable) hint = '[F]  ' + hint
    set('prompt', hint)
    $('prompt').style.color = tint
    if (use.getAttribute('aria-label') !== label) {
      use.setAttribute('aria-label', label)
      use.querySelector('span').textContent = label
      use.querySelector('b').innerHTML = sprite(label === 'SAIL' ? 'boat' : label === 'FIX' ? 'axe' : 'take')
    }
    show(use, enable)
    show(toss, p.weapon === 'spear')
    const key = [
      touch,
      p.owned,
      p.slots,
      p.offhand,
      p.armor,
      p.weapon,
      p.selection?.index,
      p.lit,
      p.wood,
      p.planks,
      p.stone,
      p.iron,
      p.berries,
    ].join('/')
    if (key !== lastBelt) {
      lastBelt = key
      $('belt').innerHTML = belt(p)
      const occupied = $('belt').querySelectorAll('.socket:not(.empty)').length
      $('belt').style.setProperty('--count', touch ? occupied : $('belt').childElementCount)
      $('belt').classList.toggle('crowded', occupied > 7)
      $('iron').hidden = $('ironIcon').hidden = !touch && !p.iron
    }
    $('belt').style.setProperty('--progress', Math.min(1, Math.max(0, cool / weapons[p.weapon].time)))
    radar(p, battle, t)
  }
  return {
    update,
    sail,
    radio,
    hit,
    map(world) {
      site = world.wreck
      radar = makeMap(world)
    },
    damage: (cause, n) => animate(cause + '  −' + n, 'harm'),
    heal() {
      flash.animate([{ background: '#93ff8477' }, { background: 'transparent' }], 490)
    },
    gain: (text) => animate(text, 'gain'),
    finish(cause) {
      $('hud').classList.add('vanish')
      if (cause === 'Sea escape')
        flash.animate([{ background: 'transparent' }, { background: '#ffde93aa' }], 1150)
    },
  }
}
