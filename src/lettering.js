// Draw the title on an integer grid. Each row is a hand-cut silhouette.
// Ink, chipped enamel, stepped highlights and underside shadows are separate passes.
const glyphs = {
  S: [
    '.######',
    '#######',
    '##...##',
    '##.....',
    '######.',
    '.######',
    '.....##',
    '##...##',
    '#######',
    '######.',
  ],
  I: ['####', '####', '.##.', '.##.', '.##.', '.##.', '.##.', '.##.', '####', '####'],
  L: ['##....', '##....', '##....', '##....', '##....', '##....', '##....', '##..##', '######', '######'],
  V: [
    '##...##',
    '##...##',
    '##...##',
    '##...##',
    '##...##',
    '##...##',
    '.##.##.',
    '.#####.',
    '..###..',
    '..###..',
  ],
  E: [
    '#######',
    '#######',
    '##...##',
    '##.....',
    '######.',
    '######.',
    '##.....',
    '##...##',
    '#######',
    '#######',
  ],
  R: [
    '######.',
    '#######',
    '##...##',
    '##...##',
    '#######',
    '######.',
    '##.##..',
    '##..##.',
    '##...##',
    '##...##',
  ],
  A: [
    '..###..',
    '.#####.',
    '###.###',
    '##...##',
    '##...##',
    '#######',
    '#######',
    '##...##',
    '##...##',
    '##...##',
  ],
  O: [
    '.#####.',
    '#######',
    '##...##',
    '##...##',
    '##...##',
    '##...##',
    '##...##',
    '##...##',
    '#######',
    '.#####.',
  ],
  D: [
    '#####..',
    '######.',
    '##..###',
    '##...##',
    '##...##',
    '##...##',
    '##...##',
    '##..###',
    '######.',
    '#####..',
  ],
}
const ink = '#181021'
const fruit = [
  '..............kkk...',
  '.............kgwk...',
  '.............kgokk..',
  '............kyygyk..',
  '...........kywwygk..',
  '..........kywwyyyyk.',
  '.........kywwyygwgk.',
  '.......kkywyyggywgk.',
  '....kkkywyyggywyogk.',
  '.kkkywwyyggywwyygk..',
  'koyyyyygggywwyygok..',
  'kboggggogywyyygok...',
  '.kkkkkkgywyyggok....',
  '.....kkyyyggook.....',
  '....kogggookkk......',
  '....kbkkkkk.........',
  '.....k..............',
]
const leaf = [
  '......kk.....',
  '...kkkggkk...',
  '.kkhhlggggkk.',
  'khhlglggkgdgk',
  '.klgkggdk.kk.',
  'kggk.ggdkk...',
  'kk..kgdkk....',
  '....kdk......',
  '....kk.......',
]
function stamp(ctx, rows, palette, x, y, flip = false) {
  rows.forEach((line, j) =>
    [...line].forEach((p, i) => {
      if (p == '.') return
      ctx.fillStyle = palette[p]
      ctx.fillRect(x + (flip ? line.length - 1 - i : i), y + j, 1, 1)
    })
  )
}
const bananaColors = { k: ink, w: '#fffcc2', y: '#ffe130', g: '#f6a620', o: '#c6681c', b: '#88402a' }
function row(c, text, left, top, size, slant, red) {
  let pen = 0
  const coords = []
  for (let i = 0; i < text.length; i++) {
    const g = glyphs[text[i]],
      dy = red ? [1, 0, -1, 0, -1, 0, 0, 1][i] : [2, 1, 0, -1, -2, -2, -1, 0, 1, 2][i]
    g.forEach((line, j) =>
      [...line].forEach((p, u) => {
        if (p !== '#') return
        for (let yy = 0; yy < size; yy++)
          for (let xx = 0; xx < size; xx++) {
            const v = j * size + yy
            coords.push([pen + size * u + xx + Math.floor((size * 10 - v) * slant), dy + v, v])
          }
      })
    )
    pen += size * g[0].length + 2
  }
  const paint = (color, x, y, w = 1, h = 1) => {
    c.fillStyle = color
    c.fillRect(x + left, y + top, w, h)
  }
  const layer = (offset, r, color) => {
    for (const [x, y] of coords) paint(color, x - r, y + offset - r, 2 * r + 1, 2 * r + 1)
  }
  layer(4, 2, ink)
  layer(2, 2, ink)
  layer(0, 2, ink)
  layer(3, 0, red ? '#7e2130' : '#7a4b39')
  layer(2, 0, red ? '#bf2a2b' : '#b67949')
  const occupied = new Set(coords.map(([x, y]) => x + 512 * y))
  const colors = red
    ? ['#fff3ad', '#ffab46', '#ff6b24', '#f63c29', '#bb1c30']
    : ['#fffef2', '#fff4c7', '#ffe595', '#f3bb6d', '#d68d47']
  for (const [x, y, v] of coords) {
    const id = x + 512 * y
    let shade = !occupied.has(id - 512)
      ? 0
      : !occupied.has(id + 512)
        ? 4
        : !occupied.has(id - 1)
          ? 1
          : !occupied.has(id + 1)
            ? 3
            : v < size * 5
              ? 1
              : v < size * 8
                ? 2
                : 3
    if ((x * 31 + y * 59) % 103 === 0) shade = Math.min(4, shade + 1)
    paint(colors[shade], x, y)
  }
}
export function lettering() {
  const canvas = document.createElement('canvas')
  canvas.width = 208
  canvas.height = 66
  const c = canvas.getContext('2d')
  const green = { k: ink, h: '#def569', l: '#9ed63d', g: '#49ab40', d: '#247040' }
  for (const flip of [false, true]) {
    stamp(c, leaf, green, flip ? 184 : 8, 2, flip)
    stamp(c, leaf, green, flip ? 172 : 20, 0, !flip)
  }
  row(c, 'SILVERILLA', 4, 7, 3, 0, false)
  row(c, 'RELOADED', 39, 39, 2, 0.24, true)
  stamp(c, fruit, bananaColors, 16, 43)
  stamp(c, fruit, bananaColors, 170, 43, true)
  stamp(c, leaf, green, 2, 38, true)
  stamp(c, leaf, green, 191, 38)
  for (const [x, y] of [
    [15, 14],
    [69, 9],
    [99, 17],
    [121, 6],
    [157, 32],
    [184, 13],
  ]) {
    stamp(c, ['kk..', '.kk.', '..k.', '.k..'], { k: '#b1754b' }, x, y)
  }
  for (const [x, y] of [
    [32, 6],
    [143, 35],
    [104, 57],
  ]) {
    stamp(c, ['..k..', '..w..', 'kwwwk', '..w..', '..k..'], { k: '#ffec7f', w: '#ffffff' }, x, y)
  }
  for (const el of document.querySelectorAll('.mark')) {
    const out = canvas.cloneNode()
    out.getContext('2d').drawImage(canvas, 0, 0)
    el.replaceChildren(out)
  }
  for (const el of document.querySelectorAll('.banana')) {
    const out = document.createElement('canvas')
    out.width = 20
    out.height = 17
    stamp(out.getContext('2d'), fruit, bananaColors, 0, 0)
    el.append(out)
  }
}
