import * as T from 'three'
import { group, shape, disc, ring, sphere, turned, alloy, tau } from './craft.js'
import { sweep } from './movement.js'

// One pitch for all wheels, including the addendum. The holes are cut
// before bevelling so that the second train can be seen in the gaps.
function cog(teeth, spokes) {
  const r = teeth * 0.0103
  const outline = new T.Shape()
  const angle = tau / teeth
  for (let i = 0; i < teeth; i++) {
    for (const [f, offset] of [
      [-0.5, -0.012],
      [-0.292, -0.012],
      [-0.142, 0.013],
      [0.142, 0.013],
      [0.292, -0.012],
    ]) {
      const a = angle * (i + f)
      const x = (r + offset) * Math.cos(a),
        y = (r + offset) * Math.sin(a)
      if (!i && f === -0.5) outline.moveTo(x, y)
      else outline.lineTo(x, y)
    }
  }
  for (let i = 0; i < spokes; i++) {
    const a = (tau * i) / spokes,
      b = a + tau / spokes
    const cut = new T.Path()
    cut.absarc(0, 0, r - 0.055, a + 0.09, b - 0.09, false)
    cut.absarc(0, 0, 0.29 * r, b - 0.246, a + 0.246, true)
    cut.closePath()
    outline.holes.push(cut)
  }
  return new T.ExtrudeGeometry(outline, {
    depth: 0.029,
    curveSegments: 8,
    bevelSegments: 2,
    bevelSize: 0.0033,
    bevelThickness: 0.0034,
  })
}

function crown(parent, metal) {
  const rim = group(parent)
  const rail = turned(
    rim,
    [
      [1.059, -0.145],
      [1.075, -0.09],
      [1.074, -0.06],
      [1.058, -0.045],
      [1.037, -0.041],
      [1.031, -0.029],
      [1.007, -0.017],
      [0.91, -0.017],
      [0.885, -0.032],
      [0.883, -0.099],
      [0.903, -0.145],
    ],
    metal.brass,
    144,
  )
  rail.rotation.x = Math.PI / 2
  ring(rim, 1.046, 0.012, metal.gold, 0, 0, -0.033)
  ring(rim, 0.901, 0.008, metal.gold, 0, 0, -0.014)
  ring(rim, 0.884, 0.006, metal.ink, 0, 0, -0.023)
  ring(rim, 1.013, 0.004, metal.ink, 0, 0, -0.016)
  const etch = new T.InstancedMesh(
    new T.BoxGeometry(1, 1, 1),
    new T.MeshBasicMaterial({ color: 0x140801 }),
    192,
  )
  const pin = new T.Object3D()
  for (let i = 0; i < etch.count; i++) {
    const a = (i * tau) / etch.count,
      major = i % 12 === 0
    pin.rotation.z = a
    const r = major ? 0.956 : 0.979
    pin.position.set(r * Math.cos(a), r * Math.sin(a), -0.016)
    pin.scale.set(major ? 0.088 : i % 3 ? 0.023 : 0.042, major ? 0.012 : 0.005, 0.004)
    pin.updateMatrix()
    etch.setMatrixAt(i, pin.matrix)
  }
  rim.add(etch)
  return rim
}

