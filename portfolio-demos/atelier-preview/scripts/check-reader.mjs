import assert from 'node:assert/strict'
import * as T from 'three'
import { makeRig } from '../src/pose.js'

// Isolate skinning from the camera. One world unit is one source pixel.
const world = (x, y) => new T.Vector3(x - 836, 470.5 - y, 0)
const rig = makeRig(0, world)
const points = [[1107, 350], [1268, 583], [1216, 695], [1430, 814], [1192, 757], [925, 795]]
const geometry = new T.BufferGeometry()
geometry.setAttribute('uv', new T.Float32BufferAttribute(points.flatMap(([x, y]) => [x / 1672, 1 - y / 941]), 2))
geometry.setFromPoints(points.map(([x, y]) => world(x, y)))
const body = rig.attach(geometry, new T.MeshBasicMaterial())
const hand = rig.attach(geometry.clone(), new T.MeshBasicMaterial(), true)
function displacement(mesh, i) {
  return mesh.getVertexPosition(i, new T.Vector3()).sub(world(...points[i]))
}
function sample(p, time) {
  rig.animate(p, time)
  rig.root.updateMatrixWorld(true)
  const [chin, brooch, waist, book, sleeve] = points.slice(0, 5).map((_, i) => displacement(body, i))
  assert(Math.abs(chin.y - brooch.y) < 2.5, 'chin and neckline drift apart')
  assert(waist.distanceTo(brooch) < 1.5, 'bodice stretches')
  assert(book.length() < 1e-5, 'book follows sleeve')
  assert(sleeve.distanceTo(displacement(hand, 4)) < 1e-5, 'forearm separates at sleeve')
  return displacement(hand, 5)
}
const initial = sample(0, 0)
let maxLift = 0, maxSlide = 0
for (let i = 0; i <= 220; i++) {
  const p = (110 - Math.abs(110 - i)) / 200
  const delta = sample(p, i / 30).sub(initial)
  maxLift = Math.max(maxLift, delta.y)
  maxSlide = Math.max(maxSlide, -delta.x)
}
// On this flat test plane both motions span about 18 px before projection.
assert(maxLift > 16 && maxSlide > 16, 'fingers must still lift and slide')
assert(sample(0, 0).distanceTo(initial) < 1e-5, 'pose drifts after reversal')
console.log('Reader checks passed for lift, contact, slide and reversal.')
