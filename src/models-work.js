import { Euler, Quaternion, Vector3 } from 'three'
import { Sculpt, PI, group, mix, ease, sin } from './models-mesh.js'
import { plant, arc, envelope } from './models-motion.js'
import { createWeapon } from './models-weapons.js'

const { min, max, hypot } = Math
const clamp = (x, a, b) => max(a, min(b, x))
const pos = new Vector3(),
  rotation = new Quaternion(),
  aim = new Euler()
const toolAxis = new Vector3(),
  tip = new Vector3(),
  forearm = new Quaternion()

// Build only when someone starts a recipe. Keep all parts on the same
// character so that the incoming stone and the haft meet in both LODs.
function workshop(root) {
  const work = group(root)
  work.name = 'Crafting parts'
  const handle = new Sculpt()
    .box(0xb46934, 0, 0, 0, 0.728, 0.064, 0.064, 0.25)
    .box(0xffc069, 0.344, 0, 0, 0.041, 0.069, 0.069, 0.25)
    .box(0x6d3122, -0.202, 0, 0, 0.234, 0.079, 0.079, 0.25)
    .box(0xf8bd79, 0.201, 0, 0, 0.035, 0.077, 0.077, 0.21)
    .build(work)
  const stone = createWeapon('rock', true)
  stone.scale.setScalar(0.523)
  work.add(stone)
  const straps = new Sculpt()
  for (let i = 0; i < 3; i++)
    straps.box(i === 1 ? 0xe48930 : 0xf8c973, 0.209 + 0.026 * i, 0, 0, 0.018, 0.147, 0.166, 0.35)
  const binding = straps.build(work)
  const reveal = group(work)
  let previous
  return {
    work,
    handle,
    stone,
    binding,
    reveal,
    recipe(kind) {
      if (kind === previous) return
      previous = kind
      reveal.clear()
      const item = createWeapon(kind, true)
      item.scale.setScalar(0.82)
      item.rotation.y = PI
      reveal.add(item)
    },
  }
}

// Solver input uses character-local metres. Convert to the pelvis frame
// because the arm bones live on a second independently rotating joint.
function placeHand(hips, spine, side, wrist, x, y, z, a, weight) {
  pos.set(x, y, z).sub(hips.position).applyQuaternion(rotation.copy(hips.quaternion).invert())
  const reach = pos.z
  plant(spine, side.arm, side.elbow, wrist, pos.x, pos.y, reach, side.s, -0.86, weight)
  forearm
    .copy(hips.quaternion)
    .multiply(spine.quaternion)
    .multiply(side.arm.quaternion)
    .multiply(side.elbow.quaternion)
    .invert()
  wrist.quaternion.slerp(forearm.multiply(rotation.setFromEuler(a)), weight)
}

