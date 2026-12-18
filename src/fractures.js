import * as T from 'three'

// Trace connected splits outward from the point of impact. Projection follows
// the real chest or ore facets, including the lid, hinges and metal straps.
export function fractures(scene) {
  const active = new Map()
  const maps = new Map()
  function texture(stage) {
    if (maps.has(stage)) return maps.get(stage)
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const g = c.getContext('2d')
    const lines = []
    function split(x, y, angle, len, depth) {
      for (let i = 0; i < len; i++) {
        angle += Math.sin(x * 3 + y * 5) * 0.37
        x += Math.cos(angle)
        y += Math.sin(angle)
        lines.push([Math.round(x), Math.round(y), depth])
        if (i % 8 === 4 && depth > 0) split(x, y, angle + (i % 3 === 0 ? 1 : -1), len * 0.42, depth - 1)
      }
    }
    for (let i = 0; i < 3 + stage; i++) split(32, 30, i * 2.41, 6 + stage * 4 + (i % 3), stage > 2 ? 2 : 1)
    for (const bright of [true, false])
      for (const [x, y, d] of lines) {
        g.fillStyle = bright ? '#ffd180' : '#1c0e19'
        const width = (d === 2 ? 2 : 1) + (stage >= 5 ? 1 : 0)
        g.fillRect(x, y + Number(bright), width, width)
      }
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    map.magFilter = T.NearestFilter
    maps.set(stage, map)
    return map
  }
  function remove(obj) {
    const m = active.get(obj)
    if (m) {
      m.removeFromParent()
      m.geometry.dispose()
      m.material.dispose()
      active.delete(obj)
    }
  }
  function hit(obj, ratio) {
    if (ratio >= 1) return remove(obj)
    const map = texture(Math.max(1, Math.ceil(ratio * 6)))
    if (active.has(obj)) {
      active.get(obj).material.map = map
      return
    }
    const source = scene.getObjectByName(obj.rarity || obj.kind)
    if (!source) return
    const geo = source.geometry.clone(),
      pos = geo.attributes.position,
      n = geo.attributes.normal
    const uv = new T.BufferAttribute(new Float32Array(pos.count * 2), 2)
    for (let i = 0; i < pos.count; i++) {
      const front = Math.abs(n.getZ(i)),
        side = Math.abs(n.getX(i)),
        top = Math.abs(n.getY(i)) > Math.max(front, side)
      uv.setXY(
        i,
        0.5 + (side > front && !top ? pos.getZ(i) : pos.getX(i)) / 1.57,
        0.5 + (top ? pos.getZ(i) : pos.getY(i) - 0.57) / 1.24
      )
    }
    geo.setAttribute('uv', uv)
    const m = new T.Mesh(
      geo,
      new T.MeshBasicMaterial({
        map,
        alphaTest: 0.4,
        side: T.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -2,
      })
    )
    m.position.set(obj.x, obj.y, obj.z)
    m.rotation.y = obj.rotation
    scene.add(m)
    active.set(obj, m)
  }
  return {
    hit,
    remove,
    clear() {
      for (const obj of active.keys()) remove(obj)
    },
  }
}
