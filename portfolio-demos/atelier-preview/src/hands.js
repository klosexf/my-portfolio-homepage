// Overture only. Measurements below are in the coordinates of the 1672×941
// painting. The arm, its joints and the print contact use the same bind pose.
import * as T from 'three'
import { ramp } from './pose.js'
import { mountCamera } from './instant.js'
import { sweep } from './movement.js'

const lerp = T.MathUtils.lerp
// Each station gives the distance along the limb, its axis, the fractional
// cross section in profile, the shift along the arm and the rise of the wrist.
// Keep the volume of the forearm near the elbow and taper over the radius.
const leftArm = [
  [418, 371, 1, 0, 0],
  [466, 366, 0.91, 0, 0],
  [505, 363, 0.84, 0, 0],
  [555, 359, 0.76, 0, 0],
  [597, 356, 0.72, -1, 1],
  [640, 349, 0.724, -2, 2],
  [661, 348, 0.706, -3, 2],
  [687, 343, 0.69, -3, 1],
  [710, 341, 0.68, -2, -1],
  [731, 345, 0.7, 0, -1],
  [759, 348, 0.735, 0, 0],
]
// The fitted sleeve ends close to the elbow. Put the articulation under
// its cuff and preserve wrist volume as the hand opens toward the paper.
const rightArm = [
  [250, 419, 1, 0, 0],
  [330, 420, 1, 0, 0],
  [405, 424, 1, 8, 0],
  [473, 423, 0.995, 18, 0],
  [509, 408, 0.98, 16, 0],
  [568, 398, 0.946, 5, 0],
  [609, 382, 0.91, -2, 0],
  [648, 366, 0.884, -5, 0],
  [668, 358, 0.854, -6, 0],
  [699, 348, 0.823, -5, 0],
  [735, 356, 0.837, -1, 0],
  [759, 358, 0.85, 0, 0],
]
function profile(rows, s, n) {
  // C1 interpolation across the breaks at the cuff and the carpus.
  let i = 1
  while (i < rows.length - 1 && rows[i][0] < s) ++i
  const a = rows[i - 1],
    b = rows[i],
    lo = rows[Math.max(0, i - 2)],
    hi = rows[Math.min(i + 1, rows.length - 1)]
  const span = b[0] - a[0],
    t = T.MathUtils.clamp((s - a[0]) / span, 0, 1)
  return (
    lerp(a[n], b[n], t * t * (3 - 2 * t)) +
    t *
      (1 - t) *
      span *
      (((1 - t) * (b[n] - lo[n])) / (b[0] - lo[0]) - (t * (hi[n] - a[n])) / (hi[0] - a[0]))
  )
}

export function handBind(left, world, plane) {
  const rows = left ? leftArm : rightArm,
    sign = left ? 1 : -1
  return (x, y, z = plane) => {
    if (left && x < 412 && y > 280) return mountCamera(world, x, y, z)
    const s = left ? x : 1590 - x
    if (s <= rows[0][0] || y < 265 || y > (left ? 475 : 498)) return world(x, y, z)
    const f = ramp(265, left ? 306 : 348, y) * ramp(left ? 444 : 498, left ? 399 : 464, y)
    const axis = profile(rows, s, 1),
      scale = profile(rows, s, 2)
    const delta = y - axis
    const px = x + sign * profile(rows, s, 3) * f
    const py = y + f * ((scale - 1) * delta + profile(rows, s, 4))
    // Convex relief over the wrist, falling off at the edge. Keep the
    // thumb's contact plane exactly at the front edge of the paper.
    const relief = 10 * ramp(475, 575, s) * ramp(733, 666, s) * Math.max(0, 1 - (delta / 30) ** 2)
    return world(px, py, z + relief * f)
  }
}

// Give the small articulating parts more vertices without tessellating
// entire figures at fingertip density.
export function jointGrid(start, end, near, far) {
  const a = []
  function add(x, y, step) {
    const n = Math.ceil((y - x) / step)
    for (let i = 0; i < n; i++) a.push(lerp(x, y, i / n))
  }
  add(start, near, 5.5)
  add(near, far, 1.45)
  add(far, end, 5.5)
  a.push(end)
  return a
}

