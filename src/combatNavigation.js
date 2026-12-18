// A shared terrain grid and reusable A* workspace keep route planning cheap
// even when the whole pack changes direction after a leap. Local steering in
// combatSquads handles bodies, the exact trunk positions and falling trees.
const step = 3,
  half = 49,
  side = 2 * half + 1,
  count = side * side
const clamp = (n) => Math.min(side - 2, Math.max(1, Math.round(n / step) + half))
const id = (x, z) => clamp(x) + side * clamp(z)
const xAt = (i) => ((i % side) - half) * step
const zAt = (i) => (Math.floor(i / side) - half) * step
const offsets = [1, side, -1, -side, side + 1, side - 1, -side + 1, -side - 1]

export function createNavigation(world) {
  const elevation = new Float32Array(count),
    cost = new Float32Array(count)
  const visit = new Int32Array(count),
    prev = new Int32Array(count),
    distance = new Float32Array(count)
  const heap = new Uint16Array(count * 4),
    rank = new Float32Array(count * 4)
  let stamp = 0,
    length = 0,
    budget = 0
  for (let i = 0; i < count; i++) {
    const x = xAt(i),
      z = zAt(i),
      y = world.height(x, z)
    elevation[i] = y
    cost[i] = world.biome(x, z) === 'lava' ? 22 : y < -0.5 ? 6 : y < 0 ? 2 : 1
  }
  for (const tr of world.trees) cost[id(tr.x, tr.z)] += 1.3

  function push(node, f) {
    let i = length++
    while (i > 0) {
      const parent = (i - 1) >> 1
      if (rank[parent] <= f) break
      heap[i] = heap[parent]
      rank[i] = rank[parent]
      i = parent
    }
    heap[i] = node
    rank[i] = f
  }
  function pop() {
    const out = heap[0],
      node = heap[--length],
      f = rank[length]
    let i = 0
    while (i * 2 + 1 < length) {
      let child = i * 2 + 1
      if (child + 1 < length && rank[child + 1] < rank[child]) child++
      if (rank[child] >= f) break
      heap[i] = heap[child]
      rank[i] = rank[child]
      i = child
    }
    heap[i] = node
    rank[i] = f
    return out
  }
  function plan(h, x, z) {
    const start = id(h.x, h.z),
      end = id(x, z)
    const path = h.route
    path.length = 0
    h.destX = x
    h.destZ = z
    stamp++
    length = 0
    distance[start] = 0
    visit[start] = stamp
    push(start, 0)
    let best = start,
      nearest = Infinity
    // Weighted heuristic prioritizes useful intermediate waypoints over
    // spending a frame finding an exact solution for an already moving target.
    for (let n = 0; length && n < 780; n++) {
      const here = pop()
      if (visit[here] === -stamp) continue
      visit[here] = -stamp
      const dx = xAt(here) - x,
        dz = zAt(here) - z
      if (dx * dx + dz * dz < nearest) {
        nearest = dx * dx + dz * dz
        best = here
      }
      if (here === end) break
      for (let k = 0; k < 8; k++) {
        const next = here + offsets[k]
        if (
          next < side ||
          next >= count - side ||
          next % side === 0 ||
          next % side === side - 1 ||
          visit[next] === -stamp
        )
          continue
        const climb = Math.max(0, Math.abs(elevation[next] - elevation[here]) - 1.5)
        const score = distance[here] + cost[next] * (k < 4 ? 1 : 1.414) + climb * 3
        if (visit[next] === stamp && distance[next] <= score) continue
        visit[next] = stamp
        prev[next] = here
        distance[next] = score
        const dx = xAt(next) - x,
          dz = zAt(next) - z
        push(next, score + (Math.sqrt(dx * dx + dz * dz) * 1.38) / step)
      }
    }
    for (let node = best; node !== start; node = prev[node]) path.push(node)
  }
  function heading(h, x, z, d, now) {
    const redirected = Math.abs(x - h.destX) + Math.abs(z - h.destZ) > 13
    // A sudden landing, wounded ally or fresh cover takes precedence
    // immediately, even when all route searches for this frame are spent.
    if (redirected) h.route.length = 0
    const due = now >= h.repath || redirected
    if (d > 10 && due && budget > 0) {
      plan(h, x, z)
      h.repath = now + 0.99 + (h.id % 11) * 0.08
      budget--
    }
    const path = h.route
    while (d > 7 && path.length) {
      const i = path[path.length - 1]
      const dx = xAt(i) - h.x,
        dz = zAt(i) - h.z,
        dd = dx * dx + dz * dz
      if (dd > 100) {
        path.length = 0
        h.repath = 0
        break
      }
      if (dd > 5.5) return Math.atan2(dx, dz)
      path.pop()
    }
    return Math.atan2(x - h.x, z - h.z)
  }
  return {
    heading,
    beginFrame() {
      budget = 3
    },
  }
}
