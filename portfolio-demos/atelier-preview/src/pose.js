import * as T from 'three'
import { sweep, follow, gestureEnds } from './movement.js'

// Coordinates are measured on the 1672 x 941 paintings, not on the viewport.
// A pivot has a position on the relief as well as an axis in three dimensions.
export function ramp(a, b, t) {
  const f = T.MathUtils.clamp((t - a) / (b - a), 0, 1)
  return f * f * (3 - 2 * f)
}
const area = (x, y, w, h, feather) => (u, v) =>
  ramp(-feather, 0, Math.min(u - x, x + w - u, v - y, y + h - v))
const ellipse =
  (x, y, w, h, core = 0.35) =>
  (u, v) =>
    ramp(1, core, ((u - x) / w) ** 2 + ((v - y) / h) ** 2)
// Each keystroke has a preparation, a short descent and a short rest.
// Keep these contact times in the same space as the editor.
export const keys = [
  { down: 0.121, up: 0.039, fall: 0.033, hand: 'right', amount: 0.78, end: 8 },
  { down: 0.184, up: 0.049, fall: 0.026, hand: 'left', amount: 0.65, end: 12 },
  { down: 0.231, up: 0.032, fall: 0.025, hand: 'right', amount: 0.48, end: 16 },
  { down: 0.325, up: 0.07, fall: 0.037, hand: 'right', amount: 0.91, end: 22 },
  { down: 0.383, up: 0.056, fall: 0.024, hand: 'left', amount: 0.93, end: 27 },
  { down: 0.432, up: 0.039, fall: 0.023, hand: 'right', amount: 0.7, end: 31 },
  { down: gestureEnds[2] - 0.023, up: 0.063, fall: 0.027, hand: 'right', amount: 1, end: 39 },
]
function keyHeight(p, hand) {
  let elevation = 0
  for (const k of keys) {
    if (k.hand !== hand) continue
    const up = sweep(p, k.down - k.up - k.fall, k.down - k.fall)
    const fall = sweep(p, k.down - k.fall, k.down, 0.35, 0.18)
    elevation += k.amount * (up - fall)
  }
  return elevation
}

// In camera space, positive Z brings a joint towards the viewer. Offsets on
// child bones are inherited, so fingers travel with the hand during a press.
const hold = area(1006, 0, 493, 338, 131),
  chin = ellipse(1051, 353, 166, 133, 0.49)
const headband = area(1180, 0, 395, 201, 145)
// The lower edges follow the book and laptop, which must not breathe with
// the figure. Both sides of the forearm overlap use the same sleeve joint.
function readerBody(x, y) {
  const desk = 789 - 0.225 * Math.max(0, x - 1210)
  return ramp(790, 1010, x) * ramp(desk, desk - 114, y)
}
function readerCuff(x, y) {
  const seam = 710 + 0.095 * (x - 1200) - 0.82 * Math.max(0, x - 1260)
  const book = 790 - 0.225 * Math.max(0, x - 1210)
  return (
    ramp(1030, 1140, x) * ramp(1590, 1345, x) *
    ramp(seam - 22, seam + 36, y) * ramp(book, book - 49, y)
  )
}
const tips = ellipse(925, 770, 92, 83, 0.52)
const jaw = area(88, 0, 410, 369, 151),
  cape = ellipse(347, 462, 410, 235)
const arm = area(604, 403, 138, 191, 111),
  elbow = ellipse(610, 655, 173, 216)
const coils = area(1240, 0, 436, 362, 132),
  back = area(1318, 374, 430, 451, 224)

