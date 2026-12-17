// Single forward move. There is a short interval in which both ends of
// the print are held. The incoming hand closes before the other lets go.
import { sweep } from './movement.js'

export function handoff(p) {
  const offer = sweep(p, 0.018, 0.333, 0.36, 0.42)
  const take = sweep(p, 0.348, 0.549, 0.42, 0.49)
  return {
    p,
    offer,
    take,
    regrip: sweep(p, 0.178, 0.355, 0.45, 0.45),
    release: sweep(p, 0.403, 0.556, 0.34, 0.52),
    x: -31 + 26 * offer + 18 * take,
    y: -78 + 9 * offer + 8 * Math.sin(Math.PI * offer) + 12 * take,
  }
}

export function magnification({ p }, narrow, finalZoom) {
  const entry =
    1 + 0.19 * sweep(p, 0, 0.49, 0.38, 0.44) + 1.12 * narrow * sweep(p, 0.105, 0.531, 0.45, 0.46)
  const through = sweep(p, 0.47, 0.935, 0.435, 0.455)
  return Math.pow(entry, 1 - through) * Math.pow(finalZoom, through)
}