export function workPoses(root, hips, spine, head, sides, grip, palm, style) {
  const right = sides[0],
    left = sides[1]
  let craft
  return (action, p, actor, item, weapon, distance) => {
    if (craft) craft.work.visible = false
    const chop = action === 'chop',
      open = action === 'open',
      build = action === 'craft',
      gather = action === 'gather'
    if (!chop && !open && !build && !gather) return
    const target = actor?.work?.target || actor?.item
    const d = target && actor ? hypot(target.x - actor.x, target.z - actor.z) : 1.24
    const dy = clamp(((target?.y ?? 0) - (actor?.y ?? 0)) / root.scale.y, -0.271, 0.343)
    const contact = chop ? envelope(p, 0.345, 0.53, 0.577, 0.943) : 0
    const wind = chop ? arc(p, 0.036, 0.291, 0.502) : 0
    const rebound = chop ? arc(p, 0.549, 0.703, 0.914) : 0
    const brace = chop ? envelope(p, 0, 0.156, 0.728, 1) : 0
    const pry = open ? envelope(p, 0.045, 0.31, 0.79, 0.985) : 0
    const pull = open ? ease(p, 0.81, 1) : 0
    const scoop = gather ? arc(p, 0, 0.52, 0.99) : 0
    const crouch = build ? envelope(p, 0, 0.176, 0.697, 0.929) : 0
    const tap = build
      ? arc(p, 0.148, 0.311, 0.398) + arc(p, 0.346, 0.504, 0.583) + arc(p, 0.544, 0.683, 0.773)
      : 0
    const done = build ? arc(p, 0.709, 0.887, 0.999) : 0
    const bend = pry * 0.453 + scoop + crouch * 0.901
    const effort = contact + pull + tap
    const weight = open ? ease(p, 0, 0.16) : envelope(p, 0, 0.142, 0.846, 1)
    if (weapon && !chop) weapon.visible = false
    // Brace the leading foot and shift the hips beneath the contact point.
    hips.position.set(
      -0.087 * wind + 0.067 * contact + 0.11 * bend,
      0.727 - 0.306 * bend - 0.055 * effort + 0.037 * wind + 0.061 * done,
      0.126 * contact - 0.068 * wind + 0.05 * pry + 0.147 * scoop - 0.11 * crouch - 0.074 * pull
    )
    hips.rotation.set(0.061 + 0.111 * bend, 0.273 * contact - 0.19 * wind, -0.071 * bend)
    spine.rotation.set(
      0.103 +
        0.171 * contact -
        0.191 * wind +
        0.389 * pry +
        0.946 * scoop +
        0.354 * crouch -
        0.204 * pull -
        0.18 * done +
        0.106 * tap,
      -0.558 * wind + 0.249 * contact - 0.157 * rebound + 0.274 * scoop,
      0.125 * wind - 0.19 * contact - 0.059 * pull + 0.17 * crouch
    )
    head.rotation.set(
      0.078 + 0.225 * wind - 0.211 * contact + 0.286 * crouch - 0.296 * pull - 0.41 * done + 0.052 * tap,
      0.568 * wind - 0.516 * contact - 0.238 * scoop - 0.192 * crouch,
      0.121 * wind - 0.132 * pry
    )
    for (const side of sides) {
      const { s, thigh, knee, foot } = side
      plant(
        hips,
        thigh,
        knee,
        foot,
        s * (0.17 + 0.089 * weight + 0.047 * bend),
        0.06,
        s * (0.09 + 0.141 * weight) + 0.11 * bend,
        s * 0.41,
        1,
        1
      )
    }
    if (chop) {
      const axe = item === 'axe' || item === 'enchantedAxe'
      const bark = d - (target?.r ?? 0.33)
      const pitch = 0.434 - 1.28 * wind + 0.704 * contact - 0.348 * rebound
      const angle = -0.172 + 0.43 * wind + 0.139 * contact
      aim.set(pitch, 0.112 * contact - 0.389 * wind, angle)
      toolAxis.set(0, 1, 0).applyEuler(aim)
      // The sharpened edge is forward of the shaft. Position the wrist one
      // tool length behind the actual trunk, including on sloping terrain.
      tip.set(0, axe ? 0.478 : 0.082, axe ? 0.266 : 0.064).applyEuler(aim)
      const x = mix(-0.213 - 0.238 * wind, -tip.x, contact)
      const y = mix(0.959 + 0.78 * wind, clamp(1.208 + dy - tip.y, 0.743, 1.421), contact)
      const z = mix(0.451 - 0.51 * wind, clamp(bark / root.scale.z - tip.z + 0.051, 0.321, 0.879), contact)
      placeHand(hips, spine, right, grip, x, y, z, aim, weight)
      const span = axe ? 0.194 : 0.093
      placeHand(
        hips,
        spine,
        left,
        palm,
        x + span * toolAxis.x + 0.077,
        y + span * toolAxis.y,
        z + span * toolAxis.z,
        aim,
        weight
      )
      return
    }
    if (open) {
      const z = clamp((d - 0.498) / root.scale.z, 0.41, 0.934)
      // Work the clasp first. The wrists peel apart as the lid swings up.
      const lift = ease(p, 0.84, 1)
      const latch = arc(p, 0.31, 0.421, 0.559) + arc(p, 0.569, 0.693, 0.811)
      for (const side of sides) {
        const x = side.s * (0.115 + 0.216 * lift + 0.041 * pry)
        const y = 0.853 / root.scale.y + dy + 0.362 * lift - 0.055 * latch + 0.045 * pull
        placeHand(
          hips,
          spine,
          side,
          side === right ? grip : palm,
          x,
          y,
          z + 0.069 * lift - 0.18 * pull,
          aim.set(0, 0, 0),
          weight
        )
      }
      return
    }
    if (gather) {
      const grab = ease(p, 0.205, 0.494) * ease(p, 0.836, 0.546)
      placeHand(
        hips,
        spine,
        right,
        grip,
        -0.032,
        0.847 - 0.674 * grab + dy,
        mix(0.378, clamp(d / root.scale.z, 0.452, 0.93), grab),
        aim.set(0, 0, 0),
        weight
      )
      placeHand(hips, spine, left, palm, 0.283, 0.464, 0.162, aim, weight)
      return
    }
    const recipe = actor?.work?.recipe || actor?.weapon || 'axe'
    if (distance > 50) return
    if (!craft) craft = workshop(root)
    const { work, handle, stone, binding, reveal } = craft
    work.visible = true
    craft.recipe(recipe)
    // Assemble in the left palm, pound the joint three times, bind it and
    // raise the resulting tool before the inventory hands over the real one.
    const rise = ease(p, 0.728, 0.916)
    const anchorX = 0.016 + style * 0.038
    const anchorY = 0.928 - 0.304 * crouch - 0.049 * tap + 0.111 * done
    const anchorZ = 0.436 + 0.068 * crouch
    work.position.set(anchorX, anchorY, anchorZ)
    const assembled = p >= 0.736
    handle.visible = stone.visible = !assembled
    stone.position.set(0.237, -0.016 + 0.232 * (1 - ease(p, 0.112, 0.304)), 0)
    binding.visible = p > 0.526 && !assembled
    reveal.visible = assembled
    const pitch = 0.66 - 0.448 * done
    reveal.position.set(-0.204, 0.531 * done, 0.024)
    reveal.rotation.set(pitch, 0, -1.29 + 1.102 * rise)
    const handX = 0.238 + 0.034 * sin(p * PI * 6)
    const handY = 0.256 - 0.206 * tap
    // The right hand holds the haft while the left seats the stone head.
    placeHand(
      hips,
      spine,
      right,
      grip,
      anchorX - 0.225,
      anchorY + 0.531 * done,
      anchorZ + 0.023,
      aim.set(pitch, 0, reveal.rotation.z),
      weight
    )
    placeHand(hips, spine, left, palm, anchorX + handX, anchorY + handY, anchorZ, aim, weight * (1 - rise))
  }
}
