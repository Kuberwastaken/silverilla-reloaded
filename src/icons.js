import { sprite } from './sprites.js'
// Pixel silhouettes on a shared 16-unit grid.
const paths = {
  dash: 'M1 2h3v2h2v2h2v4H6v2H4v2H1v-3h2V9h2V7H3V5H1Zm7 0h3v2h2v2h2v4h-2v2h-2v2H8v-3h2V9h2V7h-2V5H8Z',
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
const emblems = {
  github:
    'M10 4h4v1h3v1h1v1h1v2h1v6h-1v2h-1v1h-2v1h-2v-3h-1v-1h2v-1h2v-4h-1V7l-3 1h-2L8 7v3H7v4h2v1h2v1h-1v1H8v-1H7v-1H6v1h1v1h1v1h2v1H8v-1H6v-1H5v-2H4V9h1V7h1V6h1V5h3Z',
  x: 'M4 5h5l4 5 4-5h3l-6 7 6 7h-5l-5-5-4 5H3l6-7Zm3 2 9 10h1L8 7Z',
  linkedin: 'M5 5h3v3H5Zm0 5h3v9H5Zm5 0h3v1h1v-1h4v1h1v8h-3v-6h-3v6h-3Z',
}
function charm(key) {
  return `<svg viewBox="0 0 24 24" shape-rendering="crispEdges" aria-hidden="true">
 <path fill="#161021" d="M3 1h18v2h2v18h-2v2H3v-2H1V3h2Z"/>
 <path fill="#a06835" d="M3 2h18v2h1v16h-2v2H4v-2H2V4h1Z"/>
 <path fill="#f4be63" d="M3 2h7v1h3V2h7v1h1v1H3v14H2V4h1Z"/>
 <path fill="#392627" d="M4 4h16v16H4Z"/>
 <path fill="#281f2a" d="M4 10h16v2H4zm0 6h16v3H4Z"/>
 <path fill="#fff4ce" fill-rule="evenodd" d="${emblems[key]}"/>
 <path fill="#1b3422" d="M0 2h2V1h3V0h4v2H7v2H4v2H2v3H0zm15 21h2v-2h3v-2h1v-3h3v5h-2v2h-2v1h-5Z"/>
 <path fill="#62b739" d="M1 3h2V2h4V1h1v1H7v1H5v1H3v1H2v2H1zm16 20v-1h3v-2h2v-3h1v4h-2v2Z"/>
 <path fill="#cced62" d="M1 3h2V2h2v1H3v1H1zm19 17h1v1h-1v1h-2v-1h2Z"/>
 </svg>`
}
export function decorate() {
  document.querySelectorAll('[data-network]').forEach((el) => (el.innerHTML = charm(el.dataset.network)))

  document
    .querySelectorAll('[data-icon]')
    .forEach((b) => (b.innerHTML = sprite(b.dataset.icon) || icon(b.dataset.icon)))
}
