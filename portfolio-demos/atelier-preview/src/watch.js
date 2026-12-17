import * as T from 'three'
import {
  group,
  shape,
  turned,
  ring,
  sphere,
  contact,
  tau,
  artwork,
  circle,
  compass,
  alloy,
  crystal,
} from './craft.js'

const ink = '#192338',
  gilt = '#aa7835',
  ivory = '#fff7df'

// Draw at the dial's own scale. Only the raised steel parts cast shadows.
function porcelain(c) {
  const ground = c.createRadialGradient(-92, -78, 47, 0, 0, 495)
  for (const [stop, color] of [
    [0, '#fffdf2'],
    [0.72, '#f7eed9'],
    [0.92, '#ecdbb9'],
    [0.98, '#b68c5f'],
    [1, '#503615'],
  ])
    ground.addColorStop(stop, color)
  circle(c, 500, ground)
  for (const r of [277, 284, 408, 455, 465]) circle(c, r, r > 400 ? ink : gilt, r === 408 ? 3.8 : 2.3)
  // A recessed engine-turned centre.
  circle(c, 272, '#eee1c9')
  for (let i = 0; i < 120; i++) {
    c.beginPath()
    c.ellipse(124, 0, 141, 42, 0.22, 0, tau)
    c.lineWidth = 1.08
    c.strokeStyle = i % 2 ? '#fffcf4d0' : '#b1946c90'
    c.stroke()
    c.rotate(tau / 120)
  }
  circle(c, 219, '#fff9eb99')
  circle(c, 217, '#c1965c', 1.5)
  for (let j = 0; j < 60; j++) {
    const major = j % 5 === 0
    c.fillStyle = ink
    c.fillRect(major ? -6 : -2.35, -455, major ? 12 : 4.7, major ? 46 : 34)
    if (major) {
      circle(c, 10, ink, 0, 0, -433)
      circle(c, 6, '#e6b865', 0, 0, -433)
    }
    c.rotate(tau / 60)
  }
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = '#221b17'
  c.font = 'bold 96px "Times New Roman",serif'
  for (const n of ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']) {
    c.fillText(n, 0, -348, 139)
    c.rotate(tau / 12)
  }
  c.save()
  c.translate(0, -183)
  compass(c, 43, gilt, '#543519', 12)
  c.restore()
  c.fillStyle = '#53371d'
  c.font = 'italic 50px Georgia,serif'
  c.fillText('Atelier', 0, -102)
  c.font = '19px Georgia,serif'
  c.fillText('F I R E N Z E', 0, -62)
  // A cobalt and gold night-sky cartouche, echoing the celestial globe.
  c.save()
  c.translate(0, 141)
  circle(c, 101, '#714424')
  circle(c, 97, '#eaca86')
  circle(c, 87, '#11233b')
  for (const [x, y, r] of [
    [-48, -27, 5],
    [18, -53, 6],
    [53, 0, 5],
    [28, 25, 8],
    [-46, 20, 4],
    [-23, -49, 4],
    [0, 60, 4],
  ]) {
    c.save()
    c.translate(x, y)
    compass(c, r * 1.95, '#fee4a4', '#c6994e', 4)
    c.restore()
  }
  circle(c, 42, '#f6d079', 0, -8, 3)
  circle(c, 39, '#11233b', 0, 9, -9)
  c.restore()
}

function seal(c) {
  c.fillStyle = '#101d32'
  c.fillRect(-500, -500, 1000, 1000)
  for (let j = 0; j < 72; j++) {
    c.beginPath()
    c.ellipse(0, -155, 102, 289, 0, 0, tau)
    c.strokeStyle = j % 3 ? '#93612f' : '#cf994e'
    c.lineWidth = 1.8
    c.stroke()
    c.rotate(tau / 72)
  }
  for (const r of [272, 286, 453, 469]) circle(c, r, '#deae65', 4)
  circle(c, 266, '#0e2138')
  compass(c, 238, '#ffdf8e', '#a56d35', 16)
  circle(c, 32, '#f5d18c')
}

function hand(parent, length, width, z, material) {
  const holder = group(parent)
  const blade = new T.Shape()
  blade.moveTo(0, -0.108)
  blade.bezierCurveTo(-width * 1.28, -0.056, -width * 0.35, 0.061, -width * 0.4, 0.13)
  blade.lineTo(-width, length * 0.64)
  blade.lineTo(0, length)
  blade.lineTo(width, length * 0.64)
  blade.lineTo(width * 0.4, 0.13)
  blade.bezierCurveTo(width * 0.35, 0.061, width * 1.28, -0.056, 0, -0.108)
  const profile = new T.ExtrudeGeometry(blade, {
    depth: 0.006,
    bevelSegments: 2,
    bevelThickness: 0.003,
    bevelSize: 0.003,
  })
  shape(holder, profile, material, 0, 0, z)
  const shadow = new T.MeshBasicMaterial({ color: 0x412511, transparent: true, opacity: 0.27, depthWrite: false })
  shape(holder, profile, shadow, 0.012, -0.011, 0.121)
  const flute = new T.Shape()
  flute.moveTo(0, 0.108)
  flute.lineTo(-width * 0.41, length * 0.64)
  flute.lineTo(0, length * 0.93)
  flute.lineTo(width * 0.41, length * 0.64)
  shape(holder, new T.ShapeGeometry(flute), new T.MeshBasicMaterial({ color: 0xceb079 }), 0, 0, z + 0.011)
  return holder
}

