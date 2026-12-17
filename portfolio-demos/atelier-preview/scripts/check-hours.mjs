// Run from the preview directory. Exercise the same depth samples, joint
// weights, projection and scroll curves as the GPU, with no WebGL dependency.
import assert from 'node:assert/strict'
import { buildSync } from 'esbuild'
import { Triangle, Vector3 } from 'three'

const { outputFiles } = buildSync({
  entryPoints: ['src/keepers.js'],
  write: false,
  platform: 'node',
  format: 'esm',
  bundle: true,
  loader: { '.bin': 'binary', '.glsl': 'text' },
})
// Only the alpha matte is rasterized in the browser. It does not affect skinning.
globalThis.Path2D = class {}
globalThis.document = {
  createElement: () => ({
    getContext: () => ({
      fillRect() {},
      translate() {},
      stroke() {},
      fill() {},
      createLinearGradient: () => ({ addColorStop() {} }),
    }),
  }),
}
globalThis.innerWidth = 1440
globalThis.innerHeight = 900
const { makeKeepers } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)
const group = makeKeepers({}, {})
group.layOut()
const sitters = group.scene.getObjectByName('portrait')
const forearm = group.scene.getObjectByName('watch')
const arm = group.scene.getObjectByName('finger')
const v = group.camera.position.clone()
const points = {
  left: [477, 239],
  center: [849, 224],
  right: [1205, 248],
  leftHand: [332, 555],
  glass: [550, 598],
  rim: [459, 598],
  brass: [553, 579],
  watch: [846, 503, forearm],
  wrist: [740, 464, forearm],
  knuckle: [675, 364, forearm],
  trim: [560, 445],
  braid: [591, 407],
  placket: [613, 544],
  collar: [829, 447],
  cuff: [842, 708, forearm],
  elbow: [1054, 746],
  shoulder: [1120, 393],
  seamTop: [1051, 658],
  seamMid: [1017, 757],
  seamBase: [997, 823],
  outerSleeve: [1177, 717],
  bench: [1054, 842],
  finger: [919, 502, arm],
  mark: [861, 505, forearm],
}
function lookup([x, y, mesh = sitters]) {
  // Evaluate the painted landmark inside its triangle. The fingertip and
  // watch use different grids, so nearest vertices can miss by several px.
  const {
    attributes: { uv },
    index,
  } = mesh.geometry
  const target = new Vector3(x / 1672, 1 - y / 941, 0)
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3(),
    weights = new Vector3()
  const point = (v, i) => v.set(uv.getX(i), uv.getY(i), 0)
  for (let n = 0; n < index.count; n += 3) {
    const i = index.getX(n),
      j = index.getX(n + 1),
      k = index.getX(n + 2)
    if (!Triangle.getBarycoord(target, point(a, i), point(b, j), point(c, k), weights)) continue
    if (Math.min(weights.x, weights.y, weights.z) < -1e-6) continue
    return () =>
      mesh
        .getVertexPosition(i, a)
        .multiplyScalar(weights.x)
        .addScaledVector(mesh.getVertexPosition(j, b), weights.y)
        .addScaledVector(mesh.getVertexPosition(k, c), weights.z)
        .clone()
  }
  throw new Error('Missing landmark ' + [mesh.name, x, y])
}
const read = Object.entries(points).map(([name, point]) => [name, lookup(point)])
const xy = new Float32Array(sitters.geometry.attributes.uv.count * 2)
function inspect(mesh) {
  const { attributes, index } = mesh.geometry
  for (let i = 0; i < attributes.position.count; i++) {
    mesh.getVertexPosition(i, v).project(group.camera)
    xy[2 * i] = v.x
    xy[2 * i + 1] = v.y
  }
  for (let n = 0; n < index.count; n += 3) {
    const a = index.array[n] * 2,
      b = index.array[n + 1] * 2,
      c = index.array[n + 2] * 2
    const area =
      (xy[b] - xy[a]) * (xy[c + 1] - xy[a + 1]) - (xy[b + 1] - xy[a + 1]) * (xy[c] - xy[a])
    assert(
      area > 0,
      'fold at ' +
        Math.round(attributes.uv.getX(a / 2) * 1672) +
        ',' +
        Math.round((1 - attributes.uv.getY(a / 2)) * 941),
    )
  }
}
// Folds alone cannot detect a fist collapsing into a narrower shape.
// Reference landmarks in the artwork, independent of the skinning mask.
// Include the case, knuckles and lace, then the pivot on the separate torso
// mesh. This catches a rigid hand sliding relative to the elbow.
const contour = [
  [809, 500],
  [883, 505],
  [675, 364],
  [653, 383],
  [621, 414],
  [605, 461],
  [608, 484],
  [630, 500],
  [645, 501],
  [667, 498],
  [705, 503],
  [741, 512],
  [771, 540],
  [778, 560],
  [806, 585],
  [840, 665],
  [917, 591],
  [937, 544],
  [890, 516],
  [849, 465],
  [804, 429],
  [753, 399],
  [721, 383],
  [681, 431],
  [733, 455],
  [774, 481],
  [848, 535],
  [855, 574],
  [867, 607],
  [816, 665],
  [842, 708],
  [865, 684],
  [898, 642],
  [921, 594],
  [939, 554],
].map((pair) => lookup([...pair, forearm]))
contour.push(lookup(points.elbow))
function proportions() {
  const pos = contour.map((get) => {
    const p = get().project(group.camera)
    // The portrait crop applies the same scale in the two axes.
    return [p.x * group.camera.aspect, p.y]
  })
  const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
  const span = distance(pos[0], pos[1])
  const ratios = []
  for (let i = 1; i < pos.length; i++)
    for (let j = 0; j < i; j++) ratios.push(distance(pos[i], pos[j]) / span)
  return ratios
}
group.draw(null, { x: 0, y: 0, dawn: 0 }, true, 2, 0)
const neutral = proportions()
let shapeDrift = 0
function checkShape() {
  const live = proportions()
  for (let i = 0; i < neutral.length; i++) {
    const error = Math.abs(live[i] / neutral[i] - 1)
    assert(error < 0.0001, 'arm proportions changed at pair ' + i + ' by ' + 100 * error + '%')
    shapeDrift = Math.max(shapeDrift, error)
  }
}

