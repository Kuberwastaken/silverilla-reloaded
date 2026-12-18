// Small, unfiltered tiles share the same bark and leaf palette as the island.
function texture(width, height, draw) {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  const ctx = c.getContext('2d')
  const block = (x, y, w, h, color) => {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
  }
  draw(block)
  return 'url("' + c.toDataURL() + '")'
}
function timber(block) {
  const colors = ['#b46331', '#884724', '#67321d', '#79361d', '#4d231b', '#c5793f']
  for (const [row, color] of [1, 3, 2, 1].entries()) {
    const y = row * 19
    block(0, y, 128, 19, colors[color])
    block(0, y, 128, 1, '#da8749')
    block(0, y + 16, 128, 2, '#502319')
    block(0, y + 18, 128, 1, '#2e1720')
    for (let j = 0; j < 24; j++) {
      const x = (97 * j + 41 * row) % 128
      const yy = y + 2 + ((j * 11 + row * 3) % 13)
      block(x, yy, 3 + ((j * 7) % 21), 1, j % 3 ? '#401b2138' : '#ffb7512e')
      if (j % 4 === 0) block(x + 6, yy + 1, 10, 1, '#34142148')
    }
    const knot = 12 + ((row * 39) % 97)
    block(knot, y + 8, 10, 3, '#471d1f')
    block(knot + 2, y + 7, 5, 5, '#471d1f')
    block(knot + 2, y + 9, 5, 1, '#9f4727')
    block(knot - 4, y + 12, 8, 1, '#db7844')
    block(knot + 6, y + 6, 15, 1, '#53221b')
  }
}
function canopy(block) {
  const palette = {
    k: '#101921',
    d: '#143e2c',
    g: '#21783d',
    l: '#69b630',
    s: '#c5e957',
    y: '#ffe67a',
    r: '#ec4430',
    p: '#ff9250',
    v: '#624020',
  }
  function pix(x, y, key) {
    block(x, y, 1, 1, palette[key])
  }
  function leaf(x, y, dx, dy, n, w) {
    for (let pass = 1; pass >= 0; pass--)
      for (let i = 0; i <= n; i++) {
        const t = i / n,
          half = Math.max(0, Math.round(w * Math.sin(t * Math.PI)) - (i % 5 === 3 ? 1 : 0)) + pass
        const px = x + dx * t,
          py = y + dy * t + (t * t - 0.48 * t) * 4
        for (let j = -half; j <= half; j++)
          pix(
            Math.round(px - (j * dy) / n),
            Math.round(py + (j * dx) / n),
            pass ? 'k' : j === 0 ? 's' : j < 0 ? 'l' : j < half ? 'g' : 'd'
          )
      }
  }
  // Hanging liana with alternating leaves
  for (let y = 13; y < 44; y++) {
    const x = 14 + Math.round(Math.sin(y * 0.31) * 1.3)
    block(x - 1, y, 3, 1, palette.k)
    pix(x, y, 'g')
  }
  for (let y = 23; y < 41; y += 7) leaf(14, y, y % 2 ? 4 : -5, 4, 7, 1)
  leaf(14, 14, 10, -12, 15, 3)
  leaf(14, 13, 20, -6, 20, 4)
  leaf(14, 14, -9, -11, 16, 4)
  leaf(14, 14, 13, 7, 13, 3)
  leaf(13, 14, -11, 10, 15, 4)
  leaf(14, 14, -6, 17, 17, 3)
  leaf(17, 13, 24, 2, 22, 3)
  for (let p = 0; p < 5; p++) {
    const t = (p * 2 * Math.PI) / 5
    const x = 13 + Math.round(Math.sin(t) * 4),
      y = 13 + Math.round(Math.cos(t) * 4)
    block(x - 2, y - 2, 5, 5, palette.k)
    block(x - 1, y - 2, 3, 4, palette.r)
    block(x - 2, y - 1, 4, 3, palette.r)
    block(x - 1, y - 1, 2, 1, palette.p)
  }
  block(11, 11, 5, 5, '#b82e23')
  block(12, 11, 3, 3, '#ffd140')
  pix(12, 11, 'y')
}
export function jungle() {
  const s = document.documentElement.style
  s.setProperty('--bark', texture(128, 76, timber))
  s.setProperty('--canopy', texture(44, 49, canopy))
}
