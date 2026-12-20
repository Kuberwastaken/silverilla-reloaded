import { takePicker, takes, surfaces } from './foley.js'
import { samples } from './samples.js'
export function soundSystem(options) {
  // Reuse the same unlocked media element on touch browsers. Stream the
  // current score rather than retaining four fully decoded PCM buffers.
  const tracks = {
    menu: [`${import.meta.env.BASE_URL}game-menu.mp3`, 0.55],
    island: [`${import.meta.env.BASE_URL}game-island.mp3`, 0.39],
    chase: [`${import.meta.env.BASE_URL}game-chase.mp3`, 0.68],
    end: [`${import.meta.env.BASE_URL}game-end.mp3`, 0.55],
  }
  const music = new Audio(tracks.menu[0])
  let ctx,
    master,
    noise,
    clips,
    musicGain,
    current = 'menu',
    paused = false,
    output
  const asset = fetch(`${import.meta.env.BASE_URL}island-fx.mp3`)
    .then((r) => r.arrayBuffer())
    .catch(() => null)
  const next = takePicker()
  const pick = (key) => next(key, takes[key])
  const vary = (center, amount = 0.1) => center * (1 + amount * (Math.random() * 2 - 1))
  let foot = 1,
    lastVoice = -1,
    breaths = 0
  const lastImpact = new Map()
  function exertion(volume) {
    if (ctx.currentTime - lastVoice < 0.65) return
    lastVoice = ctx.currentTime
    sound(pick('effort'), vary(volume, 0.22), vary(0.96))
  }
  const layers = {}
  function sound(name, volume, rate = 1, loop = false, delay = 0) {
    if (!clips) return
    const [offset, length] = samples[name]
    const s = ctx.createBufferSource(),
      gain = ctx.createGain()
    s.buffer = clips
    gain.gain.value = volume
    s.playbackRate.value = rate
    s.connect(gain).connect(loop ? master : output)
    if (loop) {
      s.loop = true
      s.loopStart = offset
      s.loopEnd = offset + length
      layers[name] = gain.gain
      s.start(0, offset)
    } else s.start(ctx.currentTime + delay, offset, length)
  }
  function ambience(light = 0, coast = 0, active = false) {
    for (const [name, gain] of Object.entries(layers)) {
      const volume =
        name === 'surf'
          ? 0.034 + 0.23 * coast
          : name === 'night'
            ? 0.12 * (1 - light)
            : 0.048 * light * (1 - coast)
      gain.setTargetAtTime(active ? volume : 0, ctx.currentTime, 0.35)
    }
  }
  music.loop = true
  function levels() {
    const volume = options.mute || !current ? 0 : options.music * tracks[current][1]
    if (musicGain) musicGain.gain.setTargetAtTime(volume, ctx.currentTime, 0.025)
    else music.volume = volume
    music.muted = options.mute || !options.music
    if (master) master.gain.value = options.mute ? 0 : options.effects * 0.65
  }
  function unlock() {
    if (!ctx) {
      const Context = window.AudioContext || window.webkitAudioContext
      if (!Context) return
      ctx = new Context()
      master = ctx.createGain()
      musicGain = ctx.createGain()
      musicGain.gain.value = 0
      music.volume = 1
      ctx.createMediaElementSource(music).connect(musicGain).connect(ctx.destination)
      const compressor = ctx.createDynamicsCompressor()
      master.connect(compressor).connect(ctx.destination)
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
      const channel = noise.getChannelData(0)
      for (let i = 0; i < channel.length; i++) channel[i] = 2 * Math.random() - 1
      asset
        .then((bytes) => (bytes ? ctx.decodeAudioData(bytes) : null))
        .then((bank) => {
          clips = bank
          for (const name of ['surf', 'night', 'jungle']) sound(name, 0, 1, true)
        })
        .catch(() => {})
      output = master
      levels()
    }
    if (ctx.state === 'suspended') ctx.resume()
    play()
  }
  function play() {
    if (current && ctx && music.paused && !document.hidden && !paused) music.play().catch(() => {})
  }
  function pauseMusic(value) {
    paused = value
    if (paused) music.pause()
    else play()
  }
  function track(name) {
    if (name === current) return
    music.pause()
    current = name
    if (name) music.src = tracks[name][0]
    levels()
    play()
  }
  function tone(type, hz, to, duration, amp, delay = 0) {
    const t = ctx.currentTime + delay
    const gain = ctx.createGain()
    let src, filter
    if (type === 'noise') {
      src = ctx.createBufferSource()
      src.buffer = noise
      filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      src.connect(filter)
    } else {
      src = ctx.createOscillator()
      src.type = type
    }
    const node = filter || src
    node.frequency.setValueAtTime(hz, t)
    node.frequency.exponentialRampToValueAtTime(to, t + duration)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.linearRampToValueAtTime(amp, t + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    node.connect(gain).connect(output)
    src.start(t)
    src.stop(t + duration + 0.01)
  }
  function fx(type, v = 1, pan = 0, terrain = 'meadow', pace = 0) {
    if (!ctx || options.mute || !options.effects || v < 0.025) return
    if (type === 'step' || type === 'land') {
      foot = -foot
      pan = foot * 0.135
    }
    // Pack and crowd impacts can arrive in the same simulation step.
    if (['throw', 'damage', 'hit', 'slam', 'tremor', 'splash', 'chop'].includes(type)) {
      if (ctx.currentTime - (lastImpact.get(type) ?? -1) < 0.068) return
      lastImpact.set(type, ctx.currentTime)
    }
    output = master
    if (pan && ctx.createStereoPanner) {
      const stereo = ctx.createStereoPanner()
      stereo.pan.value = pan
      stereo.connect(master)
      output = stereo
    }
    const rumble = (d, p = 1) => {
      tone('noise', 700, 70, d, v * p)
      tone('sine', 126, 32, d * 0.85, v * 0.7 * p)
    }
    const notes = (list, dt = 0.074) => list.forEach((n, i) => tone('square', n, n, 0.19, v * 0.13, i * dt))
    switch (type) {
      case 'click':
        notes([392, 587])
        break
      case 'loot':
        notes([554, 830, 1108])
        break
      case 'award':
        notes([392, 493, 587, 784, 1174], 0.09)
        break
      case 'slot':
        sound('chopF', v * 0.3, vary(1.73))
        break
      case 'recipe':
        sound('chest', v * 0.15, vary(1.83))
        sound('chopB', v * 0.25, vary(1.65))
        break
      case 'bind':
        sound('chopF', v * 0.65, vary(1.47, 0.18))
        sound('mine', v * 0.42, vary(1.65, 0.16), false, 0.023)
        break
      case 'craft': {
        const metal = terrain === 'ironSword' || terrain === 'chestplate'
        const stone = ['pickaxe', 'axe', 'stoneSword', 'spear'].includes(terrain)
        sound(pick('cloth'), 0.21 * v, 1.42)
        sound('chopF', 0.51 * v, vary(1.24), false, 0.024)
        sound(stone ? 'mine' : 'chopB', 0.47 * v, vary(1.41), false, 0.104)
        sound(
          metal ? pick('metal') : stone ? 'chopF' : 'chopD',
          0.54 * v,
          vary(metal ? 1.18 : 1.65),
          false,
          0.23
        )
        tone('triangle', 620, 870, 0.125, v * 0.109, 0.29)
        break
      }
      case 'voice':
        tone('triangle', 280 + Math.random() * 100, 180, 0.075, 0.37 * v)
        break
      case 'leap':
        sound(pick('cloth'), 0.29 * v, vary(1.1))
        if (Math.random() < 0.82) exertion(v * 0.65)
        break
      case 'grunt':
        exertion(v * 0.83)
        break
      case 'dash':
        sound(pick('cloth'), 0.36 * v, vary(0.93))
        sound(pick('swings'), 0.19 * v, vary(0.77))
        if (Math.random() < 0.38) exertion(0.32 * v)
        break
      case 'blade':
        sound(pick('metal'), 0.64 * v, vary(1, 0.17))
        break
      case 'timber':
      case 'chest':
      case 'mine':
        sound(type, v * 0.7, 0.91 + Math.random() * 0.16)
        break
      case 'throw':
      case 'swing':
        sound(pick('swings'), vary(v * 0.52, 0.2), vary(0.99, 0.2))
        break
      case 'hit':
        sound(pick('hit'), vary(v * 0.9, 0.15), vary(0.91, 0.17))
        if (Math.random() < 0.21) exertion(0.32 * v)
        rumble(0.16, 0.7)
        break
      case 'chop':
        sound(pick('chop'), vary(v * 0.71, 0.13), vary(0.95, 0.14))
        rumble(0.13, 0.4)
        break
      case 'damage':
      case 'bite':
        rumble(0.34)
        sound(pick('hurt'), vary(0.61 * v), vary(0.96))
        lastVoice = ctx.currentTime
        break
      case 'boom':
        sound('boom', 0.83 * v, 0.85)
        rumble(1.9, 1.4)
        break
      case 'slam':
      case 'tremor':
      case 'jump':
      case 'charge':
        sound('slam', v * 1.14, 0.68 + Math.random() * 0.32)
        rumble(0.72)
        if (type === 'charge') sound('snarl', 0.68 * v, 0.9)
        break
      case 'roar':
      case 'rage':
        sound('roar', 0.84 * v, type === 'rage' ? 0.57 : 0.74 + Math.random() * 0.1)
        sound(type === 'rage' ? 'rage' : 'snarl', v * 0.72, 0.86)
        rumble(1.25, 0.65)
        break
      case 'embers':
        tone('noise', 1800, 80, 0.14, 0.085 * v)
        break
      case 'winded':
        sound('pant', v * 0.49, vary(0.96))
        break
      case 'heart':
        tone('sine', 94, 42, 0.23, 0.46 * v)
        tone('sine', 83, 39, 0.26, 0.38 * v, 0.18)
        break
      case 'splash':
        sound(pick('wet'), vary(v * 0.34), vary(0.95, 0.19))
        if (v > 0.7 || Math.random() < 0.24) sound('splash', v * 0.32, vary(1, 0.23))
        break
      case 'land':
      case 'step': {
        const landing = type === 'land'
        const surface = surfaces[terrain] || 'dirt'
        const base = surface === 'leaves' || surface === 'sand' || surface === 'wet' ? 0.32 : 0.48
        const speed = vary((landing ? 0.81 : 0.94) + 0.13 * pace, 0.11)
        sound(pick(surface), vary(v * base, 0.19), speed)
        if (surface !== 'dirt' && (landing || Math.random() < 0.55))
          sound(pick('dirt'), v * (landing ? 0.45 : 0.19), vary(0.86))
        if (landing || Math.random() < 0.22 + 0.3 * pace) sound(pick('cloth'), v * 0.091, vary(1.12, 0.16))
        if (landing) rumble(0.2, 0.34)
        if (pace > 0.75 && ++breaths > 19 && ctx.currentTime - lastVoice > 3) {
          if (Math.random() < 0.6) sound('pant', 0.082, vary(0.93))
          breaths = 0
        }
        break
      }
      case 'tick':
        tone('square', 880, 880, 0.09, 0.18 * v)
        break
      case 'banana':
        notes([660, 988, 1320], 0.085)
        sound(pick('swings'), v * 0.46, 0.72, false, 0.34)
        break
      case 'alarm':
        for (let i = 0; i < 3; i++) tone('sawtooth', 220, 552, 0.71, v * 0.24, i * 0.74)
        break
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      music?.pause()
      ctx?.suspend()
    } else if (ctx) unlock()
  })
  return { track, pauseMusic, fx, levels, unlock, ambience }
}
