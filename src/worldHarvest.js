import * as T from 'three'

// One short-lived instanced draw for each nearby impact or reward. No
// particles or extra lights are allocated for workers beyond the near LOD.
export function harvestBurst(root, object, axis) {
  const tree = object.kind === 'tree'
  const colors = tree
    ? [0x55a438, 0xaddf4d, 0x377842, 0xffce84]
    : [
        0xffdc53,
        0xfffaaa,
        { rare: 0x4af3ff, legendary: 0xff6af2, mythic: 0x66ffcc }[object.rarity] || 0xffa329,
      ]
  const batch = new T.InstancedMesh(
    tree ? new T.BoxGeometry() : new T.OctahedronGeometry(),
    tree ? new T.MeshLambertMaterial() : new T.MeshBasicMaterial(),
    tree ? 22 : 32
  )
  const tint = new T.Color(),
    piece = new T.Object3D()
  for (let i = 0; i < batch.count; i++) batch.setColorAt(i, tint.set(colors[i % colors.length]))
  batch.name = tree ? 'Falling leaves' : 'Treasure sparkles'
  batch.frustumCulled = false
  batch.visible = false
  root.add(batch)
  function update(age) {
    const t = tree ? (age - 0.29) / 0.6 : (age - 0.11) / 1.21
    batch.visible = t > 0 && t < 1
    if (!batch.visible) return
    batch.position.set(object.x, object.y, object.z)
    for (let i = 0; i < batch.count; i++) {
      const n = tree ? i : i >> 1
      const f = T.MathUtils.clamp(t * 1.43 - (n % 6) * 0.076, 0, 1)
      const a = n * 2.39996,
        r = (tree ? 1.47 : 0.27) + f * (tree ? 1.76 : 0.69)
      const k = Math.sin(f * Math.PI)
      const x = Math.cos(a) * r,
        z = Math.sin(a) * r
      if (tree) {
        const y = 0.24 + (1 - f) * (0.86 + 0.21 * (n % 7)) + k * 1.25
        const d = object.r * (2 + 9 * f)
        piece.position.set(x - axis.z * d, y, z + axis.x * d)
        piece.rotation.set(a + f * 6, a * 3, f * 5)
        piece.scale.set(0.13 * k, 0.052 * k, 0.28 * k)
      } else {
        piece.position.set(x, 0.91 + f * (1.12 + 0.32 * (n % 5)), z)
        piece.scale.set(i % 2 ? 0.044 : 0.151, i % 2 ? 0.23 : 0.031, i % 2 ? 0.044 : 0.151).multiplyScalar(k)
      }
      piece.updateMatrix()
      batch.setMatrixAt(i, piece.matrix)
    }
    batch.instanceMatrix.needsUpdate = true
  }
  return {
    update,
    dispose() {
      batch.removeFromParent()
      batch.dispose()
      batch.geometry.dispose()
      batch.material.dispose()
    },
  }
}
