import { MathUtils } from 'three'

const { sin, cos, atan2, hypot, PI } = Math
const { clamp, lerp, smoothstep } = MathUtils

export const routeNames = {
  standard: 'Reef Run',
  alternative: 'Riptide Bend',
  banana: 'Banana Strait',
}
const variants = Object.keys(routeNames)
export function routeForSeed(seed) {
  return variants[(seed >>> 0) % variants.length]
}

// Integrate by metres, keeping the launch channel straight until the
// coastline clears. Opposite turns genuinely send the ship past different
// sides of the island. All three runs use the same hull and repair budget.
export function chart(wreck, seed, variant = routeForSeed(seed)) {
  if (!variants.includes(variant)) throw new RangeError('Unknown sailing route')
  const length = 260
  let radius = hypot(wreck.x, wreck.z),
    angle = atan2(wreck.x, wreck.z)
  const coast = 145 - radius
  const points = []
  const direction = variant === 'alternative' ? -1 : 1
  const cycles = variant === 'banana' ? 2 : 1
  const drift = variant === 'banana' ? 0.55 : variant === 'alternative' ? 0.31 : 0
  const start = coast + 22
  for (let s = 0; s <= length + 15; s++) {
    const along = smoothstep(s, coast, start) * (1 - smoothstep(s, 220, 244))
    // The reverse course takes one broad offshore detour. Banana Strait
    // threads two tighter S-bends and exits between the final pair of buoys.
    const bend = sin(2 * PI * cycles * clamp((s - start) / (220 - start), 0, 1)) * drift
    const turn = direction * (along * PI * 0.5 - bend)
    points.push({ x: sin(angle) * radius, z: cos(angle) * radius, a: angle + turn })
    radius += cos(turn)
    angle += sin(turn) / radius
  }
  function sample(s, offset = 0) {
    const i = clamp(Math.floor(s), 0, points.length - 2),
      t = clamp(s - i, 0, 1)
    const p = points[i],
      q = points[i + 1],
      a = lerp(p.a, q.a, t)
    return { x: lerp(p.x, q.x, t) - cos(a) * offset, z: lerp(p.z, q.z, t) + sin(a) * offset, a }
  }
  const gates = []
  const sign = seed % 2 === 0 ? 1 : -1
  const pattern =
    variant === 'alternative'
      ? [1, -1, -1, 1, 1, -1]
      : variant === 'banana'
        ? [-1, 1, -1, -1, 1, -1]
        : [-1, 1, -1, 1, -1, 1]
  for (let i = 0; i < 6; i++) {
    const s = coast + 30 + i * 32
    const lane = sign * pattern[i] * (5 + ((seed >>> (i * 4)) % 4))
    gates.push({ s, lane, ...sample(s, lane), state: 0 })
  }
  return { length, sample, gates, coast, variant, name: routeNames[variant] }
}
