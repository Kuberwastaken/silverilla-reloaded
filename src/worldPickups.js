// Original low-resolution reliefs. Equal-colour horizontal runs share a face,
// and only the exposed contour is extruded into sides.
const icons = {
  apple: {
    unit: 0.043,
    depth: 0.175,
    colors: {
      k: 0x492020,
      b: 0x793c24,
      m: 0x975531,
      l: 0x369440,
      h: 0x9cd846,
      r: 0x9c1930,
      s: 0xdb202e,
      t: 0xff4b38,
      p: 0xffb375,
      w: 0xfff4ce,
    },
    rows: [
      '....kk.......',
      '....kmk..kkk.',
      '.....kbkkhlk.',
      '.....kbkllk..',
      '..kkk.k.kkk..',
      '.kpttkbkttsk.',
      'ktwpttttttssk',
      'kpwttttttsssk',
      'kptttssssssrk',
      'ktssssssssrrk',
      '.ksssssssrrk.',
      '.kssssssrrrk.',
      '..krsrrsrrk..',
      '...kk..kkk...',
    ],
  },
  stick: {
    unit: 0.038,
    depth: 0.13,
    colors: {
      k: 0x48221a,
      b: 0x824221,
      c: 0xbb652b,
      g: 0xe09242,
      s: 0xffcc79,
      w: 0xffecb3,
      l: 0x589b2d,
      h: 0xb5e050,
    },
    rows: [
      '...........kkk',
      '..........kswk',
      '.........kgcbk',
      '.........kcbk.',
      '......kkkgcbk.',
      '....kkhlkcbk..',
      '....klhkgcbk..',
      '.....kbscbk...',
      '.....kgcbk....',
      '....kscbk.....',
      '...kgcbk......',
      '..kgcbk.......',
      '.kgcbk........',
      'kscbk.........',
      'kwbk..........',
      '.kk...........',
    ],
  },
  rock: {
    unit: 0.048,
    depth: 0.219,
    colors: { k: 0x31374d, b: 0x505970, d: 0x6e7790, g: 0x929db1, s: 0xc4cedb, w: 0xfdf5e4 },
    rows: [
      '.....kkkkk...',
      '...kkwwsssk..',
      '..kwsssgggsk.',
      '.kssggggddgk.',
      '.ksggggdbdddk',
      'ksgggdgddbbdk',
      'kggdddgdgbbbk',
      '.kdddbbbbbdk.',
      '..kbbbdkbkk..',
      '...kkkkkk....',
    ],
  },
  berry: {
    unit: 0.044,
    depth: 0.175,
    colors: {
      k: 0x431338,
      b: 0x93213b,
      r: 0xe92844,
      s: 0xff5965,
      w: 0xffe1ba,
      l: 0x357330,
      h: 0x9bdb3b,
      g: 0x65b631,
      t: 0x7a3d22,
    },
    rows: [
      '........tt....',
      '..ll...tt.lll.',
      '..lhgl.t.lhgl.',
      '...lggltlgll..',
      '....llltll....',
      '..kkkkkk.kkk..',
      '.kssrrrkkssrk.',
      'kswwsrrkswsrrk',
      'ksrsrrbkrrrrbk',
      'krrrrbbrkbbbk.',
      '.kbbbkssrkkk..',
      '..kkkswsrrk...',
      '....krrrbbk...',
      '.....kbbbk....',
      '......kkk.....',
    ],
  },
  mushroom: {
    unit: 0.045,
    depth: 0.18,
    colors: { k: 0x572032, b: 0xa32b30, r: 0xed3d2f, s: 0xff7950, w: 0xfff4be, c: 0xf2bb75, d: 0xba6e40 },
    rows: [
      '.....kkkk....',
      '...kksssrk...',
      '..kswwsrrrk..',
      '.kswwsrrwwrk.',
      '.kssrrsrwrrk.',
      'ksrrwwrrrbbbk',
      'krrrwwrbbbbbk',
      '.kbbbbbbbcbk.',
      '..kccddcckk..',
      '...kkccdk....',
      '....kwcck....',
      '....kwwcdk...',
      '...kwwwcck...',
      '...kcccdkk...',
      '....kkkk.....',
    ],
  },
}

export function isPickup(kind) {
  return Object.hasOwn(icons, kind)
}

