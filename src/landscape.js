// Orientation is a layout constraint, independent of how the browser reports
// touch, keyboard or pointer support. The same query guards first paint.
const upright = matchMedia('(orientation: portrait)')
export const portrait = () => upright.matches || window.innerHeight >= window.innerWidth

export function watchLandscape(onPortrait) {
  const button = document.querySelector('#turnScreen')
  const message = document.querySelector('#turnHelp')
  const nativeLock = typeof screen.orientation?.lock === 'function'
  const canEnter =
    typeof document.documentElement.requestFullscreen === 'function' && document.fullscreenEnabled
  let pending = false
  let blocked = portrait()

  function check() {
    const next = portrait()
    if (next && !blocked) onPortrait()
    blocked = next
  }

  async function request(fromGesture = true) {
    if (!nativeLock || pending) return
    pending = true
    button.disabled = true
    try {
      // Some browsers require entering fullscreen from a tap before locking.
      if (fromGesture && !document.fullscreenElement && canEnter)
        await document.documentElement.requestFullscreen()
      await screen.orientation.lock('landscape')
    } catch {
      // A rejected lock must never open the game in portrait.
      if (fromGesture || !canEnter) {
        message.textContent = 'Turn your device sideways. Check rotation lock if the screen stays upright.'
        button.hidden = true
      }
    } finally {
      pending = false
      button.disabled = false
      check()
    }
  }

  button.hidden = !nativeLock
  button.addEventListener('click', () => request())
  if (upright.addEventListener) upright.addEventListener('change', check)
  else upright.addListener(check)
  window.addEventListener('resize', check)
  window.addEventListener('pageshow', check)
  document.addEventListener('visibilitychange', check)
  screen.orientation?.addEventListener?.('change', check)
  document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement && document.body.classList.contains('mobile')) request()
    check()
  })
  // Standalone mobile windows may accept a lock without a fullscreen tap.
  if (blocked && document.body.classList.contains('mobile')) request(false)
  return request
}
