import { sprite } from './sprites.js'
import { clock, dayTime, weapons } from './rules.js'
import './hud.css'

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
const rarity = { common: '#ffca41', rare: '#45f7ff', legendary: '#ff57fb' }
function makeMap(world) {
  const base = document.createElement('canvas')
  const ctx = $('map').getContext('2d')
  base.width = base.height = 228
  const b = base.getContext('2d')
  for (let z = -114; z < 114; z++)
    for (let x = -114; x < 114; x++) {
      b.fillStyle = colors[world.biome(x, z)] || colors.water
      b.fillRect(x + 114, z + 114, 1, 1)
      const slope = world.height(x, z) - world.height(x - 1, z - 1)
      b.fillStyle =
        slope > 0.3
          ? '#ffffff34'
          : slope < -0.3
            ? '#10153347'
            : world.height(x, z) < -2
              ? '#07286566'
              : '#00000000'
      b.fillRect(x + 114, z + 114, 1, 1)
    }
  const chests = world.items.filter((o) => o.kind === 'chest')
  let next = 0
  return (p, battle, t) => {
    if (t < next) return
    next = t + 0.065
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.drawImage(base, 0, 0, 282, 282)
    ctx.translate(141, 141)
    ctx.scale(1.23, 1.23)
    function dot(o, r, color) {
      ctx.fillStyle = '#101322'
      ctx.fillRect(o.x - r - 1, o.z - r - 1, r * 2 + 2, r * 2 + 2)
      ctx.fillStyle = color
      ctx.fillRect(o.x - r, o.z - r, r * 2, r * 2)
    }
    for (const c of chests) if (!c.removed) dot(c, 2.6, rarity[c.rarity])
    ctx.fillStyle = '#fffce2'
    for (const h of battle.humans) if (h.hp > 0) ctx.fillRect(h.x - 1.4, h.z - 1.4, 2.8, 2.8)
    for (const s of battle.sharks) if (s.hp > 0) dot(s, 2.25, '#ff830a')
    const boss = battle.boss
    if (boss.hp > 0) {
      ctx.fillStyle = '#ff39277e'
      ctx.beginPath()
      ctx.arc(boss.x, boss.z, 11 + 3 * Math.sin(t * 5), 0, Math.PI * 2)
      ctx.fill()
      dot(boss, 6, '#ff2a28')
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
  $('bossFace').innerHTML = sprite('gorilla')
  $('notices').replaceChildren()
  $('radio').hidden = true
  $('numbers').replaceChildren()
  let until = 0,
    now = 0,
    lastBelt = '',
    radar,
    talkFrame = -1
  function radio(text, seconds) {
    set('line', text)
    until = now + seconds
    $('radio').hidden = false
  }
  function animate(text, kind) {
    const node = document.createElement('span')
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
  function update({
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
    canLaunch,
    daylight,
    cool,
  }) {
    now = t
    const touch = document.body.classList.contains('mobile')
    if (t >= until) $('radio').hidden = true
    else if (talkFrame !== Math.floor(t * 7)) {
      talkFrame = Math.floor(t * 7)
      $('radio').querySelector('img').src = talkFrame % 2 ? '/mc.png' : '/mo.png'
    }
    $('hurt').style.opacity = pain
    $('vignette').style.opacity = 0.28 + 0.58 * (1 - daylight)
    set('health', Math.ceil(p.hp))
    $('hpFill').style.width = p.hp + '%'
    const ratio = battle.boss.hp / battle.boss.maxHp
    $('bossFill').style.width = 100 * ratio + '%'
    set('bossHp', Math.ceil(100 * ratio) + '%')
    set('alive', alive)
    set('mission', objective)
    set('time', clock(Math.max(0, Math.ceil(left))))
    $('time').classList.toggle('danger', nuked)
    set('alert', alert)
    set('sunTime', (daylight > 0.42 ? '☀ ' : '☾ ') + dayTime(phase))
    for (const k of ['wood', 'stone', 'berries']) set(k, p[k])
    let hint = '',
      label = 'USE',
      enable = false,
      tint = '#fff2bf'
    if (canLaunch) {
      hint = 'Launch boat'
      enable = true
      label = 'SAIL'
    } else if (contact && !contact.removed) {
      if (contact.kind === 'tree') {
        hint = touch ? 'Hold attack to chop' : 'Hold LMB to chop'
        if (contact.cut) hint += '  ' + Math.round((contact.cut / 6) * 100) + '%'
      } else {
        const chest = contact.kind === 'chest'
        hint = chest ? 'Open ' + contact.rarity + ' chest' : 'Pick up ' + contact.kind
        enable = true
        label = chest ? 'OPEN' : 'TAKE'
        if (chest) tint = rarity[contact.rarity]
      }
    }
    if (!touch && enable) hint = '[F]  ' + hint
    set('prompt', hint)
    $('prompt').style.color = tint
    use.textContent = label
    show(use, enable)
    show(toss, p.weapon === 'spear')
    const key = p.owned.join(',') + p.weapon + p.lit
    if (key !== lastBelt) {
      lastBelt = key
      let number = 0
      $('belt').innerHTML = [...p.owned.filter((k) => weapons[k]), ...p.owned.filter((k) => !weapons[k])]
        .map((k) => {
          const tool = weapons[k]
          const index = number
          const hotkey = tool ? ++number : k === 'torch' ? 'T' : 'F'
          const act = tool ? 'slot' : k === 'torch' ? 'torch' : 'use'
          const selected = k === p.weapon ? ' selected' : k === 'torch' && p.lit ? ' lit' : ''
          return (
            '<button class="slot' +
            selected +
            '" data-press="' +
            act +
            '" data-index="' +
            index +
            '" aria-label="' +
            k +
            '">' +
            sprite(k) +
            '<small>' +
            hotkey +
            '</small></button>'
          )
        })
        .join('')
    }
    $('belt').style.setProperty('--progress', Math.min(1, Math.max(0, cool / weapons[p.weapon].time)))
    radar(p, battle, t)
  }
  return {
    update,
    radio,
    hit,
    map(world) {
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
