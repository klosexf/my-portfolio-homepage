import { scenePhase, sweep, transitionPhase } from './movement.js'

const coverEnd = 0.885
const pageWeight = 0.77
const actionWeight = 0.175
const revealWeight = 0.055
const coverSlope = pageWeight + actionWeight / coverEnd
const fineCoverSlope = 0.4 + 0.36 / coverEnd

// Each integer is a bookmark. Keep the same rest areas for all input methods.
function phase(slot, fraction) {
  const start = slot % 2 === 1 ? 0.25 : slot <= 0 ? 0 : 0.075
  const end = slot < 0 ? coverEnd : slot % 2 === 1 ? 0.94 : 0.78
  return Math.max(0, Math.min(1, (fraction - start) / (end - start)))
}

export function playheadAt(raw) {
  if (Math.abs(raw - Math.round(raw)) < 0.001) return Math.round(raw)
  const slot = Math.floor(raw)
  return slot + scenePhase(slot, phase(slot, raw - slot))
}

// Extra wheel distance only inside a shot, never in the pauses.
// Reserve enough wheel travel for the fastest part of each bridge.
// Keep the distance calculation independent of the camera's speed ramps.
const extensions = [.87, .32, .93, .27, 1.03, .39, .99, .26, 1.04, .28]
const offsets = [0]
for (const length of extensions) offsets.push(offsets.at(-1) + length)
function wheelPosition(raw) {
  const slot = Math.floor(raw)
  const fraction = raw - slot
  const offset = offsets[Math.min(extensions.length, Math.max(0, slot))]
  if (!fraction) return raw + offset
  const p = phase(slot, fraction)
  const reveal = slot < 0 ? sweep(p, 0.25, 0.8) : transitionPhase(slot, p)
  const crossing = (extensions[slot] || 0)*(.16*p+.57*reveal+.27*sweep(reveal,.055,.746,.245,.283))
  return slot + pageWeight * fraction + actionWeight * p + revealWeight * reveal + crossing + offset
}

// Invert the same monotone curve in either direction, including across
// bookmarks. Only the wheel uses this mapping, not navigation or touch.
function pagePosition(distance) {
  let lo = Math.floor(distance)
  while (distance < lo + (offsets[lo] ?? offsets.at(-1)) && lo > 0) lo--
  if (wheelPosition(lo) === distance) return lo
  let hi = lo + 1
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) / 2
    if (wheelPosition(mid) < distance) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

export function makeWheelStep(first, last) {
  const gain = 1.55
  const burst = 0.1
  const perSecond = 0.845
  let previous = -Infinity,
    direction = 0,
    remaining = 0,
    rounding = 0
  return (delta, time, y, limit) => {
    if (!delta || limit <= 0) return 0
    const sign = Math.sign(delta)
    const span = limit / (last - first)
    // Lenis already normalizes line and page units. Cap both an accelerated
    // event and a burst of tiny events. Excess motion is discarded, not queued.
    if (sign !== direction) {
      remaining = burst
      rounding = 0
    }
    remaining = Math.min(burst, remaining + (Math.max(0, time - previous) / 1000) * perSecond)
    previous = time
    direction = sign
    // Average both responses in page units before applying the safety cap.
    const amount = Math.abs(delta)
    const direct = (0.94 * amount) / span
    const fine = (0.035 * Math.tanh(amount / 115)) / fineCoverSlope
    const midpoint = ((direct + fine) / 2) * coverSlope
    const step = Math.min(remaining, 0.088, midpoint * gain)
    if (!step) return 0
    remaining -= step
    const target = wheelPosition(first + y / span) + sign * step
    const next = (pagePosition(Math.max(wheelPosition(first), Math.min(wheelPosition(last), target))) - first) * span
    // Lenis rounds scroll targets to pixels. Accumulate subpixel wheel input.
    const pixels = next - y + rounding
    const whole = Math.round(pixels)
    rounding = pixels - whole
    return whole
  }
}
