import nipplejs from 'nipplejs'

export function numberSlot(code) {
  return /^(?:Digit|Numpad)[1-9]$/.test(code) ? Number(code.at(-1)) - 1 : -1
}

const keys = {
  KeyM: 'map',
  KeyE: 'craft',
  KeyF: 'use',
  KeyQ: 'heal',
  KeyT: 'torch',
  Space: 'jump',
  Escape: 'back',
  KeyP: 'pause',
  KeyR: 'throw',
  KeyC: 'dash',
  KeyX: 'swap',
  KeyI: 'craft',
}
export function controls(canvas, options, action, active) {
  const input = { x: 0, z: 0, swing: false, dx: 0, dy: 0, walk: false }
  const pressed = new Set(),
    tapped = new Map()
  const stick = document.querySelector('#stick')
  let jumpTouch,
    look,
    attack,
    joystick,
    mx = 0,
    mz = 0,
    lockRequested = false
  function touchMode() {
    document.body.classList.add('mobile')
    if (joystick) return
    joystick = nipplejs.create({
      zone: stick,
      dynamicPage: true,
      mode: 'static',
      position: { left: '50%', top: '50%' },
      size: 114,
      color: '#fff',
      restOpacity: 0.84,
      threshold: 0.12,
    })
    joystick
      .on('move', (_, s) => {
        const force = Math.max(0, Math.min(1, (s.force - 0.12) / 0.8))
        mx = force * Math.cos(s.angle.radian)
        mz = force * Math.sin(s.angle.radian)
      })
      .on('end', () => {
        mx = mz = 0
      })
  }
  if (matchMedia('(pointer:coarse)').matches) touchMode()
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType === 'touch') touchMode()
    },
    { capture: true }
  )
  window.addEventListener('keydown', (e) => {
    if (
      e.defaultPrevented ||
      e.metaKey ||
      e.altKey ||
      e.ctrlKey ||
      (e.target.tagName === 'INPUT' && e.code !== 'Escape')
    )
      return
    if (e.code === 'Escape' && !active()) {
      e.preventDefault()
      if (!e.repeat) action('back')
      return
    }
    if (!active()) return
    e.preventDefault()
    pressed.add(e.code)
    if (!e.repeat) {
      if (['KeyW', 'KeyS', 'KeyD', 'KeyA'].includes(e.code)) {
        // Some browsers won't grant a lock on Escape. Retry on the next
        // movement key without consuming the player's movement or attack.
        if (!document.pointerLockElement) lock()
        if (performance.now() - (tapped.get(e.code) ?? -1000) < 240) action('dash')
        tapped.set(e.code, performance.now())
      }
      if (keys[e.code]) action(keys[e.code])
      const slot = numberSlot(e.code)
      if (slot >= 0) action('slot', slot)
    }
  })
  window.addEventListener('keyup', (e) => pressed.delete(e.code))
  window.addEventListener('wheel', (e) => {
    if (active()) action('scroll', Math.sign(e.deltaY))
  })
  canvas.addEventListener('contextmenu', (e) => e.preventDefault())
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement === canvas && !active()) {
      document.exitPointerLock()
      return
    }
    if (!document.pointerLockElement && lockRequested && active()) action('pause')
    lockRequested = document.pointerLockElement === canvas
  })
  function lock() {
    if (document.body.classList.contains('mobile')) return
    canvas.focus({ preventScroll: true })
    if (document.pointerLockElement || !canvas.requestPointerLock) return
    try {
      canvas.requestPointerLock()?.catch(() => {
        // Mouse look remains available on the focused canvas.
      })
    } catch {
      // Older implementations can reject synchronously.
    }
  }
  window.addEventListener('pointerdown', (e) => {
    if (!active()) return
    const b = e.target.closest('[data-press]')
    if (b) {
      e.preventDefault()
      const name = b.dataset.press
      if (name === 'jump') jumpTouch = e.pointerId
      if (name === 'attack') {
        input.swing = true
        attack = e.pointerId
        action('swing')
      } else action(name, Number(b.dataset.index))
      b.setPointerCapture(e.pointerId)
      if (name !== 'attack') return
    } else if (e.target !== canvas) return
    if (e.pointerType === 'mouse') {
      if (!document.pointerLockElement) lock()
      if (e.button === 0) {
        input.swing = true
        action('swing')
      }
      if (e.button === 2) action('throw')
    } else if (!look) {
      look = { id: e.pointerId, x: e.clientX, y: e.clientY }
      if (!b) canvas.setPointerCapture(e.pointerId)
    }
  })
  window.addEventListener('pointermove', (e) => {
    if (!active()) return
    let x = 0,
      y = 0
    if (
      e.pointerType === 'mouse' &&
      (document.pointerLockElement === canvas ||
        document.activeElement === canvas ||
        (e.buttons && e.target === canvas))
    ) {
      x = e.movementX * 0.0022
      y = e.movementY * 0.0022
    } else if (e.pointerId === look?.id) {
      const factor = 2.55 / Math.min(innerHeight, innerWidth)
      x = (e.clientX - look.x) * factor
      y = (e.clientY - look.y) * factor
      look.x = e.clientX
      look.y = e.clientY
    }
    input.dx += x * options.sensitivity
    input.dy += y * options.sensitivity
  })
  function lift(e) {
    if (e.pointerId === jumpTouch) jumpTouch = null
    if (e.pointerId === look?.id) look = null
    if (e.pointerId === attack || (e.pointerType === 'mouse' && e.button === 0)) {
      input.swing = false
      attack = null
    }
  }
  window.addEventListener('pointerup', lift)
  window.addEventListener('pointercancel', lift)
  window.addEventListener('blur', () => {
    if (active()) action('pause')
  })
  function reset() {
    pressed.clear()
    tapped.clear()
    look = attack = jumpTouch = null
    input.swing = false
    input.dx = input.dy = mx = mz = 0
    lockRequested = false
    if (document.pointerLockElement) document.exitPointerLock()
  }
  function read() {
    const has = (k) => +pressed.has(k)
    input.x = mx + has('KeyD') - has('KeyA')
    input.z = mz + has('KeyW') - has('KeyS')
    input.jump = pressed.has('Space') || jumpTouch != null
    input.rudder = has('ArrowRight') - has('ArrowLeft')
    input.walk = !joystick && !has('ShiftLeft') && !has('ShiftRight')
    if (pressed.has('ArrowLeft')) input.dx -= 0.04
    if (pressed.has('ArrowRight')) input.dx += 0.04
    if (pressed.has('ArrowDown')) input.dy += 0.03
    if (pressed.has('ArrowUp')) input.dy -= 0.03
    return input
  }
  return { read, lock, reset }
}
