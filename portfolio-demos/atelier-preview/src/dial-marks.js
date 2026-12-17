import { sweep, transitionProgress } from './movement.js'

// A mechanical scale unspools from the face of the watch. Eleven lit marks
// out of sixteen are the 63% in the actual demo. Measure its desktop instead
// of using a fixed screen position, including during the perspective move.
export function dialMarks() {
  const layer = document.createElement('div')
  layer.className = 'hours-dashes'
  layer.ariaHidden = 'true'
  layer.hidden = true
  document.querySelector('#tour').append(layer)
  const bars = Array.from({ length: 16 }, () => layer.appendChild(document.createElement('i')))
  const glimmer = layer.appendChild(document.createElement('span'))
  const live = document.querySelector('.workshop .live')
  const mix = (a, b, p) => a + (b - a) * p
  return function draw(p, dial, study) {
    if (p < 6.38 || p > 6.95 || !dial || study > 0.95) {
      if (!layer.hidden) layer.hidden = true
      return
    }
    layer.hidden = false
    const beat = transitionProgress(6, p - 6)
    const wind = sweep(beat, 0.063, 0.745, 0.39, 0.48)
    const fan = sweep(beat, 0.365, 0.578)
    const macro = sweep(beat, 0.058, 0.408)
    const cx = dial.x * innerWidth,
      cy = dial.y * innerHeight,
      r = dial.z * innerWidth
    const target = live.getBoundingClientRect()
    const size = target.width / 1040
    const right = target.right - 23.5 * size
    const base = target.top + 353.5 * size
    layer.style.opacity = (1 - study) * sweep(p, 6.38, 6.466) * (1 - sweep(beat, 0.898, 0.984))
    bars.forEach((bar, i) => {
      const t = i / 15
      const q = sweep(beat, 0.444 + 0.167 * t, 0.794 + 0.112 * t, 0.42, 0.5)
      const a = 2 * Math.PI * (i / 16 - 0.375 + 0.123 * q) + 0.519 * wind
      const arc = Math.sin(Math.PI * q)
      const mark = dial.marks?.[i]
      const circleX = cx + r * Math.cos(a)
      const circleY = cy + r * Math.sin(a)
      const x =
        mix(mark ? mix(mark.x * innerWidth, circleX, fan) : circleX, right, q) +
        arc * (0.057 + 0.064 * fan) * innerWidth
      const y =
        mix(mark ? mix(mark.y * innerHeight, circleY, fan) : circleY, base - 4 * size * i, q) -
        arc * (0.089 + 0.091 * t) * innerHeight
      const perspective = mark ? Math.atan2(mark.y * innerHeight - cy, mark.x * innerWidth - cx) : a
      const tilt = Math.atan2(Math.sin(perspective - a), Math.cos(perspective - a)) * (1 - fan)
      const angle = mix(a + Math.PI / 2 - (macro * Math.PI) / 2 + tilt, 0, q)
      const length = mix(r * mix(0.295, 0.082, macro), 15 * size, q) * (1 + 1.08 * arc)
      const thickness = mix(r * mix(0.14, 0.014, macro), 2 * size, q)
      // The last lit tick carries the reflection. Let it spread over the
      // bookmark for an instant as the final five unlit ticks catch up.
      if (i === 10) {
        const land = sweep(q, 0.88, 1)
        const radius = mix(0.45 * r + 0.12 * innerHeight * arc, 42 * size, land)
        glimmer.style.opacity = (0.68 * arc + 0.78 * land) * (1 - sweep(beat, 0.841, 0.944))
        glimmer.style.transform = `translate3d(${x}px,${y + land * size * 10}px,0) scale(${radius / 50},${(radius + 37 * size * land) / 50})`
      }
      bar.style.boxShadow = arc > 0.01 ? (i < 11 ? '0 0 4px #92ffe2cc' : '0 0 3px #ffdf9b99') : ''
      bar.style.transform =
        'translate3d(' +
        x +
        'px,' +
        (y - 0.5) +
        'px,0) rotate(' +
        angle +
        'rad) scale(' +
        length +
        ',' +
        thickness +
        ') translateX(-50%)'
    })
  }
}