export function watch(parent) {
  const w = group(parent)
  contact(parent, 0.18, -0.28, 2.96, 2.78, 0.64)
  contact(parent, 0.048, -0.086, 2.31, 2.26, 0.91)
  const bronze = alloy(0xb77a43, 0.31),
    gold = alloy(0xf3c980, 0.14)
  const fluted = alloy(0xdca461, 0.23, 144),
    steel = alloy(0x11294e, 0.32)
  const casework = turned(
    w,
    [
      [0, -0.179],
      [0.703, -0.179],
      [0.822, -0.15],
      [0.898, -0.109],
      [0.925, -0.08],
      [0.929, 0.061],
      [0.895, 0.092],
      [0.851, 0.106],
      [0, 0.106],
    ],
    bronze,
    160,
  )
  casework.rotation.x = Math.PI / 2
  turned(
    w,
    [
      [0.916, -0.072],
      [0.936, -0.062],
      [0.936, 0.04],
      [0.923, 0.057],
    ],
    fluted,
    320,
  ).rotation.x = Math.PI / 2
  for (const [radius, size, z, mat] of [
    [0.907, 0.033, -0.088, gold],
    [0.906, 0.032, 0.069, gold],
    [0.863, 0.048, 0.091, bronze],
    [0.843, 0.028, 0.122, gold],
    [0.801, 0.016, 0.119, steel],
    [0.789, 0.009, 0.128, gold],
    [0.768, 0.034, -0.166, gold],
  ])
    ring(w, radius, size, mat, 0, 0, z)
  shape(
    w,
    new T.CircleGeometry(0.793, 152),
    new T.MeshBasicMaterial({ map: artwork(1536, porcelain) }),
    0,
    0,
    0.114,
  )
  const back = shape(
    w,
    new T.CircleGeometry(0.759, 144),
    new T.MeshBasicMaterial({ map: artwork(1024, seal) }),
    0,
    0,
    -0.181,
  )
  back.rotation.y = Math.PI
  const pendant = turned(
    w,
    [
      [0.082, 0.887],
      [0.105, 0.916],
      [0.105, 0.941],
      [0.072, 0.957],
      [0.062, 0.965],
      [0.081, 0.98],
      [0.08, 0.994],
      [0.052, 1],
      [0.048, 1.094],
    ],
    bronze,
    48,
  )
  const crown = turned(
    w,
    [
      [0.049, 1],
      [0.082, 1.02],
      [0.098, 1.046],
      [0.101, 1.07],
      [0.087, 1.094],
      [0.058, 1.108],
      [0.002, 1.109],
    ],
    alloy(0xe7b16c, 0.18, 30),
  )
  pendant.position.z = crown.position.z = -0.005
  ring(w, 0.095, 0.014, gold, 0, 0.944).rotation.x = tau / 4
  ring(w, 0.154, 0.023, gold, 0, 1.127, -0.016).scale.y = 1.08
  for (const y of [0.95, 1.012, 1.102]) ring(w, 0.064, 0.012, gold, 0, y).rotation.x = tau / 4

  const hour = hand(w, 0.461, 0.049, 0.143, steel)
  const minute = hand(w, 0.663, 0.031, 0.17, steel)
  const second = group(w)
  const red = alloy(0x902f1f, 0.4)
  shape(second, new T.BoxGeometry(0.011, 0.846, 0.008), red, 0, 0.273, 0.2)
  ring(second, 0.032, 0.008, red, 0, -0.174, 0.2)
  second.name = 'dissolveOrigin'
  const tip = new T.Object3D()
  tip.name = 'secondTip'
  tip.position.set(0, 0.696, 0.2)
  second.add(tip)
  sphere(w, 0.061, gold, 0, 0, 0.209).scale.z = 0.52
  sphere(w, 0.029, steel, 0, 0, 0.235).scale.z = 0.38
  // Keep the crystal above the rotating steel tip and the central cap.
  const cover = turned(
    w,
    [
      [0.793, 0.131],
      [0.786, 0.161],
      [0.739, 0.203],
      [0.639, 0.223],
      [0.49, 0.237],
      [0.311, 0.25],
      [0.16, 0.261],
      [0, 0.267],
    ],
    crystal(true),
    128,
  )
  cover.rotation.x = tau / 4
  cover.renderOrder = 5
  return (t, turn, mouse, sweepTurn) => {
    w.rotation.set(0.16 + mouse.y * 0.11, -0.215 + mouse.x * 0.15, 0.398 + turn * 0.82)
    const date = new Date()
    const s = (date.getSeconds() + date.getMilliseconds() / 1000) / 60
    second.rotation.z = -(s + sweepTurn) * tau
    minute.rotation.z = (-(date.getMinutes() + s) * tau) / 60
    hour.rotation.z = (-(date.getHours() + (date.getMinutes() + s) / 60) * tau) / 12
  }
}
