import * as T from 'three'
import { group, shape, ring, turned, artwork, circle, compass, contact, alloy, tau } from './craft.js'

// The engraved face of the seal shares the star on the watch and sandglass.
function imprint(c) {
  const ground = c.createLinearGradient(-364, -421, 183, 416)
  ground.addColorStop(0, '#fff2b9')
  ground.addColorStop(0.56, '#d89754')
  ground.addColorStop(1, '#794428')
  circle(c, 500, ground)
  for (const r of [325, 391, 466]) circle(c, r, '#562e1a', 8)
  for (let n = 0; n < 36; n++) {
    circle(c, 12, '#673521', 0, 0, -424)
    c.rotate(tau / 36)
  }
  compass(c, 310, '#fff2b6', '#74401c', 16)
  circle(c, 44, '#63301e')
}
export function seal(root) {
  const h = group(root)
  contact(root, 0.133, -0.27, 2, 2, 0.53)
  contact(root, -0.09, -0.54, 1.35, 0.74, 0.73)
  const gold = alloy(0xefbb67, 0.18),
    dark = alloy(0x583126, 0.27)
  const handle = alloy(0x0c4143, 0.34, 14)
  turned(
    h,
    [
      [0, -0.86],
      [0.344, -0.86],
      [0.367, -0.83],
      [0.367, -0.684],
      [0.35, -0.655],
      [0.272, -0.645],
      [0.27, -0.621],
      [0.186, -0.594],
      [0.144, -0.523],
      [0.116, -0.395],
      [0.115, -0.31],
      [0.18, -0.293],
      [0.16, -0.246],
      [0, -0.21],
    ],
    gold,
  )
  turned(
    h,
    [
      [0.114, -0.28],
      [0.132, -0.187],
      [0.152, -0.09],
      [0.203, 0.036],
      [0.26, 0.167],
      [0.267, 0.205],
      [0.239, 0.253],
      [0.221, 0.292],
      [0.237, 0.37],
      [0.296, 0.46],
      [0.31, 0.546],
      [0.281, 0.68],
      [0.206, 0.75],
      [0.115, 0.776],
      [0.01, 0.783],
    ],
    handle,
  )
  for (const [r, t, y] of [
    [0.36, 0.017, -0.712],
    [0.35, 0.018, -0.823],
    [0.25, 0.015, -0.617],
    [0.133, 0.022, -0.437],
    [0.157, 0.03, -0.24],
    [0.148, 0.012, -0.15],
    [0.265, 0.016, 0.187],
    [0.237, 0.019, 0.266],
    [0.224, 0.013, 0.319],
    [0.221, 0.014, 0.729],
    [0.124, 0.016, 0.769],
  ])
    ring(h, r, t, gold, 0, y).rotation.x = tau / 4
  turned(
    h,
    [
      [0.099, 0.758],
      [0.115, 0.79],
      [0.08, 0.824],
      [0.066, 0.842],
      [0.067, 0.876],
      [0.034, 0.902],
      [0, 0.91],
    ],
    gold,
  )
  turned(
    h,
    [
      [0.367, -0.8],
      [0.369, -0.78],
      [0.365, -0.743],
      [0.367, -0.737],
    ],
    dark,
  )
  const stamp = new T.MeshBasicMaterial({ map: artwork(768, imprint) })
  shape(h, new T.CircleGeometry(0.342, 80), stamp, 0, -0.861).rotation.x = tau / 4
  return (t, turn, m) => {
    h.rotation.set(-0.68 + 0.13 * m.y + 0.35 * turn, 0.12 + m.x * 0.24, -0.66 + 0.69 * turn)
  }
}

// A model of the same three bays pictured on the council plan. Open
// archways and a second row of columns give a readable side elevation.
export function modelArcade(root) {
  const model = group(root)
  contact(root, 0.11, -0.43, 2.6, 1.23, 0.78)
  contact(root, 0.04, -0.54, 2.3, 0.61, 0.8)
  const stone = alloy(0xe0d5bc, 0.47),
    gold = alloy(0xdfa858, 0.21),
    bronze = alloy(0x93603b, 0.33),
    walnut = alloy(0x382016, 0.5)
  const beam = (width, h, d, y, mat) => shape(model, new T.BoxGeometry(width, h, d), mat, 0, y)
  beam(1.93, 0.072, 0.903, -0.56, bronze)
  beam(1.89, 0.039, 0.86, -0.514, gold)
  beam(1.83, 0.075, 0.823, -0.475, walnut)
  beam(1.78, 0.04, 0.78, -0.416, stone)
  const column = [
    [0.089, -0.41],
    [0.089, -0.36],
    [0.073, -0.35],
    [0.075, -0.314],
    [0.058, -0.3],
    [0.049, 0.112],
    [0.067, 0.132],
    [0.082, 0.17],
    [0.08, 0.2],
  ]
  const shaft = alloy(0xe2c796, 0.37, 15)
  for (const z of [-0.29, 0.29]) {
    for (const x of [-0.78, -0.26, 0.26, 0.78]) {
      const post = group(model)
      post.position.set(x, 0, z)
      turned(post, column, shaft, 36)
      for (const y of [-0.34, 0.127]) ring(post, 0.068, 0.011, gold, 0, y).rotation.x = tau / 4
      shape(post, new T.BoxGeometry(0.166, 0.044, 0.166), stone, 0, 0.183)
    }
    for (const x of [-0.52, 0, 0.52]) {
      const arc = new T.Shape()
      arc.moveTo(-0.26, 0)
      arc.lineTo(-0.208, 0)
      arc.absarc(0, 0, 0.208, Math.PI, 0, true)
      arc.lineTo(0.26, 0)
      arc.lineTo(0.26, 0.261)
      arc.lineTo(-0.26, 0.261)
      shape(
        model,
        new T.ExtrudeGeometry(arc, {
          depth: 0.132,
          bevelThickness: 0.004,
          bevelSize: 0.004,
          bevelSegments: 2,
          curveSegments: 28,
        }),
        bronze,
        x,
        0.194,
        z - 0.066,
      )
      shape(model, new T.TorusGeometry(0.225, 0.016, 10, 64, Math.PI), gold, x, 0.199, z + Math.sign(z) * 0.068)
      shape(model, new T.BoxGeometry(0.049, 0.074, 0.167), stone, x, 0.429, z)
    }
  }
  beam(1.85, 0.042, 0.87, 0.47, gold)
  beam(1.791, 0.075, 0.816, 0.526, walnut)
  beam(1.9, 0.042, 0.88, 0.585, gold)
  beam(1.69, 0.015, 0.705, 0.608, bronze)
  return (t, turn, m) => model.rotation.set(0.27 + 0.13 * m.y, -0.37 + 0.22 * m.x + turn * 0.41, -0.04)
}
