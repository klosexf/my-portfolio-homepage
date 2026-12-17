import assert from 'node:assert/strict'
import { makeWheelStep, playheadAt } from '../src/scroll.js'
import { lunarTravel, passageTravel, scenePhase, transitionProgress } from '../src/movement.js'
import { displayBounds } from '../src/passages.js'

// Check the shared scroll clock, including the very short lulls. A hold
// still moves forward. It must not stick at a peak when changing direction.
for (let slot = -1; slot <= 10; slot++) {
  assert.equal(scenePhase(slot, 0), 0)
  assert.equal(scenePhase(slot, 1), 1)
  for (let i = 1; i <= 4096; i++) {
    const t = i / 4096
    const delta = scenePhase(slot, t) - scenePhase(slot, t - 1 / 4096)
    assert(delta > .15 / 4096 && delta < 2.2 / 4096, 'Unexpected rate in scene ' + slot)
    if ([-1, 4, 8, 10].includes(slot)) assert.equal(scenePhase(slot, t), t)
  }
}

// Count samples inside the actual camera intervals. Wider intervals are
// intentional for a few checks, e.g. the tiny pause on the full globe.
function beats(slot, start, end) {
  let count = 0
  for (let i = 0; i < 600; i++) {
    const f = playheadAt(slot + passageTravel(slot, i / 600)) - slot
    const t = transitionProgress(slot, f)
    if (t >= start && t < end) count++
  }
  return count
}
assert(beats(0, .05, .25) > 1.5 * beats(0, .25, .45)) // read, flip
assert(beats(1, .35, .55) < beats(1, .55, .75)) // note trails off
assert(beats(2, .45, .55) > beats(2, .25, .45)) // moon to globe
assert(beats(3, .05, .25) < beats(3, .45, .65)) // lift before passing
assert(beats(5, .25, .45) > 1.5 * beats(5, .55, .75)) // watch at apex
assert(beats(6, .25, .45) > 1.5 * beats(6, .55, .75)) // wind and release
assert(beats(7, .05, .25) < beats(7, .55, .75)) // grains before water
assert(beats(9, .25, .45) > 1.5 * beats(9, .55, .75)) // arches before entry

// A full button trip must leave time for the visible handoff. Verify the
// same timeline in reverse and include rounding to actual scroll pixels.
for (let slot = 0; slot < 11; slot++) {
  const duration = slot % 2 ? 99 : slot <= 8 ? 168 : 144
  for (const limit of [11695, 14888, 15876]) {
    const pixels = i => Math.round((i + 1) * limit / 12)
    const phase = y => playheadAt(12 * Math.round(y) / limit - 1) - slot
    let previous = 0, moving = 0
    for (let frame = 0; frame <= duration; frame++) {
      const x = passageTravel(slot, frame / duration)
      const span = pixels(slot + 1) - pixels(slot)
      const forward = pixels(slot) + span * x
      const reverse = pixels(slot + 1) - span * (1 - x)
      assert(Math.abs(forward - reverse) < 1e-8)
      const t = transitionProgress(slot, phase(forward))
      assert(t >= previous && t - previous < .057)
      if (t > .03 && t < .97) moving++
      previous = t
    }
    assert(previous === 1 && moving >= 38)
    // Even with pixel rounding, leave at least 2.5 seconds for the
    // approach, close-up and return to the actual product.
    if (slot <= 6 && !(slot % 2)) assert(moving >= 75)
  }
}

// 05 → 06. The 6.35 s button pass should give the short interval through
// the rows more speed than the glass, and nearly twice as long to land.
for (const span of [574, 750, 1100, 1323, 1800]) {
  const frames = Math.round(6.35 * 60)
  let approach = 0, flight = 0, landing = 0, last = 0
  for (let i = 0; i <= frames; i++) {
    const x = Math.round(span * passageTravel(4, i / frames)) / span
    const p = transitionProgress(4, playheadAt(4 + x) - 4)
    assert(p >= last && p - last < .03)
    if (p >= .11 && p < .218) approach++
    if (p >= .218 && p < .515) flight++
    if (p >= .635 && p < .78) landing++
    last = p
  }
  assert(approach >= 27 && flight >= 25 && flight <= 35)
  assert(landing >= 50 && landing >= 1.65 * flight)
}