// Transverse sections of the index finger from the knuckle to the pulp.
// Last sections turn under the tip; only the dorsal surface is visible in
// the original grip. Sample inside that edge, never from the old paper.
const leftIndexUV = [
  [
    [695, 315],
    [695, 330],
  ],
  [
    [704, 310],
    [705, 331],
  ],
  [
    [714, 307.4],
    [712, 334.5],
  ],
  [
    [723, 312],
    [721, 334.8],
  ],
  [
    [733, 316],
    [729, 335],
  ],
  [
    [742, 320.7],
    [735, 336.5],
  ],
  [
    [746, 327],
    [739, 338.3],
  ],
  [
    [750, 333],
    [741, 339],
  ],
  [
    [753, 339.6],
    [742, 339.8],
  ],
  [
    [753, 343],
    [742, 343],
  ],
  [
    [751.7, 345.6],
    [743.4, 345.6],
  ],
  [
    [748, 347.5],
    [747.2, 347.5],
  ],
]
const rightIndexUV = [
  [
    [902, 319],
    [900, 335],
  ],
  [
    [894, 313],
    [891, 338],
  ],
  [
    [885, 310.5],
    [886, 341],
  ],
  [
    [876, 314],
    [877, 343.5],
  ],
  [
    [865, 318],
    [870, 343.9],
  ],
  [
    [852, 323.4],
    [860.5, 344.4],
  ],
  [
    [848.4, 331],
    [855, 345.6],
  ],
  [
    [844, 339],
    [852, 347],
  ],
  [
    [841.2, 345],
    [851, 348.2],
  ],
  [
    [840.7, 350],
    [851, 350],
  ],
  [
    [842, 353.4],
    [850, 353.4],
  ],
  [
    [845.5, 355],
    [846, 355],
  ],
]