const history = [],
  maximum = {}
const readPose = () => Object.fromEntries(read.map(([label, get]) => [label, get()]))
const start = readPose()
// These points must remain on the same upper arm, even while the other
// sitter reaches across it. Distances allow for the camera-facing rotation.
const fixed = ['shoulder', 'seamTop', 'seamMid', 'seamBase', 'outerSleeve', 'bench']
let elbowDrift = 0,
  lengthDrift = 0
function checkSupport(pose) {
  elbowDrift = Math.max(elbowDrift, pose.elbow.distanceTo(start.elbow))
  assert(elbowDrift < 0.001, 'elbow slides across the table')
  for (const key of [...fixed, 'knuckle', 'watch', 'cuff']) {
    const ratio = pose[key].distanceTo(pose.elbow) / start[key].distanceTo(start.elbow)
    lengthDrift = Math.max(lengthDrift, Math.abs(ratio - 1))
    assert(Math.abs(ratio - 1) < 0.0001, 'length changed from elbow to ' + key)
  }
}
let contact = 0
for (let f = 0; f <= 300; f++) {
  const t = Math.min(f, 300 - f)
  group.draw(null, { x: 0, y: 0, dawn: 0 }, true, 2, t / 200, 0)
  checkShape()
  const pose = readPose()
  checkSupport(pose)
  if (f <= 150) {
    history.push(pose)
    inspect(sitters)
    inspect(forearm)
    inspect(arm)
    for (const k in pose) maximum[k] = Math.max(maximum[k] || 0, pose[k].distanceTo(history[0][k]))
    if (t >= 59 && t <= 68) contact = Math.max(contact, pose.finger.distanceTo(pose.mark))
  } else {
    for (const k in pose) assert(pose[k].distanceTo(history[t][k]) < 1e-5, 'drift at ' + k)
  }
}
console.log(
  'Motion in world coordinates',
  Object.fromEntries(Object.entries(maximum).map(([k, v]) => [k, v.toFixed(2)])),
  'tip to target (interpolated)',
  contact.toFixed(2),
)
for (const key of ['glass', 'rim', 'brass', 'trim', 'braid', 'placket', 'collar'])
  assert(maximum[key] < 0.01, key + ' moves with wrist')
assert(contact < 0.05, 'finger loses contact')
assert(history[60].knuckle.y - history[0].knuckle.y > 14, 'the fist must still lift')
for (const key of ['left', 'leftHand', 'center', 'right', 'watch'])
  assert(maximum[key] > 2, key + ' has no independent movement')
// Sweep through the end of the wipe with the pointer at the limits of its travel.
// These angle checks also cover sections of the relief hidden by the incoming desk.
for (const [width, height, sx, sy] of [
  [390, 844, -1, 1],
  [820, 1180, 1, -1],
  [1940, 838, 1, 1],
  [1280, 800, -1, -1],
]) {
  globalThis.innerWidth = width
  globalThis.innerHeight = height
  group.layOut()
  for (let i = 0; i <= 96; i++) {
    group.draw(null, { x: sx, y: sy, dawn: 0 }, true, i / 30, i / 100, 0)
    inspect(sitters)
    inspect(forearm)
    inspect(arm)
    checkShape()
    const pose = readPose()
    checkSupport(pose)
    const gap = pose.finger.project(group.camera).sub(pose.mark.project(group.camera))
    if (i >= 30 && i <= 34)
      assert(Math.hypot(gap.x * width, gap.y * height) / 2 < 0.1, 'visible gap on watch')
  }
}
console.log('Checked 301 poses and four 97-frame sweeps for mesh folds and watch contact.')

console.log(
  neutral.length +
    ' arm ratios per pose. Maximum relative drift: ' +
    (100 * shapeDrift).toPrecision(3) +
    '%',
)
console.log('Pivot drift (world units)', elbowDrift, 'maximum length drift (%)', 100 * lengthDrift)