const joints = [
  [
    ['torso', 1268, 733, null, readerBody],
    ['support', 930, 449, 'torso', chin],
    // The pivot stays exactly at the contact between mandible and knuckle.
    ['head', 1106, 350, 'support', (x, y) => Math.max(hold(x, y), headband(x, y)) * ramp(390, 344, y)],
    ['cuff', 1300, 735, 'torso', readerCuff],
    ['wrist', 1115, 727, 'cuff', (x, y) => ramp(1164, 1004, x)],
    ['fingers', 997, 717, 'wrist', (x, y) => tips(x, y)],
    ['point', 953, 741, 'fingers', ellipse(919, 788, 36, 53, 0.26)],
    ['ring', 969, 752, 'fingers', ellipse(958, 786, 23, 37, 0.26)],
  ],
  [
    ['cape', 331, 698, null, (x, y) => cape(x, y) * ramp(675, 460, x)],
    ['head', 289, 350, 'cape', (x, y) => jaw(x, y)],
    ['elbow', 513, 804, null, (x, y) => Math.max(elbow(x, y) * 0.73, arm(x, y)) * ramp(819, 625, y)],
    ['grip', 646, 526, 'elbow', (x, y) => arm(x, y) * ramp(580, 482, y)],
    ['index', 755, 352, 'grip', ellipse(715, 339, 48, 22, 0.49)],
    ['thumb', 781, 312, 'grip', ellipse(770, 303, 33, 28, 0.26)],
  ],
  [
    ['back', 1530, 804, null, (x, y) => back(x, y)],
    ['head', 1412, 444, 'back', (x, y) => coils(x, y) * ramp(507, 348, y)],
    ['left', 984, 768, null, (x, y) => ramp(1025, 1005, x) * ramp(768, 705, y)],
    ['right', 1159, 662, null, (x, y) => ramp(1011, 1030, x) * ramp(1148, 1086, x)],
    ['index', 1083, 654, 'right', ellipse(1049, 688, 51, 36, 0.23)],
    ['pinky', 885, 700, 'left', ellipse(848, 711, 38, 32, 0.25)],
    ['knuckle', 920, 693, 'left', ellipse(893, 667, 42, 35, 0.28)],
  ],
]
// No head bob. The forearm supports the weight of the chin. The tiny
// nod pivots about that contact, with the headband and ear cup on the
// same rigid transform. Wrist translation carries the reading gesture.
function poseReader(b, p, u, t) {
  const air = breathing(t)
  // A small lean from the waist carries the neckline, chin support and
  // sleeve together. All joints read the same scroll position on reversal.
  const carry = sweep(p, 0, 0.338, 0.38, 0.48)
  const sink = sweep(p, 0.158, 0.492, 0.34, 0.5)
  b.torso.rotation.set(0.005 * air - 0.003 * sink, 0, 0.0055 * carry - 0.002 * sink)
  b.support.rotation.z = -0.003 * sink
  b.head.rotation.z = 0.004 * carry - 0.003 * sink + 0.001 * air

  const prepare = sweep(p, 0.0, 0.142, 0.38, 0.46)
  const down = sweep(p, 0.117, 0.218, 0.46, 0.27)
  const reach = sweep(p, 0.099, gestureEnds[0], 0.33, 0.53)
  const relax = sweep(p, 0.255, 0.489, 0.29, 0.53)
  const lift = prepare - down
  const extend = sweep(p, 0.06, 0.274, 0.33, 0.5)
  // The metal slopes slightly up towards the left. Keep the pads on it.
  const slide = sweep(p, 0.083, 0.42, 0.4, 0.55)
  b.cuff.position.x -= u * 7.6 * slide
  b.cuff.position.y += u * (1.4 * lift + 0.9 * slide)
  b.wrist.rotation.z = -0.05 * lift - 0.004 * (1 - down) + 0.004 * relax
  b.wrist.position.x += u * (3 * prepare - 17 * reach)
  b.wrist.position.y += u * (1.4 * reach + 1.4 * relax)
  b.fingers.rotation.z = -0.069 * lift - 0.026 * (1 - down)
  b.point.rotation.z = -0.095 * (prepare - extend) + 0.026 * down
  b.ring.rotation.z = -0.162 * (prepare - sweep(p, 0.16, 0.371)) - 0.014 * relax
}
function poseReaderOfLetters(b, p, u, t, body) {
  // Carry the phone up in an arc from the elbow. The cuff follows and the
  // fingers retain their grip as the device turns in towards his gaze.
  const air = breathing(t + 0.72)
  const raise = sweep(p, 0.068, 0.366, 0.36, 0.54)
  const tip = sweep(p, 0.153, 0.384, 0.42, 0.47)
  // Brace the phone for the tap. The chest keeps breathing, but the hand
  // that steers the camera must return to the same place on reverse scroll.
  const tremor = air * (1 - tip)
  const easeIn = sweep(body, 0.048, 0.41, 0.31, 0.54)
  const settle = sweep(body, 0.27, 0.519)
  b.cape.rotation.z = -0.011 * easeIn + 0.0037 * air
  b.cape.position.y += u * (2.45 * air + 5 * easeIn - 3 * settle)
  b.head.rotation.set(0.007 * easeIn, -0.017 * easeIn, -0.029 * easeIn + 0.002 * air)
  b.head.position.x += u * (8 * easeIn - 1.8 * settle)
  b.elbow.rotation.set(-0.045 * raise, -0.019 * raise, 0.108 * raise + 0.0024 * tremor)
  b.elbow.position.y += u * (32 * raise + 1.15 * tremor)
  b.elbow.position.x += u * (14 * Math.sin(Math.PI * raise) + 7 * raise)
  b.grip.rotation.set(0.047 * tip, -0.148 * tip, 0.12 * tip + 0.002 * tremor)
  b.grip.position.z += u * 28 * tip
  const press = sweep(p, 0.304, 0.383) - sweep(p, 0.386, 0.472)
  b.thumb.rotation.z = 0.158 * press
  b.thumb.position.x += u * 5.4 * press
  b.thumb.position.y -= u * 4 * press
  b.index.rotation.z = 0.054 * press
  b.elbow.rotation.z -= 0.018 * (sweep(p, 0.315, 0.413) - sweep(p, 0.423, 0.545))
}
function poseWriter(b, p, u, t, body) {
  const air = breathing(t + 1.88)
  const lean = sweep(body, 0, 0.358, 0.33, 0.54)
  const read = sweep(body, 0.202, 0.548, 0.4, 0.48)
  b.back.rotation.set(0.004 * lean, 0, 0.006 * lean + 0.003 * air)
  b.back.position.x -= u * (5 * lean - 2 * read)
  b.back.position.y += u * (2.8 * air - 6 * lean + 3.8 * read)
  b.head.rotation.set(-0.018 * lean, 0.015 * read, 0.006 * lean - 0.004 * read + 0.0022 * air)
  b.head.position.x -= u * (3 * lean - 2 * read)
  b.head.position.z -= u * (9 * lean - 4 * read + 1.6 * air)
  // Each wrist carries a phrase, not every tap. Fingers articulate the
  // individual keystrokes while the wrists take longer, overlapping paths.
  const l = keyHeight(p, 'left'),
    r = keyHeight(p, 'right')
  const left = sweep(p, 0.008, 0.198, 0.34, 0.47) - 0.72 * sweep(p, 0.279, 0.508)
  const right = sweep(p, 0.045, 0.308, 0.43, 0.49) - 0.52 * sweep(p, 0.35, 0.521)
  b.left.rotation.z = -0.018 * l - 0.035 * left
  b.left.position.x += u * (12.4 * left + 1.3 * l)
  b.left.position.y += u * (2.1 * left + 0.8 * l)
  b.knuckle.rotation.z = -0.144 * l
  b.pinky.rotation.z = -0.122 * l
  b.right.rotation.z = -0.016 * r + 0.022 * right
  b.right.position.y += u * (1.2 * r + 2 * right)
  b.right.position.x -= u * (11.8 * right + 1.1 * r)
  b.index.rotation.z = -0.26 * r
  b.index.position.y += u * 5.8 * r
  b.knuckle.position.y += u * 4.5 * l
  b.pinky.position.y += u * 4.5 * l
}
function breathing(t) {
  // Unequal inhale/exhale with a second, much slower modulation.
  const a = t * 1.19 + 0.23 * Math.sin(t * 0.67)
  return 0.82 * Math.sin(a) - 0.12 * Math.sin(2 * a + 0.65) + 0.06 * Math.cos(t * 2.86)
}
const players = [poseReader, poseReaderOfLetters, poseWriter]
export function makeRig(index, world) {
  const bones = { root: new T.Bone() },
    list = joints[index]
  const bind = [new T.Vector3()]
  for (const [name, x, y, parent] of list) {
    const bone = (bones[name] = new T.Bone())
    ;(bones[parent] || bones.root).add(bone)
    bind.push(world(x, y))
  }
  const tree = Object.values(bones)
  let unit = 1
  function place() {
    unit = world(836, 471, 0).distanceTo(world(837, 471, 0))
    for (const [i, [name, x, y]] of list.entries()) {
      const bone = bones[name]
      bind[i + 1].copy(world(x, y))
      bone.position.copy(bind[i + 1]).sub(bind[tree.indexOf(bone.parent)])
      bone.rotation.set(0, 0, 0)
    }
    bones.root.updateMatrixWorld(true)
  }
  place()
  const skeleton = new T.Skeleton(tree)
  const torso = { value: 0, velocity: 0 }
  let previous = null
  function animate(p, time) {
    const dt = time - previous
    if (index === 0 || previous === null || dt > 0.22 || p === 0 || Math.abs(torso.value - p) > 0.44) {
      torso.value = p
      torso.velocity = 0
    } else follow(torso, p, dt, 24)
    previous = time
    for (let i = 1; i < tree.length; i++) {
      const bone = tree[i]
      bone.position.copy(bind[i]).sub(bind[tree.indexOf(bone.parent)])
    }
    players[index](bones, p, unit, time, torso.value)
  }
  // Priority runs from the fingertips up to the torso. The neutral pose is
  // the exact source perspective even when adjacent bones share vertices.
  function attach(geometry, material, grip = false) {
    const uv = geometry.attributes.uv
    const ids = new T.Uint16BufferAttribute(new Uint16Array(uv.count * 4), 4)
    const weights = new T.Float32BufferAttribute(new Float32Array(uv.count * 4), 4)
    for (let i = 0; i < uv.count; i++) {
      const x = uv.getX(i) * 1672,
        y = (1 - uv.getY(i)) * 941
      let remain = 1,
        k = 0
      for (let j = list.length - 1; j >= 0 && remain > 0.0001 && k < 3; j--) {
        if (!grip && ((index === 0 && j >= 4) || (index === 2 && j >= 2))) continue
        let w =
          grip && index === 1 && j === 3
            ? Math.max(ramp(508, 466, y), list[j][4](x, y))
            : list[j][4](x, y)
        if (grip && index === 2 && j < 2) continue
        // Pin the perimeter of the backing mesh. No gap can open over the
        // top of a head when the shoulder turns toward the viewer.
        const boundary = ramp(0, 98, Math.min(x, 1672 - x, y, 941 - y))
        w *= boundary
        if (index === 1 && j >= 4 && !grip) continue
        if (index === 1 && j < 2) w *= ramp(608, 507, x)
        if (index === 2 && j < 2) w *= ramp(1172, 1280, x)
        if (w < 0.0001) continue
        ids.array[i * 4 + k] = j + 1
        weights.array[i * 4 + k] = remain * w
        remain *= 1 - w
        k++
      }
      weights.array[i * 4 + k] = remain
    }
    geometry.setAttribute('skinIndex', ids)
    geometry.setAttribute('skinWeight', weights)
    const mesh = new T.SkinnedMesh(geometry, material)
    mesh.frustumCulled = false
    mesh.bindMode = T.DetachedBindMode
    mesh.bind(skeleton, new T.Matrix4())
    return mesh
  }
  function refit() {
    place()
    skeleton.calculateInverses()
  }
  function jointPoint(target, joint) {
    const bone = bones[joint]
    bones.root.updateMatrixWorld(true)
    return target.applyMatrix4(skeleton.boneInverses[tree.indexOf(bone)]).applyMatrix4(bone.matrixWorld)
  }
  return { root: bones.root, attach, animate, refit, jointPoint }
}