export function fitFingers(left, tex, bind, wrist, origin, plane) {
  const rings = left ? leftIndexUV : rightIndexUV
  const pivot = left ? [710, 321] : [882, 326]
  const joint = left ? [737, 327] : [858, 332]
  const a = bind(...pivot),
    b = bind(...joint)
  const knuckle = new T.Bone(),
    tip = new T.Bone()
  tip.position.copy(b).sub(a)
  knuckle.add(tip)
  const cols = 18,
    rows = 66
  const shape = new T.PlaneGeometry(1, 1, cols, rows)
  const { position, uv } = shape.attributes
  const ids = [],
    weights = [],
    colors = []
  const curve = (side) =>
    new T.CatmullRomCurve3(
      rings.map((pair) => new T.Vector3(...pair[side], 0)),
      false,
      'catmullrom',
      0.45,
    )
  const outer = curve(0),
    inner = curve(1)
  const outline = left
    ? contour([
        [695, 315, 695, 330],
        [704, 310, 705, 331],
        [714, 307, 712, 333],
        [723, 311, 720, 333],
        [733, 315, 728, 334],
        [742, 320, 733, 336],
        [747, 327, 737.5, 340],
        [751, 334, 741, 343],
        [754, 340, 744, 348],
        [755, 345, 747, 352],
        [754, 350, 750, 353],
        [752.3, 352, 751.6, 352.3],
      ])
    : contour([
        [902, 319, 900, 335],
        [894, 313, 891, 338],
        [885, 309.5, 886, 342],
        [876, 313, 877, 341],
        [865, 317.5, 869, 341],
        [853, 323, 862, 343],
        [848, 330, 857, 347],
        [843, 338, 853, 352],
        [839, 345, 849, 357],
        [837, 351, 845, 361],
        [837.5, 357, 843, 362.5],
        [840.2, 361.2, 841, 361.6],
      ])
  function contour(arr) {
    return [0, 2].map(
      (i) =>
        new T.CatmullRomCurve3(
          arr.map((r) => new T.Vector3(r[i], r[i + 1], 0)),
          false,
          'catmullrom',
          0.45,
        ),
    )
  }
  for (let j = 0; j <= rows; j++) {
    const v = j / rows,
      h = v * (rings.length - 1)
    const front = outer.getPoint(v),
      back = inner.getPoint(v)
    const top = outline[0].getPoint(v),
      bottom = outline[1].getPoint(v)
    const fold = ramp(3.6, 6.35, h)
    for (let i = 0; i <= cols; i++) {
      const u = i / cols,
        id = j * (cols + 1) + i
      const x = lerp(front.x, back.x, 0.025 + u * 0.9),
        y = lerp(front.y, back.y, 0.025 + u * 0.9)
      const round = Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)) * ramp(11, 8, h)
      // Cross sections in the plane of the flexed index. Turn the
      // pad towards the paper so the last phalanx is not a flat cut.
      const point = top.clone().lerp(bottom, u)
      const pt = bind(point.x, point.y, plane - 6 + round * 4).sub(a)
      position.setXYZ(id, pt.x, pt.y, pt.z)
      const sy = left ? 339.1 : 348
      const ty = y > sy ? sy - (y - sy) * 0.53 : y
      uv.setXY(id, x / 1672, 1 - ty / 941)
      const shade = (1 - 0.04 * ramp(8, 11, h)) * (0.87 + 0.13 * round) * (1 - 0.2 * ramp(0.63, 0.98, u))
      const edge = ramp(0, 0.145, Math.min(u, 1 - u)) * ramp(11, 10.4, h)
      colors.push(shade, shade, shade, edge)
      ids.push(0, 1, 0, 0)
      weights.push(1 - fold, fold, 0, 0)
    }
  }
  shape.setAttribute('skinIndex', new T.Uint16BufferAttribute(ids, 4))
  shape.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  shape.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
  const surface = new T.MeshBasicMaterial({
    map: tex,
    vertexColors: true,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    depthTest: false,
  })
  const finger = new T.SkinnedMesh(shape, surface)
  // Three's attached bind mode cancels the current mesh transform. The
  // origin in the wrist hierarchy is thus also the skin's local origin.
  finger.add(knuckle)
  finger.bind(new T.Skeleton([knuckle, tip]))
  finger.position.copy(a).sub(origin)
  wrist.add(finger)
  // The next finger is curled further towards the palm. It follows
  // the index with less excursion, visible in the crook of the pinch.
  const support = surface.clone()
  support.color.setRGB(0.63, 0.52, 0.47)
  const middle = new T.SkinnedMesh(shape, support)
  const proximal = new T.Bone(),
    distal = new T.Bone()
  distal.position.copy(tip.position)
  proximal.add(distal)
  middle.add(proximal)
  middle.bind(new T.Skeleton([proximal, distal]))
  middle.frustumCulled = false
  middle.renderOrder = 1
  middle.scale.set(0.79, 0.9, 1)
  middle.position.copy(finger.position)
  middle.position.y -= left ? 4 : 6
  middle.position.z -= 12
  middle.position.x += left ? -5 : 4
  wrist.add(middle)
  finger.renderOrder = 2
  finger.frustumCulled = false
  return (p, t) => {
    const open = left ? sweep(p, 0.397, 0.534) : 1 - sweep(p, 0.206, 0.372)
    const flex = left ? sweep(p, 0.424, 0.573) : 1 - sweep(p, 0.264, 0.383)
    const sign = left ? 1 : -1
    knuckle.rotation.z = sign * open * ((left ? 0.173 : 0.245) + 0.012 * Math.sin(t * 1.62))
    tip.rotation.z = sign * flex * (left ? 0.263 : 0.389)
    knuckle.rotation.y = sign * open * 0.06
    proximal.rotation.z = sign * (-0.103 + open * 0.145)
    distal.rotation.z = sign * (-0.5 + flex * 0.2)
  }
}
