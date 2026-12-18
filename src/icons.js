// Pixel silhouettes on a shared 16-unit grid.
const paths = {
  play: 'M3 1h2v1h2v1h2v1h2v1h2v1h2v4h-2v1h-2v1H9v1H7v1H5v1H3Z',
  book: 'M0 2h6v1h1v11H6v-1H0ZM9 3h1V2h6v11h-6v1H9ZM1 4v1h4V4ZM1 7v1h4V7ZM11 4v1h4V4ZM11 7v1h4V7Z',
  cup: 'M3 1h10v2h3v5h-2v1h-2v1h-2v3h3v2H3v-2h3v-3H4V9H2V8H0V3h3ZM2 5v2h2V5Zm10 0v2h2V5ZM5 3v4h1V4h4V3Z',
  gear: 'M6 0h4v2h2V1h2v1h1v2h-1v2h2v4h-2v2h1v2h-1v1h-2v-1h-2v2H6v-2H4v1H2v-1H1v-2h1v-2H0V6h2V4H1V2h1V1h2v1h2ZM6 5v1H5v4h1v1h4v-1h1V6h-1V5Z',
  sound:
    'M0 5h3V4h1V3h1V2h1V1h2v14H6v-1H5v-1H4v-1H3v-1H0ZM10 5h1v1h1v4h-1v1h-1Zm2-3h1v1h1v2h1v6h-1v2h-1v1h-1v-3h1V5h-1Z',
  mute: 'M0 5h3V4h1V3h1V2h1V1h2v14H6v-1H5v-1H4v-1H3v-1H0ZM10 5h2v2h2V5h2v2h-2v2h2v2h-2V9h-2v2h-2V9h2V7h-2Z',
  full: 'M1 1h5v2H3v3H1Zm9 0h5v5h-2V3h-3ZM1 10h2v3h3v2H1Zm12 0h2v5h-5v-2h3Z',
  dice: 'M2 1h12v1h1v12h-1v1H2v-1H1V2h1ZM4 4v2h2V4Zm6 0v2h2V4ZM7 7v2h2V7Zm-3 3v2h2v-2Zm6 0v2h2v-2Z',
  shuffle:
    'M0 3h4v1h2v2H4V5H0Zm0 8h4V9h2V7h2V5h2V3h2V1h1v1h1v1h1v2h-1v1h-1v1h-1V5h-1v2H9v2H7v2H5v2H0Zm9-2h2v2h1V9h1v1h1v1h1v2h-1v1h-1v1h-1v-2h-2v-2H9Z',
  pause: 'M3 2h4v12H3Zm6 0h4v12H9Z',
  heart: 'M1 3h1V2h4v1h1v1h2V3h1V2h4v1h1v1h1v5h-2v2h-2v2h-2v2H6v-2H4v-2H2V9H0V4h1Zm2 1v2h2V4Z',
  man: 'M5 1h6v6H5ZM3 8h10v1h2v6H1V9h2Z',
  rock: 'M1 7h2V4h2V3h6v1h2v2h1v3h1v4H1ZM4 7v2h2V7h3V5H6v2Z',
  wood: 'M1 10h2V8h2V6h2V4h2V2h4v1h2v4h-2v2h-2v2H9v2H7v2H2v-1H1ZM3 11v2h2v-2Z',
  berry: 'M8 5V2h2V1h4v2h-2v1H9v2h4v2h2v5h-2v2H9v-2H7v2H3v-2H1V8h2V6h4V4H3V2H2V1h4v1h1v3ZM4 8v2h2V8Z',
  sword:
    'M15 1v4h-1v1h-1v1h-1v1h-1v1h-1v1H9v1h1v2H8v-1H6v1H5v1H4v1H1v-3h1v-1h1v-1h1V8H3V6h2v1h1V6h1V5h1V4h1V3h1V2h1V1Z',
  axe: 'M5 2h1V1h5v1h2v2h2v5h-1v2h-2V9h-2V7H8v2H7v2H5v2H4v2H1v-3h2v-2h2V8h1V6h2V4H5Z',
  spear: 'M15 0v6h-2v1h-3v2H8v2H6v2H4v2H1v-3h2v-2h2V8h2V6h2V3h1V1h3V0Z',
  jump: 'M7 1h2v2h2v2h2v2h2v2h-5v6H6V9H1V7h2V5h2V3h2Z',
  boat: 'M1 10h14v2h-2v2H3v-2H1ZM7 1h2v8H2V7h2V5h2V3h1Zm3 2h1v2h2v2h1v2h-4Z',
  hammer: 'M3 4h2V2h6v2h2v2h2v3h-2v2h-2V9H9V7H7v2H5v2H3v2H1v-3h1V8h2V6H3Z',
  close: 'M2 2h3v2h2v2h2V4h2V2h3v3h-2v2h-2v2h2v2h2v3h-3v-2H9v-2H7v2H5v2H2v-3h2V9h2V7H4V5H2Z',
}
export const icon = (name) =>
  `<svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" fill-rule="evenodd"><path d="${paths[name]}"/></svg>`
export function decorate() {
  document.querySelectorAll('[data-icon]').forEach((b) => (b.innerHTML = icon(b.dataset.icon)))
  // Hand-lettered stepped stone capitals, with stacked shadow & chipped highlights.
  const shapes = {
    S: [17, 'M2 0H17V5H6V8H15V9H17V20H15V22H0V17H11V14H2V13H0V2H2Z'],
    I: [6, 'M0 0H6V22H0Z'],
    L: [15, 'M0 0H6V17H15V22H0Z'],
    V: [18, 'M0 0H6V12H7V16H11V12H12V0H18V13H17V17H15V20H13V22H5V20H3V17H1V13H0Z'],
    E: [15, 'M0 0H15V5H6V8H14V13H6V17H15V22H0Z'],
    R: [17, 'M0 0H15V2H17V11H15V13H13V14H15V16H17V22H10V17H9V15H6V22H0ZM6 5V10H11V5Z'],
    A: [18, 'M0 5H1V2H3V0H15V2H17V5H18V22H12V16H6V22H0ZM6 5V11H12V5Z'],
  }
  let x = 2
  const letters = Array.from('SILVERILLA', (l) => {
    const [w, d] = shapes[l],
      pos = x
    x += w + 1.35
    return `<path transform="translate(${pos} 2)" d="${d}" fill-rule="evenodd"/>`
  }).join('')
  document.querySelector('#wordmark').innerHTML =
    `<svg viewBox="0 0 ${x + 1} 29" preserveAspectRatio="none"><defs><linearGradient id="sun" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".54" stop-color="#fff9df"/><stop offset=".54" stop-color="#f5dfbc"/><stop offset="1" stop-color="#ffcf8a"/></linearGradient><g id="caps">${letters}</g></defs><g stroke="#111327" stroke-width="3.4" fill="#151121"><use href="#caps" y="3"/><use href="#caps" y="1.5"/><use href="#caps"/></g><use href="#caps" y="2" fill="#914340"/><use href="#caps" y="1" fill="#cc8155"/><use href="#caps" fill="url(#sun)"/></svg>`
}