export function escapement(scene, panels, u) {
  const metal = {
    gold: alloy(0xffd993, 0.124),
    brass: alloy(0xc48a4b, 0.23),
    ink: alloy(0x143c32, 0.46),
    jewel: alloy(0x46e7b3, 0.148),
  }
  // Blue-black enamel is less reflective than the polished bevels.
  metal.ink.fragmentShader = metal.ink.fragmentShader.replace(
    'gl_FragColor=vec4(colour,1.);',
    'gl_FragColor=vec4(colour*vec3(.197,.33,.298)+vec3(.012,.022,.019),1.);',
  )
  const frame = group(scene),
    train = group(frame)
  const rim = crown(frame, metal)
  const plate = group(train)
  disc(plate, 0.921, 0.039, metal.ink, 0, 0, -0.235)
  for (let i = 0; i < 6; i++) ring(plate, 0.31 + 0.113 * i, 0.004, metal.brass, 0, 0, -0.209)
  const gears = []
  const masters = new Map()
  function bearing(parent, r, z) {
    disc(parent, r, 0.04, metal.ink, 0, 0, z)
    ring(parent, r * 0.79, r * 0.116, metal.gold, 0, 0, z + 0.018)
    sphere(parent, r * 0.571, metal.jewel, 0, 0, z + 0.022).scale.z = 0.53
  }
  function wheel(teeth, spokes, x, y, depth, ratio, phase, material) {
    if (!masters.has(teeth)) masters.set(teeth, cog(teeth, spokes))
    const r = teeth * 0.0103
    const body = group(train)
    body.position.set(x, y, depth)
    shape(body, masters.get(teeth), material)
    ring(body, r - 0.036, 0.004, metal.gold, 0, 0, 0.03)
    ring(body, r - 0.047, 0.0029, metal.ink, 0, 0, 0.03)
    bearing(body, 0.202 * r, 0.047)
    gears.push({ body, ratio, phase, x, y, depth })
  }
  wheel(38, 6, 0, 0, -0.108, 1, 0, metal.gold)
  for (const [n, teeth] of [26, 18, 26, 18, 26, 18].entries()) {
    const a = (tau * n) / 6 + 0.37
    const d = (38 + teeth) * 0.0103
    wheel(
      teeth,
      teeth === 26 ? 5 : 4,
      d * Math.cos(a),
      d * Math.sin(a),
      -0.108,
      -38 / teeth,
      a + (Math.PI - -a * 38) / teeth,
      teeth === 26 ? metal.brass : metal.gold,
    )
  }
  for (let i = 0; i < 3; i++) {
    const a = (tau * i) / 3 - 0.244
    wheel(38, 6, 0.506 * Math.cos(a), 0.506 * Math.sin(a), -0.19, -0.37, a, metal.brass)
  }
  const needle = group(frame)
  const pointer = new T.Shape()
  pointer.moveTo(-0.193, 0)
  pointer.lineTo(-0.142, 0.037)
  pointer.lineTo(0.064, 0.019)
  pointer.lineTo(0.705, 0.009)
  pointer.lineTo(0.816, 0)
  pointer.lineTo(0.705, -0.009)
  pointer.lineTo(0.064, -0.019)
  pointer.lineTo(-0.142, -0.037)
  pointer.closePath()
  shape(
    needle,
    new T.ExtrudeGeometry(pointer, {
      depth: 0.013,
      bevelSize: 0.007,
      bevelThickness: 0.005,
      bevelSegments: 3,
    }),
    metal.gold,
  )
  shape(
    needle,
    new T.BoxGeometry(0.657, 0.009, 0.005),
    new T.MeshBasicMaterial({ color: 0xbeffdf }),
    0.368,
    0,
    0.019,
  )
  bearing(needle, 0.072, 0.031)
  const rimPoints = Array.from({ length: 16 }, () => new T.Vector3())
  const tip = new T.Vector3()
  return (p, point) => {
    const dial = u.dial.value
    const a = u.aspect.value
    const dolly = sweep(p, 0.013, 0.485, 0.47, 0.546),
      spill = sweep(p, 0.43, 0.791, 0.48, 0.36)
    const peak = Math.min(0.452, a * 0.463)
    const r = T.MathUtils.lerp(dial.z / 0.828, peak, dolly)
    const x = T.MathUtils.lerp(dial.x, 0.5, dolly),
      y = T.MathUtils.lerp(dial.y, 0.5, dolly)
    frame.position.set((x - 0.5) * a, y - 0.5, 0)
    frame.scale.setScalar(r)
    const bank = Math.sin(Math.PI * dolly)
    frame.rotation.set(-0.29 * bank, 0.59 * bank, 0.518 * bank)
    const wind = sweep(p, 0.063, 0.745, 0.39, 0.48)
    const hand = 0.656 - tau * wind * 1.17
    needle.rotation.z = hand
    const length = 1 - sweep(p, 0.486, 0.673)
    needle.visible = length > 0
    needle.scale.setScalar(Math.max(0.0001, length))
    rim.position.z = (1.08 * spill) / r
    rim.rotation.z = -0.55 * wind
    rim.visible = spill < 0.877
    train.rotation.z = -0.23 + 0.72 * wind
    plate.position.z = -0.108 * spill
    gears.forEach(({ body, ratio, phase, x, y, depth }, i) => {
      const run = sweep(p, 0.439 + 0.034 * (i % 4), 0.774 + 0.017 * (i % 4), 0.43, 0.51)
      body.rotation.z = phase - 4.42 * ratio * wind
      body.position.set(x * (1 + run * 0.86), y * (1 + run * 0.86), depth + (i ? run * 0.82 : -run * 0.254))
      body.scale.setScalar(i ? 1 : 1 - 0.98 * run)
    })
    u.movement.value.set(x, y, 0.822 * r)
    point.watch.set(x, 1 - y, (0.822 * r) / a)
    // Perspective divide the same set of points for the gold hand and
    // the 16 luminous marks. They stay attached even at maximum bank.
    const project = (v, theta, r, z = 0) => {
      v.set(r * Math.cos(theta), r * Math.sin(theta), z)
        .applyEuler(frame.rotation)
        .multiplyScalar(frame.scale.x)
      v.add(frame.position)
      v.set(0.5 + v.x / (a * (1 - v.z)), 0.5 - v.y / (1 - v.z), 1 / (1 - v.z))
      return v
    }
    const needleTip = project(tip, hand, length * 0.816, 0.016 * length)
    u.sweepTip.value.set(needleTip.x, 1 - needleTip.y)
    for (let i = 0; i < 16; i++) project(rimPoints[i], -tau * (i / 16 - 0.375) - 0.519 * wind, 0.822)
    point.watch.marks = rimPoints
  }
}
