// Effects are synthesized locally. The two legacy tracks play only outside runs.
export function soundSystem(options) {
  const menu = new Audio('/game-menu.mp3'),
    end = new Audio('/game-end.mp3')
  let ctx,
    master,
    noise,
    roar,
    music = menu,
    output
  menu.loop = end.loop = true
  function levels() {
    menu.volume = end.volume = options.mute ? 0 : options.music * 0.55
    if (master) master.gain.value = options.mute ? 0 : options.effects * 0.65
  }
  function unlock() {
    if (!ctx) {
      const Context = window.AudioContext || window.webkitAudioContext
      if (!Context) return
      ctx = new Context()
      master = ctx.createGain()
      const compressor = ctx.createDynamicsCompressor()
      master.connect(compressor).connect(ctx.destination)
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
      const channel = noise.getChannelData(0)
      for (let i = 0; i < channel.length; i++) channel[i] = 2 * Math.random() - 1
      // Synthesize a two-register call with a noisy, beating throat and
      // a second, breathier falling note, then reuse the sample for each roar.
      const sampleRate = 24000
      roar = ctx.createBuffer(1, 1.67 * sampleRate, sampleRate)
      const call = roar.getChannelData(0)
      let phase = 0,
        wind = 0,
        noiseFloor = 0
      for (let i = 0; i < call.length; i++) {
        const t = i / sampleRate
        const amp = Math.min(1, t * 14) * Math.max(0, 1 - t / 1.67) ** 0.55
        const tremor = 1 + 0.21 * Math.sin(117 * t) + 0.14 * Math.sin(153 * t)
        const pitch =
          53 +
          51 * Math.sin(Math.PI * Math.min(1, t * 1.26)) ** 0.7 +
          9 * Math.sin(19 * t) +
          5 * Math.sin(33 * t)
        wind = 0.69 * wind + 0.31 * channel[i]
        noiseFloor = 0.91 * noiseFloor + 0.09 * wind
        phase += (Math.PI * 2 * (pitch + 21 * noiseFloor)) / sampleRate
        const rasp =
          Math.sin(phase) +
          0.51 * Math.sin(2.012 * phase) +
          0.37 * Math.sin(3.025 * phase) +
          0.34 * Math.sin(phase * 0.483)
        const pulse = Math.tanh(rasp * 1.3 + 0.67 * wind)
        call[i] = amp * tremor * (0.46 * pulse + 1.03 * noiseFloor + 0.23 * wind)
      }
      output = master
      levels()
    }
    if (ctx.state === 'suspended') ctx.resume()
    if (music?.paused) music.play().catch(() => {})
  }
  function track(name) {
    const next = name === 'menu' ? menu : name === 'end' ? end : null
    if (music !== next) {
      music?.pause()
      music = next
      if (music && ctx) {
        music.currentTime = 0
        music.play().catch(() => {})
      }
    }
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
  function fx(type, v = 1, pan = 0) {
    if (!ctx || options.mute || !options.effects || v < 0.025) return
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
      case 'craft':
        tone('noise', 6200, 300, 0.2, 0.45 * v)
        notes([330, 659, 988])
        break
      case 'swing':
      case 'throw':
        tone('noise', 2300, 270, 0.22, v * 0.3)
        break
      case 'hit':
      case 'chop':
        rumble(0.16)
        tone('triangle', 480, 85, 0.12, v * 0.5)
        break
      case 'damage':
      case 'bite':
        rumble(0.33)
        tone('sawtooth', 130, 48, 0.23, v * 0.33)
        break
      case 'boom':
        rumble(1.9, 2)
        tone('noise', 3600, 120, 1.8, v, 0.15)
        break
      case 'slam':
      case 'jump':
      case 'charge':
        rumble(0.72)
        break
      case 'roar': {
        const src = ctx.createBufferSource(),
          gain = ctx.createGain()
        gain.gain.value = v * 0.93
        src.buffer = roar
        src.playbackRate.value = 0.91 + 0.14 * Math.random()
        src.connect(gain).connect(output)
        src.start()
        rumble(1.25, 0.65)
        break
      }
      case 'embers':
        tone('noise', 1800, 80, 0.14, 0.085 * v)
        break
      case 'cricket':
        for (let i = 0; i < 5; i++) tone('sine', 3550, 3710, 0.064, 0.024 * v, i * 0.09)
        break
      case 'heart':
        tone('sine', 94, 42, 0.23, 0.46 * v)
        tone('sine', 83, 39, 0.26, 0.38 * v, 0.18)
        break
      case 'splash':
        tone('noise', 1800, 800, 0.51, v * 0.48)
        break
      case 'step':
        tone('noise', 840, 91, 0.12, v * 0.24)
        break
      case 'tick':
        tone('square', 880, 880, 0.09, 0.18 * v)
        break
      case 'alarm':
        for (let i = 0; i < 3; i++) tone('sawtooth', 220, 552, 0.71, v * 0.24, i * 0.74)
        break
      case 'birds':
        for (let i = 0; i < 3; i++) tone('sine', 1270 + i * 135, 2360, 0.12, 0.065 * v, i * 0.174)
        break
      case 'wave':
        tone('noise', 650, 1120, 1.96, 0.081 * v)
        break
    }
  }
  document.addEventListener('pointerdown', unlock, { once: true })
  document.addEventListener('keydown', unlock, { once: true })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      music?.pause()
      ctx?.suspend()
    } else if (ctx) unlock()
  })
  return { track, fx, levels, unlock }
}
