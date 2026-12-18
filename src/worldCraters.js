import * as T from 'three'

const { floor, ceil, round, abs, min, max, hypot, sin, cos } = Math
const { smoothstep, clamp } = T.MathUtils

// A fixed work area keeps even a rapid series of impacts local. Position,
// normals and fracture marks share buffers across terrain sector boundaries.
const maxRadius = 18,
  side = 2 * maxRadius + 3,
  maxDepth = 3.5
export function impactField({ geometry, heights, regions, lavaIndices, geography, stride, extent }) {
  const { position, normal, color } = geometry.attributes
  const scar = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  geometry.setAttribute('scar', scar)
  for (const attr of [position, color, normal, scar]) attr.setUsage(T.DynamicDrawUsage)
  const original = heights.slice()
  const target = new Float32Array(side * side)
  const { wreck, volcano, fall } = geography
  const index = (x, z) => (z + extent) * stride + x + extent
  const up = new T.Vector3()
  const offsets = [-stride, -1, 1, stride]
  let revision = 0

  function excavate(cx, cz, radius, depth, pinned = []) {
    if (!Number.isFinite(cx + cz + radius + depth) || radius < 1 || depth <= 0 || hypot(cx, cz) > 141)
      return false
    radius = min(maxRadius, radius)
    depth = min(maxDepth, depth, 0.31 * radius)
    const x0 = max(-extent + 2, floor(cx - radius)),
      x1 = min(extent - 2, ceil(cx + radius))
    const z0 = max(-extent + 2, floor(cz - radius)),
      z1 = min(extent - 2, ceil(cz + radius))
    const anchor = index(round(cx), round(cz))
    if (
      original[anchor] < 0.51 ||
      regions[anchor] === 'lava' ||
      hypot(cx - wreck.x, cz - wreck.z) < 8 ||
      hypot(cx - volcano.x, cz - volcano.z) < volcano.rim + 3
    )
      return false

    target.fill(NaN)
    let touched = false
    for (let z = z0; z <= z1; z++)
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx,
          dz = z - cz,
          d = hypot(dx, dz) / radius
        if (d >= 1) continue
        const i = index(x, z),
          base = original[i]
        // Neither the baked sea bed nor the separate lava mesh should move.
        if (base < 0.51 || regions[i] === 'lava' || lavaIndices.has(i)) continue
        if (fall && hypot(x - fall.x, z - fall.z) < 12) continue
        if (pinned.some((o) => (x - o.x) ** 2 + (z - o.z) ** 2 < 4)) continue
        const incline =
          hypot(original[i + 1] - original[i - 1], original[i + stride] - original[i - stride]) * 0.5
        const amount =
          (1 - smoothstep(incline, 0.62, 1.45)) *
          smoothstep(base, 0.51, 1.42) *
          smoothstep(hypot(x - wreck.x, z - wreck.z), 8, 12) *
          smoothstep(hypot(x - volcano.x, z - volcano.z), volcano.rim + 3, volcano.rim + 10)
        if (amount <= 0.005) continue
        const grit = sin(x * 4.4 + z * 2.7) * cos(z * 3.1 - x * 7.2)
        const bowl = 1 - smoothstep(d, 0.04, 0.81)
        const lip = smoothstep(d, 0.53, 0.79) * (1 - smoothstep(d, 0.79, 1))
        const newHeight = base + amount * depth * (lip * (0.125 + 0.06 * grit) - bowl * (1 - 0.05 * grit))
        // Overlapping blows dig to the deepest profile, never an infinite pit.
        const current = heights[i]
        const goal =
          newHeight < base
            ? min(current, max(0.48, newHeight))
            : current >= base
              ? max(current, newHeight)
              : current
        target[(z - z0) * side + x - x0] = goal
        const damage = (1 - d) * amount
        if (damage > scar.getZ(i)) {
          const shade = (1 - damage * 0.36) / (1 - scar.getZ(i) * 0.36)
          color.setXYZ(i, color.getX(i) * shade, color.getY(i) * shade, color.getZ(i) * shade)
          scar.setXYZ(i, dx / radius, dz / radius, damage)
          touched = true
        }
      }
    if (!touched) return false
    // Relax toward the requested shape in alternating sweeps. Bound each
    // cardinal rise to .68m: even diagonally the new grade stays below .97.
    // Where a ledge was already steeper, do not make its slope worse.
    for (let pass = 0; pass < 7; pass++) {
      const reverse = pass % 2 === 1,
        step = reverse ? -1 : 1
      let changed = false
      for (let z = reverse ? z1 : z0; z >= z0 && z <= z1; z += step) {
        for (let x = reverse ? x1 : x0; x >= x0 && x <= x1; x += step) {
          let y = target[(z - z0) * side + x - x0]
          if (!Number.isFinite(y)) continue
          const i = index(x, z)
          for (const off of offsets) {
            const j = i + off
            const limit = max(0.68, abs(original[j] - original[i]))
            y = clamp(y, heights[j] - limit, heights[j] + limit)
          }
          if (abs(y - heights[i]) < 0.00001) continue
          heights[i] = y
          position.setY(i, y)
          changed = true
        }
      }
      if (!changed) break
    }
    for (let z = z0 - 1; z <= z1 + 1; z++) {
      for (let x = x0 - 1; x <= x1 + 1; x++) {
        const i = index(x, z)
        up.set(heights[i - 1] - heights[i + 1], 2, heights[i - stride] - heights[i + stride]).normalize()
        normal.setXYZ(i, up.x, up.y, up.z)
      }
      for (const attr of [position, normal, color, scar])
        attr.addUpdateRange(index(x0 - 1, z) * 3, (x1 - x0 + 3) * 3)
    }
    for (const attr of [position, normal, color, scar]) attr.needsUpdate = true
    revision++
    return true
  }
  return {
    excavate,
    damaged: (x, z) => scar.getZ(index(round(x), round(z))) > 0.02,
    get revision() {
      return revision
    },
  }
}

// Shade exposed subsoil, a torn lighter rim and radiating pixel fractures
// directly on the displaced surface. No projected overlays or extra draws.
export function paintImpact(shader) {
  shader.vertexShader =
    'attribute vec3 scar; varying vec3 mark;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      mark=scar;
    `
    )
  shader.fragmentShader =
    'varying vec3 mark;\n' +
    shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
      #include <color_fragment>
      if(mark.z>.001){
        vec2 p=floor(mark.xy*62.)/62.;
        float a=atan(p.y,p.x+.00001);
        float r=length(p);
        float n=sin(p.x*39.+sin(p.y*27.))*cos(p.y*26.-p.x*17.);
        float edge=1.-smoothstep(.04,.17,abs(r-.77+n*.033));
        float vein=abs(sin(5.*a+2.9*r+.33*n));
        float split=(1.-smoothstep(.04,.16,vein))*(1.-smoothstep(.66,.9,r));
        float grain=.86+.09*n+.06*floor(sin(a*19.+r*20.)*2.);
        vec3 earth=mix(vec3(.089,.041,.035),vec3(.31,.126,.054),smoothstep(.1,.74,r));
        earth=mix(earth,vec3(.47,.253,.112),edge*.86);
        earth*=grain*(1.-.82*split);
        diffuseColor.rgb=mix(diffuseColor.rgb,earth,smoothstep(.01,.23,mark.z)*.92);
      }
    `
    )
}
