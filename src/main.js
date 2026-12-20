import { portrait, watchLandscape } from './landscape.js'
import { terrainChart } from './hud.js'
import { jungle } from './jungle.js'
import { decorate, icon } from './icons.js'
import { createEngine } from './engine.js'
import { soundSystem } from './audio.js'
import { controls, numberSlot } from './input.js'
import { runGame } from './game.js'
import { routeForSeed, routeNames } from './seaRoutes.js'
import { inventory } from './inventory.js'
import { showCredits, awardFeed } from './rewards.js'
import { awards, clock } from './rules.js'

const $ = (s) => document.querySelector(s)
const overlay = $('#overlay'),
  panel = $('.panel'),
  canvas = $('#view')
const storage = {
  read(key, otherwise) {
    try {
      return JSON.parse(localStorage.getItem('silverilla.' + key)) ?? otherwise
    } catch {
      return otherwise
    }
  },
  save(key, value) {
    try {
      localStorage.setItem('silverilla.' + key, JSON.stringify(value))
    } catch {}
  },
}
const touch = () => document.body.classList.contains('mobile')
const randomSeed = () => Math.floor(100000 + Math.random() * 900000)
const params = new URLSearchParams(location.search)
let seed = params.has('seed') ? Number(params.get('seed')) >>> 0 : randomSeed()
const settings = {
  quality: 'Auto',
  shadows: !matchMedia('(pointer:coarse)').matches,
  music: 0.56,
  effects: 0.72,
  mute: false,
  motion: true,
  fov: 74,
  sensitivity: 1,
  ...storage.read('settings', {}),
}
const trophies = storage.read('trophies', [])
const records = storage.read('records', {})
let mode = 'menu',
  modal = '',
  game,
  engine,
  last = 0
const active = () => mode === 'play' && !game?.ending && !portrait()
const audio = soundSystem(settings)
const input = controls(canvas, settings, action, active)
const lockLandscape = watchLandscape(() => {
  input.reset()
  if (mode === 'play') pause()
})
decorate()
jungle()
const unlocks = awardFeed(trophies, audio)
let soundStarted = false
function showSound() {
  const muted = !soundStarted || settings.mute
  const btn = $('[data-go=sound]')
  btn.title = muted ? 'Unmute sound' : 'Mute sound'
  btn.setAttribute('aria-label', btn.title)
  btn.setAttribute('aria-pressed', String(!muted))
  btn.querySelector('b').innerHTML = icon(muted ? 'mute' : 'sound')
}
function enableSound() {
  audio.unlock()
  if (!soundStarted) {
    soundStarted = true
    showSound()
  }
}
function save() {
  storage.save('settings', settings)
  audio.levels()
  showSound()
}
save()
function notice(message) {
  const target = $('#notices')
  const child = document.createElement('div')
  child.textContent = message
  if (target.childElementCount >= 2) target.firstChild.remove()
  target.append(child)
  setTimeout(() => child.remove(), 2300)
}
function award(key) {
  if (trophies.includes(key)) return
  trophies.push(key)
  storage.save('trophies', trophies)
  unlocks.push(key)
}
function setMode(next) {
  mode = next
  audio.pauseMusic(next === 'paused' || next === 'craft')
  document.body.dataset.mode = next
  if (next !== 'play') {
    input.reset()
    audio.ambience()
  }
  if (next === 'play' || next === 'menu') close()
}
function close() {
  overlay.hidden = true
  overlay.classList.remove('watch')
  modal = ''
  panel.replaceChildren()
}
function sheet(id, title, body, dismiss = true) {
  modal = id
  panel.dataset.sheet = id
  panel.innerHTML =
    '<header><h2 id="title">' +
    title +
    '</h2>' +
    (dismiss ? '<button data-go="back" aria-label="Close">' + icon('close') + '</button>' : '') +
    '</header>' +
    body
  overlay.hidden = false
  panel.scrollTop = 0
}
function button(id, title, main = false) {
  return '<button data-go="' + id + '" class="action' + (main ? ' primary' : '') + '">' + title + '</button>'
}
const regions = {
  meadow: 'Meadow',
  beach: 'Beach',
  desert: 'Dunes',
  jungle: 'Jungle',
  basalt: 'Volcanic ridge',
  swamp: 'Swamp',
}
function showMenu(newSeed) {
  if (newSeed !== undefined) seed = newSeed
  $('#seed').textContent = seed
  unlocks.reset()
  engine.preview(seed, !!game)
  $('#coastName').textContent = regions[engine.island.region]
  game = null
  setMode('menu')
  audio.track('menu')
}
const lines = [
  'I TRAPPED OVER 100 MEN IN A REMOTE ISLAND WITH THIS SILVERBACK GORILLA TO SEE WHO WOULD WIN!',
  'EVERY SINGLE SURVIVOR GETS 1 MILLION DOLLARS... or a brand new Tesla!',
  'BEAT THE GORILLA OR FIX THE SHIP AND ESCAPE. WAIT… WHO TURNED THE VOLCANO ON?!',
]
const readRate = 30
const revealAt = lines[0].indexOf('THIS') / readRate
let shot = 0,
  shotTime = 0,
  spoken = 0,
  face = ''
