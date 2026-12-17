import { sweep } from './movement.js'

// The ink study and interactive document share the same drawing and text.
// All branch hit areas use the same 1400 × 750 coordinates as the engraving.
export const subject = '王室画廊开放案'
export const topics = ['开放范围', '经费来源', '入场分流']
export const leaves = ['全城市民免费参观', '王室金库拨款', '受邀者走第三道门']
export const centres = [315, 700, 1085]
export function plan(canvas, data = leaves.slice()) {
  canvas.width = 1400
  canvas.height = 750
  const c = canvas.getContext('2d')
  let last = '',
    revision = 0
  function paint(growth, light, open) {
    const state = JSON.stringify([Math.round(growth * 60), light, open, data])
    if (state === last) return
    last = state
    revision++
    const ink = (a, b) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * light)) + ')'
    const bright = ink([255, 240, 202], [38, 43, 57])
    const accent = ink([246, 194, 108], [137, 88, 49])
    const dim = ink([149, 167, 193], [104, 110, 121])
    const shade = ink([18, 43, 75], [255, 255, 255])
    const path = (d, stroke, width = 2) => {
      c.strokeStyle = stroke
      c.lineWidth = width
      c.stroke(new Path2D(d))
    }
    const box = (x, y, w, h, r, bg, col) => {
      c.beginPath()
      c.roundRect(x - w / 2, y - h / 2, w, h, r)
      c.fillStyle = bg
      c.fill()
      if (col) {
        c.strokeStyle = col
        c.lineWidth = 2.5
        c.stroke()
      }
    }
    function text(s, x, y, n, col, face = '"PingFang SC",sans-serif', weight = 500) {
      c.font = weight + ' ' + n + 'px ' + face
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillStyle = col
      c.fillText(s, x, y)
    }
    c.save()
    const bg = c.createRadialGradient(601, 156, 10, 661, 206, 950)
    bg.addColorStop(0, ink([30, 62, 97], [254, 253, 249]))
    bg.addColorStop(1, ink([5, 17, 40], [240, 240, 238]))
    c.fillStyle = bg
    c.fillRect(0, 0, 1400, 750)
    c.globalAlpha = 0.15
    c.fillStyle = dim
    for (let x = 20; x < 1400; x += 40) for (let y = 18; y < 750; y += 40) c.fillRect(x, y, 3, 3)
    c.globalAlpha = 1
    // Fine chalk construction lines around a three-bay elevation.
    c.save()
    const unfold = (1 - light) * (1 - sweep(growth, 0, 0.38))
    c.translate(700, 118 + 40 * light + 226 * unfold)
    const zoom = 1 - 0.34 * light + 1.49 * unfold
    c.scale(zoom, zoom)
    c.globalAlpha = 0.56
    path('M-277 -66 H277 M-277 92 H277 M-256 84 H256 M0 -85 V111', dim, 1.8)
    for (let x = -216; x <= 216; x += 144) path(`M${x} -88 V112`, dim, 2)
    c.globalAlpha = 1
    for (const x of [-144, 0, 144]) {
      for (const r of [52, 61])
        path(`M${x - r} 78 V14 A${r} ${r} 0 0 1 ${x + r} 14 V78`, accent, r === 52 ? 4 : 2.5)
    }
    for (let x = -216; x <= 216; x += 144) {
      for (const dir of [-1, 1]) path(`M${x + dir * 12} 14 V72`, bright, 3)
      for (const y of [10, 17, 74, 80]) path(`M${x - 21} ${y}h42`, accent, 3.8)
    }
    path('M-246 -59 H246 M-237 -51 H237 M-244 87 H244', bright, 3)
    c.restore()
    const rootY = 275 - 9 * light
    if (light > 0) {
      c.globalAlpha = light
      c.fillStyle = '#ffffff'
      c.fillRect(0, 0, 1400, 73)
      path('M0 72H1400', '#dededa')
      for (const [i, tone] of ['#f87165', '#f7bd47', '#5ac854'].entries())
        box(40 + 30 * i, 37, 18, 18, 9, tone)
      text(subject, 263, 38, 26, '#353c4c', undefined, 600)
      text('MindMap AI', 1275, 38, 28, '#434b65', undefined, 700)
      c.globalAlpha = 1
    }
    c.globalAlpha = light || sweep(growth, 0.32, 0.414)
    text(subject, 700, rootY, 64 - light * 9, bright, '"Songti SC",serif', 700)
    const colors = ['#147d88', '#955634', '#5553a6']
    centres.forEach((x, i) => {
      const amount = sweep(growth, 0.36 + 0.092 * i, 0.801 + 0.092 * i)
      const color = light > 0.68 ? colors[i] : accent
      const y = 492
      c.save()
      c.beginPath()
      c.moveTo(700, rootY + 53)
      c.bezierCurveTo(700, 403, x, 347, x, y - 52)
      c.setLineDash([amount * 590, 990])
      c.strokeStyle = color
      c.lineWidth = 4
      c.stroke()
      c.setLineDash([])
      c.globalAlpha = sweep(amount, 0.25, 0.72) * c.globalAlpha
      box(x, y, 253, 102, 51, shade, color)
      text(topics[i], x, y, 52 - 6 * light, light > 0.68 ? color : bright, undefined, 600)
      if (open[i]) {
        c.globalAlpha *= sweep(amount, 0.66, 1)
        path(`M${x} ${y + 51} V${y + 90}`, color, 3)
        box(x, y + 93, 11, 11, 6, color)
        const v = data[i]
        text(v, x, y + 139, Math.min(39, 340 / Math.max(1, Array.from(v).length)), bright)
        if (light > 0.9) text('编辑', x, y + 209, 26, dim)
      } else text('＋', x, y + 117, 42, color)
      c.restore()
    })
    c.restore()
  }
  return {
    paint,
    data,
    get revision() {
      return revision
    },
  }
}
