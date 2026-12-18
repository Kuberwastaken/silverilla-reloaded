// Paint seamless, unfiltered albedo tiles. Each tile is under 20 KB and shared
// by every instance of that species. Mipmaps keep distant pixels stable.
import * as T from 'three'
export function randomStream(seed) {
  let n = seed >>> 0
  return () => {
    n = (n + 0x6d2b79f5) | 0
    let t = Math.imul(n ^ (n >>> 15), n | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function paintedTile(style) {
  const rand = randomStream(0x2613ac)
  const n = 64,
    pixels = new Uint8Array(4 * n * n)
  function paint(x, y, value, w = 1, h = 1, tint = [1, 1, 1]) {
    for (let dy = 0; dy < h; dy++)
      for (let dx = 0; dx < w; dx++) {
        const i = 4 * (((y + dy + n) % n) * n + ((x + dx + n) % n))
        pixels[i] = Math.min(255, value * tint[0])
        pixels[i + 1] = Math.min(255, value * tint[1])
        pixels[i + 2] = Math.min(255, value * tint[2])
        pixels[i + 3] = 255
      }
  }
  const point = () => Math.floor(rand() * n)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) paint(x, y, 197 + rand() * 33)
  if (style === 'ground') {
    for (let i = 0; i < 680; i++) {
      const x = point(),
        y = point(),
        dark = rand() < 0.64
      paint(
        x,
        y,
        dark ? 127 + rand() * 49 : 252,
        rand() < 0.52 ? 1 : 2,
        1,
        dark ? [0.93, 1, 1.16] : [1, 0.99, 0.86]
      )
      if (dark && rand() < 0.22) {
        paint(x + 1, y + 1, 166)
        paint(x, y - 1, 245)
      }
    }
  } else if (style === 'bark') {
    for (let i = 0; i < 215; i++) {
      const x = point(),
        y = point()
      const len = 1 + Math.floor(rand() * 8)
      paint(x, y, rand() < 0.48 ? 168 : 231, 2 + Math.floor(rand() * 7), len)
    }
    for (let i = 0; i < 190; i++) {
      const x = point(),
        y = point(),
        dark = rand() < 0.7
      const len = Math.floor(rand() * 6)
      paint(x, y, dark ? 118 : 253, 1, len)
      if (dark && rand() < 0.32) paint(x + 1, y + len - 1, 117, 1, 3)
    }
    for (let i = 0; i < 115; i++) paint(point(), point(), 148, 2 + Math.floor(rand() * 7), 1)
  } else if (style === 'leaf') {
    for (let i = 0; i < 450; i++) {
      const x = point(),
        y = point(),
        d = 2 + Math.floor(rand() * 4)
      const dark = rand() < 0.55,
        green = dark ? [1, 0.96, 1.38] : [1.24, 1, 0.82]
      const value = dark ? 118 + rand() * 52 : 252
      paint(x, y, value, d, 2, green)
      paint(x + 1, y + 2, value, d - 1, 1, green)
      if (rand() < 0.28) paint(x, y - 1, value, 1, 2, green)
    }
  } else if (style === 'plank') {
    for (let i = 0; i < 380; i++) {
      const x = point(),
        y = point()
      paint(x, y, rand() > 0.5 ? 143 : 246, 2 + Math.floor(rand() * 14), 1)
    }
  } else if (style === 'lava') {
    for (let i = 0; i < 360; i++) {
      const x = point(),
        y = point()
      paint(x, y, 241, 2, 1 + Math.floor(rand() * 11), [1, 1.25, 0.6])
      paint(x + 2, y, 168, 1, 1 + Math.floor(rand() * 6), [1, 0.65, 0.58])
    }
  } else
    for (let i = 0; i < 530; i++) {
      const x = point(),
        y = point()
      paint(x, y, rand() > 0.38 ? 155 : 252, 1 + Math.floor(rand() * 2), 2)
    }
  const map = new T.DataTexture(pixels, n, n)
  map.generateMipmaps = true
  map.minFilter = T.NearestMipmapLinearFilter
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.needsUpdate = true
  return map
}

export function projectUV(geometry) {
  // Box projection retains square texels on slopes and vertical tree bark.
  const { position: p, normal: n } = geometry.attributes
  const uv = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) {
    const x = Math.abs(n.getX(i)),
      y = Math.abs(n.getY(i)),
      z = Math.abs(n.getZ(i))
    uv[2 * i] = (x > z && x > y ? p.getZ(i) : p.getX(i)) * 0.32
    uv[2 * i + 1] = (y > x && y > z ? p.getZ(i) : p.getY(i)) * 0.32
  }
  geometry.setAttribute('uv', new T.BufferAttribute(uv, 2))
}