const frames = {
  closed: `${import.meta.env.BASE_URL}mc.png`,
  open: `${import.meta.env.BASE_URL}mo.png`,
  tongue: `${import.meta.env.BASE_URL}to.png`,
}
function portraitFrame(next) {
  if (face === next) return
  face = next
  $('#portrait').src = frames[next]
  $('#portrait').dataset.expression = next
}
function start(fresh) {
  if (portrait()) return
  if (touch()) lockLandscape()
  if (fresh) seed = randomSeed()
  close()
  setMode('intro')
  audio.track('')
  if (game || fresh) engine.preview(seed, true)
  game = null
  $('#intro').hidden = false
  $('#introSeed').textContent = seed + ' • ' + regions[engine.island.region]
  $('#notices').replaceChildren()
  shot = shotTime = spoken = 0
  setLine()
}
function setLine() {
  $('#speech').textContent = ''
  portraitFrame('closed')
  $('[data-go=advance]').textContent = shot === 2 ? 'Drop in ▸' : 'Next ▸'
}
function advance() {
  if (mode !== 'intro') return
  if (shot === 2) return drop()
  if (shot === 0) audio.fx('award', 0.72)
  shot++
  shotTime = spoken = 0
  setLine()
}
function briefing(dt) {
  shotTime += dt
  const reveal = shot === 0 && shotTime >= revealAt
  if (reveal && shotTime - dt < revealAt) audio.fx('roar', 0.59)
  engine.briefing(
    dt,
    shot === 2 ? 2 : reveal ? 1 : 0,
    reveal ? shotTime - revealAt : shotTime + (shot === 1 ? 5 : 0)
  )
  const text = lines[shot]
  const count = Math.min(text.length, Math.floor(shotTime * readRate))
  if (count !== spoken) {
    if (Math.floor(count / 3) !== Math.floor(spoken / 3)) audio.fx('voice', 0.4)
    spoken = count
    $('#speech').textContent = text.slice(0, count)
    portraitFrame(Math.floor(shotTime * 7) % 2 ? 'open' : 'closed')
  }
  const rest = shotTime - text.length / readRate
  if (rest > 0) portraitFrame(shot === 2 ? 'tongue' : 'closed')
  if (rest > (shot === 2 ? 1.55 : 1.65)) advance()
}
$('#intro').addEventListener('click', (e) => {
  if (e.target.closest('button')) return
  if (spoken < lines[shot].length) shotTime = lines[shot].length / readRate + 0.05
  else advance()
})
function drop() {
  if (portrait()) return
  $('#intro').hidden = true

  audio.track('island')
  unlocks.reset()
  game = runGame(engine, seed, settings, audio, { notice, award, touch, over, unlocks, death }, !!game)
  resume()
}
function pause() {
  if (!game || game.ending) return
  setMode('paused')
  sheet(
    'pause',
    'Paused',
    `<small>${regions[game.region]} • Seed ${seed}</small>
    ${button('resume', 'Resume', true)}
    ${button('settings', 'Settings')}
    ${button('guide', 'How to play')}
    ${button('quit', 'Leave island')}`
  )
}
function resume() {
  if (portrait()) return
  setMode('play')
  input.lock()
  last = performance.now()
}
function death(cause) {
  input.reset()
  $('#death').hidden = false
  $('#cause').textContent = cause
  $('#notices').replaceChildren()
}
function over({ win, cause, t, p, alive, boss, follow }) {
  $('#death').hidden = true
  overlay.classList.toggle('watch', follow)
  setMode('end')
  audio.track('end')
  const key = cause === 'Sea escape' ? 'escape' : 'fight'
  const record = win && (!records[key] || t < records[key])
  if (record) {
    records[key] = t
    storage.save('records', records)
  }
  sheet(
    'end',
    win ? (cause === 'Sea escape' ? 'Escaped!' : 'Gorilla down!') : 'Game over',
    `
    <small>Island seed ${seed}${record ? '  ★  Personal best' : ''}</small>
    <p>${win ? (cause === 'Sea escape' ? 'You made it past the sharks. The camera crew didn’t.' : 'The other 99 men will never hear the end of this.') : 'Eliminated by <strong>' + cause.toLowerCase() + '</strong>'}</p>
    <div class="stats">
      <div class="row">Survived <strong>${clock(t)}</strong></div>
      <div class="row">Gorilla HP <strong>${Math.ceil((boss.hp / boss.maxHp) * 100)}%</strong></div>
      <div class="row">Your damage <strong>${p.damage}</strong></div>
      ${p.voyage ? '<div class="row">Gates <strong>' + p.voyage.passed + '/6</strong></div><div class="row">Hull <strong>' + p.hull + '</strong></div>' : ''}
      <div class="row">Men left <strong>${cause === 'Nuclear blast' ? 0 : alive - (p.hp <= 0 ? 1 : 0)}</strong></div>
    </div>
    ${button('new', 'New island', true)}${button('play', 'Retry this seed')}${button('home', 'Main menu')}`,
    false
  )
}
function settingsSheet() {
  const slider = (id, label, min, max, step) =>
    `<label>${label} <input type="range" name="${id}" min="${min}" max="${max}" step="${step}" value="${settings[id]}"></label>`
  const toggle = (id, label) =>
    `<label>${label}<input type="checkbox" name="${id}" ${settings[id] ? 'checked' : ''}></label>`
  sheet(
    'settings',
    'Settings',
    `<div class="controls">
    <label>Graphics <select name="quality">${['Auto', 'Low', 'Medium', 'High'].map((q) => '<option ' + (settings.quality === q ? 'selected' : '') + '>' + q + '</option>').join('')}</select></label>
    ${toggle('shadows', 'Cast shadows')}${toggle('motion', 'Head bob & shake')}
    ${slider('fov', 'Field of view', 62, 96, 1)}
    ${slider('sensitivity', 'Look sensitivity', 0.35, 2.1, 0.05)}
    ${slider('effects', 'Sound effects', 0, 1, 0.02)}
    ${slider('music', 'Music', 0, 1, 0.02)}
    ${toggle('mute', 'Mute all')}
  </div>${button('back', 'Done', true)}`
  )
}
panel.addEventListener('input', (e) => {
  if (modal !== 'settings') return
  const el = e.target
  settings[el.name] = el.type === 'range' ? Number(el.value) : el.type === 'checkbox' ? el.checked : el.value
  save()
  if (['shadows', 'quality'].includes(el.name)) engine.resize()
})
function guide() {
  const list = touch()
    ? [
        ['Left stick', 'Move • push fully to sprint'],
        ['Drag right side', 'Look around'],
        ['Hold crossed swords', 'Attack or chop'],
        ['Backpack', 'Inventory and crafting'],
        ['Fruit', 'Heal'],
        ['Up arrow', 'Jump • hold to climb'],
        ['Chevrons', 'Dash'],
      ]
    : [
        ['WASD / Shift', 'Move / sprint'],
        ['Mouse / Space', 'Look / jump'],
        ['Hold left click', 'Attack or chop'],
        ['F', 'Take, repair or launch'],
        ['E / Q / T', 'Craft / heal / torch'],
        ['Right click', 'Throw spear'],
        ['1–9 / Wheel', 'Hotbar / cycle tools'],
        ['X', 'Swap hands or toggle torch'],
        ['C / Double tap WASD', 'Dash'],
        ['Esc / P', 'Pause'],
      ]
  sheet(
    'guide',
    'How to play',
    `<p>You’re one of 100 men. <strong>Kill the gorilla</strong> together or <strong>escape by boat</strong> before the nuke lands.</p>
    <div class="guide">${list.map(([a, b]) => '<div class="row"><strong>' + a + '</strong><span>' + b + '</span></div>').join('')}</div>
    <p>Open chests or smash them. Swing a pickaxe at orange ore for iron. Use Recipes and take the result. Drag slots to rearrange them. Tap the lower slot by your portrait, then tap a spare weapon. </p><p>Follow the gold ship marker. Bring <strong>36 planks, 3 iron and 3 food</strong>. At the wreck, use F or FIX to install whatever you have. Craft 4 planks from 2 wood in your inventory. After the last delivery, stay within reach for 8 seconds to build. Step away to pause, then return to finish and launch.</p><p>Steer with A/D or the stick. Dodge sharks and boulders. On Banana Strait, change lanes when the gorilla throws a giant banana. Sail through green gates to repair your hull and recharge boost. Space or the dash button gives a burst of speed.</p>
    <p>Move uphill and hold jump to scramble. Sheer rock needs a detour. Keep your distance to avoid drawing the gorilla into a fight. Its rage meter turns red as it grows to four times its size. Jump over the outer shockwaves. Watch for stray spears and falling lava. Eat wild food to heal 30 HP. A torch lights the night.</p>
    <p>Tap the map or press M to expand it. Follow the face to the gorilla. White dots are contestants and orange dots are sharks. Chest colors indicate <strong>common</strong>, <span style="color:cyan">rare</span> <span style="color:#ff97fb">legendary</span> and <span style="color:#ff6974">mythic</span> loot. Follow the pink beacons for enchanted weapons.</p>
    ${button('back', 'Got it', true)}`
  )
}
function book() {
  const best = (label, key) =>
    records[key] ? '<div class="row">' + label + '<strong>' + clock(records[key]) + '</strong></div>' : ''

  sheet(
    'awards',
    'Achievements',
    `<small>${trophies.length} / ${Object.keys(awards).length} unlocked</small>` +
      best('Fastest escape', 'escape') +
      best('Fastest gorilla defeat', 'fight') +
      Object.entries(awards)
        .map(([key, [name, desc]]) => {
          const earned = trophies.includes(key)
          return (
            '<div class="row ' +
            (earned ? '' : 'dim') +
            '"><div>' +
            name +
            '<span>' +
            desc +
            '</span></div>' +
            unlocks.art(key) +
            '</div>'
          )
        })
        .join('')
  )
}
function crafting() {
  if (!game || game.ending || game.p.boat) return
  setMode('craft')
  sheet('craft', 'Inventory', '', false)
  inventory(panel, game, resume, audio)
}
function changeSeed() {
  const w = engine.island
  const trials = [
    ['Dunes', 0],
    ['Jungle', 1],
    ['Volcanic ridge', 2],
    ['Meadow', 4],
    ['Beach', 7],
    ['Swamp', 18],
  ]
  sheet(
    'seed',
    'Island seed',
    `
 <div class="chartDetails"><div id="chart"></div>
 <div><small>Landing site</small><h3>${regions[w.region]}</h3>
 <p>${w.lakes.length} lake${w.lakes.length === 1 ? '' : 's'} · ${w.rivers.length} river${w.rivers.length === 1 ? '' : 's'}${w.fall ? ' · Falls' : ''}</p>
 <p>White marks your start. Gold marks the wreck.<br>Escape route • ${routeNames[routeForSeed(seed)]}</p></div></div>
 <form><input inputmode="numeric" type="text" pattern="[0-9]{1,10}" maxlength="10" value="${seed}" required aria-label="Island seed"><button class="action primary">Load island</button></form>
 <small>Try a different landing</small>
 <div class="landings">${trials.map(([name, id]) => '<button data-go="preset" data-value="' + id + '">' + name + ' · ' + id + '</button>').join('')}</div>`
  )
  const map = terrainChart(w),
    c = map.getContext('2d')
  for (const [o, hue] of [
    [w.spawn, '#fff'],
    [w.wreck, '#ffe532'],
  ]) {
    const x = o.x + map.width * 0.5,
      y = o.z + map.height * 0.5
    c.fillStyle = '#120d22'
    c.fillRect(x - 14, y - 14, 28, 28)
    c.fillStyle = hue
    c.fillRect(x - 9, y - 9, 18, 18)
  }
  $('#chart').append(map)
  $('form').onsubmit = (e) => {
    e.preventDefault()
    const next = Number($('form input').value)
    if (next > 4294967295) return notice('Choose a number up to 4294967295')
    showMenu(next)
  }
  $('form input').select()
}
function toggleMap() {
  if (!active()) return
  const open = $('#radar').classList.toggle('zoomed')
  const button = $('[data-go=map]')
  button.setAttribute('aria-expanded', String(open))
  button.setAttribute('aria-label', open ? 'Shrink map' : 'Expand map')
}
function action(name, value) {
  if (portrait()) return
  if (name === 'map') return toggleMap()
  if (name === 'back') {
    if (mode === 'intro') {
      $('#intro').hidden = true
      return showMenu()
    }
    if (mode === 'play') return pause()
    if (modal === 'end') return
    if (modal === 'craft' || modal === 'pause') return resume()
    if (mode === 'paused') return pause()
    return close()
  }
  if (name === 'pause') return pause()
  if (name === 'craft') return crafting()
  if (active()) game.interact(name, value)
}
const handlers = {
  map: toggleMap,
  guide,
  skip: drop,
  skipDeath: () => game?.skip(),
  advance,
  craft: crafting,
  settings: settingsSheet,
  awards: book,
  progress: book,
  credits: () => showCredits(sheet),
  pause,
  resume,
  seed: changeSeed,
  preset: (el) => showMenu(Number(el.dataset.value)),
  play: () => start(false),
  new: () => start(true),
  home: () => showMenu(),
  shuffle: () => showMenu(randomSeed()),
  quit: () =>
    sheet('quit', 'Leave the run?', button('resume', 'Keep playing', true) + button('home', 'Leave island')),
  sound: () => {
    settings.mute = soundStarted ? !settings.mute : false
    save()
    enableSound()
  },
  full: async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else {
        await document.documentElement.requestFullscreen()
      }
    } catch {
      notice('Full screen unavailable in this browser')
    }
  },
  back: () => action('back'),
}
document.addEventListener('click', (e) => {
  if (portrait() || e.target.closest('#rotate')) return
  const el = e.target.closest('[data-go]')
  if (el?.dataset.go !== 'sound' && !soundStarted) enableSound()
  if (!el) {
    if (e.target === overlay) action('back')
    return
  }
  if (el.dataset.go !== 'sound') audio.fx('click', 0.46)
  handlers[el.dataset.go]?.(el)
})
document.addEventListener('keydown', (e) => {
  if (portrait()) return
  if (!$('#death').hidden && ['Space', 'Escape', 'Enter'].includes(e.code)) {
    e.preventDefault()
    game.skip()
    return
  }
  if (mode === 'intro' && ['Enter', 'Space'].includes(e.code) && !e.repeat) {
    e.preventDefault()
    advance()
    return
  }
  if (modal === 'craft' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && numberSlot(e.code) >= 0) {
    e.preventDefault()
    panel
      .querySelector('.inventoryShell')
      ?.dispatchEvent(new CustomEvent('slot', { detail: numberSlot(e.code) }))
    return
  }
  if (['KeyE', 'KeyI'].includes(e.code) && modal === 'craft' && !e.repeat && !e.defaultPrevented) {
    e.preventDefault()
    resume()
  }
  if (e.code === 'Enter' && mode === 'menu' && !modal && e.target === document.body) {
    enableSound()
    start(false)
  }
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'play') pause()
})
if (!document.documentElement.requestFullscreen) $('.fullscreen').hidden = true
function frame(now) {
  const raw = (now - last) * 0.001
  const dt = Math.min(0.1, Math.max(0, raw))
  last = now
  if (!document.hidden && !portrait()) {
    unlocks.tick(dt, mode)
    if (mode === 'menu') engine.spectator(dt)
    else if (mode === 'intro') briefing(Math.min(0.22, Math.max(0, raw)))
    else if (mode === 'play') game.tick(dt, input.read())
    else if (mode === 'end') game?.followBattle(dt)
    if (mode === 'menu' || mode === 'play') engine.adjust(raw)
  }
  if (!$('#loading').classList.contains('done')) {
    $('#loading').classList.add('done')
    setTimeout(() => ($('#loading').hidden = true), 270)
  }
  requestAnimationFrame(frame)
}
function boot() {
  try {
    engine = createEngine(canvas, settings)
    showMenu(seed)
    if (!portrait()) engine.spectator(0)
    $('#loadMessage').textContent = 'Island ' + seed + ' ready'
    $('#loading').classList.add('live')
    setTimeout(() => {
      last = performance.now()
      requestAnimationFrame(frame)
    }, 480)
  } catch (error) {
    $('#loadMessage').dataset.failed = 'true'
    $('#loadMessage').textContent = 'Could not start 3D • Check WebGL 2'
    $('#retry').hidden = false
    console.error(error)
  }
}
$('#loadMessage').textContent = 'Growing island ' + seed + '…'
requestAnimationFrame(() => requestAnimationFrame(boot))