// At 30 fps allow time to read the drawing, fly through two rows of
// columns, and recognise the wave before the UI is completely opaque.
for (const span of [750, 1100, 1800]) {
  let arches = 0, passage = 0, resonance = 0, landing = 0
  for (let frame = 0; frame < 168; frame++) {
    const x = Math.round(span * passageTravel(8, frame / 168)) / span
    const f = playheadAt(8 + x) - 8
    const p = transitionProgress(8, f)
    if (f >= .17 && f <= .285) arches++
    if (p >= .193 && p <= .513) passage++
    if (p >= .514 && p <= .684) resonance++
    if (p >= .72 && p <= .962) landing++
  }
  assert(arches >= 15 && passage >= 30 && resonance >= 15 && landing >= 22)
  // A single trackpad burst must never jump over an entire bay.
  for(let y=9*span;y<10*span;y++){
    const phase=px=>transitionProgress(8,playheadAt(px/span-1)-8)
    const next=y+makeWheelStep(-1,11)(900,0,y,span*12)
    if(phase(y)>.15 && phase(y)<.57)assert(phase(next)-phase(y)<.062)
  }
}

// Both ends of each tilted edge must clear the frame before releasing
// the screen mask, even when a portrait crop cuts off part of the laptop.
const pane = [[-.42,.268],[.415,.301],[.46,-.413],[-.359,-.466]].map(([x,y])=>({ x, y }))
for (const span of [1, .86, .58]) {
  const start = displayBounds(pane, 0, .966, span)
  assert.equal(start.zoom, 1)
  const { bounds } = displayBounds(pane, .8, .966, span)
  for (const [i,[x,y]] of bounds.entries()) {
    assert(i === 0 || i === 3 ? x < 0 : x > 1)
    assert(i < 2 ? y > 1 : y < 0)
  }
}

// The 03 → 04 button spends more time on the handoff, without skipping
// a scroll position. Check the actual chapter curve at 30 fps.
let lastMoon = 0
let crossing = 0
for (let frame = 0; frame <= 168; frame++) {
  const t = frame / 168
  const page = 2 + lunarTravel(t)
  const back = 3 - (1 - lunarTravel(t))
  assert(Math.abs(page - back) < 1e-12)
  const progress = transitionProgress(2, playheadAt(page) - 2)
  assert(progress >= lastMoon && progress - lastMoon < .05)
  if (progress > .25 && progress < .65) crossing++
  lastMoon = progress
}
assert.equal(lastMoon, 1)
assert(crossing >= 24)

// Check 100 px of input at the opening, handoff and exposure at 1440 × 900.
for (const [y, expected] of [[0, 104], [435, 89], [675, 89]]) {
  const delta = makeWheelStep(-1, 11)(100, 0, y, 15876)
  assert(Math.abs(delta - expected) <= 1)
}

// At 1440 × 900 a regular wheel tick must not jump more than a tenth
// of a page, even in the stills where the animation is resting.
const step = makeWheelStep(-1, 11)
for (let y = 0, t = 0; y < 15876; t += 115) {
  const distance = step(100, t, y, 15876)
  assert(distance > 0 && distance < 132.3)
  y += distance
}

for (const limit of [6880, 12701, 15876, 19051]) {
  const play = (y) => playheadAt((12 * y) / limit - 1)
  const step = makeWheelStep(-1, 11)
  // Try an accelerated input at every pixel, even across chapter boundaries.
  for (let y = 0; y < limit; y++) {
    const next = y + step(5000, y * 1000, y, limit)
    assert(next > y && next <= limit)
    const start = play(y)
    const end = play(next)
    // One accelerated event must cover less than an eighth of a scene.
    assert(end >= start && end - start < 1 / 8)
    const slot = Math.floor(start)
    if (slot >= 0 && Math.floor(end) === slot) {
      const change = transitionProgress(slot, end - slot) - transitionProgress(slot, start - slot)
      assert(change < 0.38)
    }
    const back = next + step(-5000, y * 1000 + 10, next, limit)
    if (next < limit) assert(Math.abs(back - y) <= 1)
  }

  // High-frequency input during a half-second spin should not skip the handoff.
  for (const hz of [30, 60, 120, 240]) {
    const spin = makeWheelStep(-1, 11)
    let y = 0
    for (let i = 0; i < hz / 2; i++) y += spin(260, (1000 * i) / hz, y, limit)
    // The handoff is complete, but the developing photo must still be visible.
    assert(play(y) + 1 >= 0.53 && play(y) + 1 < 0.57)
    assert.equal(spin(0, 800, y, limit), 0)
    assert(spin(-100, 801, y, limit) < 0)
  }

  // Fine input must still reach all bookmarks in both directions.
  for (const sign of [1, -1]) {
    const fine = makeWheelStep(-1, 11)
    let y = sign > 0 ? 0 : limit
    for (let i = 0; i < 10000; i++) y += fine(sign * 3, i * 20, y, limit)
    assert.equal(y, sign > 0 ? limit : 0)
  }
}
console.log('Wheel checks passed for 4 viewport heights.')