export function carvePickup(kind, { quad, geometry }) {
  const { rows, unit, depth, colors } = icons[kind]
  const h = rows.length,
    w = rows[0].length,
    z = depth / 2
  const solid = (x, y) => rows[y]?.[x] && rows[y][x] !== '.'
  const point = (x, y, d) => [(x - w / 2) * unit, (h / 2 - y) * unit, d]
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!solid(x, y)) continue
      const tone = colors[rows[y][x]]
      if (rows[y][x] !== rows[y][x - 1]) {
        let right = x + 1
        while (rows[y][right] === rows[y][x]) right++
        quad(point(x, y, z), point(x, y + 1, z), point(right, y + 1, z), point(right, y, z), tone, 1.27)
        quad(point(right, y, -z), point(right, y + 1, -z), point(x, y + 1, -z), point(x, y, -z), tone, 1.27)
      }
      const side = rows[y][x] === 'k' ? colors.b : tone
      if (!solid(x - 1, y))
        quad(point(x, y, -z), point(x, y + 1, -z), point(x, y + 1, z), point(x, y, z), side, 0.89)
      if (!solid(x + 1, y))
        quad(
          point(x + 1, y, z),
          point(x + 1, y + 1, z),
          point(x + 1, y + 1, -z),
          point(x + 1, y, -z),
          side,
          1.04
        )
      if (!solid(x, y - 1))
        quad(point(x, y, -z), point(x, y, z), point(x + 1, y, z), point(x + 1, y, -z), side, 1.35)
      if (!solid(x, y + 1))
        quad(
          point(x, y + 1, z),
          point(x, y + 1, -z),
          point(x + 1, y + 1, -z),
          point(x + 1, y + 1, z),
          side,
          0.63
        )
    }
  return geometry()
}

// Six hand-chiselled faces meet on a clipped bevel. Mineral veins dip into
// dark recesses so exposed iron catches the light from a different angle.
export function carveOre({ quad, geometry }) {
  const rock = [0x515968, 0x636776, 0x767783, 0x666d7e, 0x5e6571, 0x777b84]
  const metal = [0xffde9c, 0xeb995c, 0xca7444, 0xffc478, 0xffedc0]
  const veins = [
    [1, 6],
    [2, 6],
    [2, 7],
    [3, 7],
    [3, 8],
    [3, 2],
    [4, 2],
    [4, 3],
    [5, 3],
    [5, 4],
    [6, 4],
    [6, 5],
    [8, 6],
    [8, 7],
    [9, 7],
    [10, 7],
    [9, 8],
    [9, 2],
    [10, 2],
    [9, 3],
    [6, 1],
    [1, 3],
  ]
  const noise = (x, y, f) => Math.abs(Math.floor(Math.sin(x * 11 + y * 59 + f * 127) * 45671))
  for (let face = 0; face < 5; face++) {
    const h = face === 4 ? 12 : 10
    const cells = new Int8Array(12 * h)
    for (const [a, b] of veins) {
      const x = face % 2 ? 11 - a : a
      const y = (face === 1 || face === 2 ? h - 1 - b : b) + (face === 4 ? 1 : 0)
      cells[y * 12 + x] = 1 + (noise(x, y, face) % 5)
    }
    const sample = (x, y) => (x < 0 || x >= 12 || y < 0 || y >= h ? 0 : cells[y * 12 + x])
    function point(i, j) {
      const u = i - 6,
        v = j - h / 2
      const edgeU = Math.abs(u) === 6,
        edgeV = Math.abs(v) === h / 2
      const n = sample(i - 1, j - 1) + sample(i - 1, j) + sample(i, j - 1) + sample(i, j)
      const inset = edgeU || edgeV ? 0.073 : n ? 0.074 : (noise(i, j, face) % 5) * 0.004
      const x = u * 0.128 - (edgeU ? Math.sign(u) * 0.073 : 0)
      const y = v * 0.128 - (edgeV ? Math.sign(v) * 0.073 : 0)
      const z = 0.768 - inset
      if (face === 4) return [x, 0.515 + 0.64 - inset, -y]
      if (face === 0) return [x, 0.515 + y, z]
      if (face === 1) return [z, 0.515 + y, -x]
      if (face === 2) return [-x, 0.515 + y, -z]
      return [-z, 0.515 + y, x]
    }
    if (face === 0)
      quad(point(0, 0), [0.695, -0.052, 0.695], [0.695, -0.052, -0.695], [-0.695, -0.052, -0.695], rock[0])
    for (let j = 0; j < h; j++)
      for (let i = 0; i < 12; i++) {
        const value = sample(i, j)
        const cut = sample(i + 1, j) || sample(i - 1, j) || sample(i, j + 1) || sample(i, j - 1)
        const color = value ? metal[value - 1] : rock[noise(i, j, face) % rock.length]
        const light = value ? 1.4 : cut ? 0.58 : 1
        quad(point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1), color, light)
      }
  }
  return geometry()
}
