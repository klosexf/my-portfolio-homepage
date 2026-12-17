// Run in the preview directory. Exercise the actual camera, rigid gestures
// and receiver geometry at normal, wide, tall and mobile aspect ratios.
import { buildSync } from 'esbuild'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector2 } from 'three'
import { followSun } from '../src/lagoon.js'
import { transitionProgress } from '../src/movement.js'

const { outputFiles } = buildSync({
  entryPoints: ['src/last-portraits.js'],
  write: false,
  platform: 'node',
  format: 'esm',
  bundle: true,
  loader: { '.bin': 'binary', '.glsl': 'text' },
})
const { newPortrait, portraitHeight } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)

const listeners = newPortrait({}, 8),
  court = newPortrait({}, 10)
const lens = new PerspectiveCamera()
const view = (x, y, h) => new Vector2(0.5 + 0.5 * x, 1 - 0.286 * (1 - h) - (0.5 - 0.5 * y) * h)
let samples = 0,
  minimum = 1
for (const [w, h] of [
  [390, 844],
  [768, 1024],
  [1280, 720],
  [1440, 900],
  [1920, 810],
]) {
  const ratio = w / h
  for (const [slot, panel] of [
    [8, listeners],
    [10, court],
  ]) {
    const fraction = portraitHeight(slot, ratio)
    panel.layOut(ratio / fraction)
    const { action } = panel
    const history = []
    // The last frame of the previous shot must register with the first
    // of this one. Different clock samples must not change limb lengths.
    const mouse = { x: 0, y: 0 }
    panel.draw(null, mouse, false, 1, 1, 1, 0)
    const start = action.reach.clone()
    panel.draw(null, mouse, true, 1, 0, 0, 0)
    assert(action.reach.distanceTo(start) < 1e-7, 'Jump at bookmark')
    const positions = [],
      positionsZ = []
    for (let i = 0; i <= 200; i++) {
      const j = Math.min(i, 200 - i)
      const t = j / 100
      const p = transitionProgress(slot, t)
      mouse.x = Math.sin(t * 9)
      mouse.y = Math.cos(t * 7)
      panel.draw(null, mouse, true, 2.24 + 3 * t, t, p, 0)
      const { x, y } = action.reach
      const target = view(x, y, fraction)
      const measures = [...target, ...action.pin, ...panel.upper, ...panel.lower]
      if (slot === 8) {
        minimum = Math.min(minimum, 0.5 - 0.5 * action.pin.x)
        const { lightSource } = panel
        const source = view(lightSource.x, lightSource.y, fraction)
        const shot = followSun(lens, panel, p, fraction, ratio)
        const { vanish, z, scale, roll } = shot
        if (p === 0) {
          assert(vanish.x > 0.5 && vanish.y > 0.5, 'Sun leaves upper right')
          assert(source.distanceTo(vanish) < 1e-7, 'Jump at start of forward track')
        }
        if (p >= 0.336) assert(Math.abs(vanish.x - 0.5) < 1e-7, 'Failed to centre sun')
        assert(scale >= fraction - 1e-6 && scale <= 1.00001)
        assert(Math.abs(shot.x) < 0.35, 'Camera path intersects pier')
        if (i > 0 && i <= 100) assert(z <= positionsZ[i - 1] + 1e-7, 'Reversal during forward track')
        positionsZ.push(z)
        measures.push(...vanish, z, scale, roll, ...lens.position)
      }
      for (const { part, rest } of action.limbs) {
        if (part.name === 'swift') continue
        part.updateMatrixWorld(true)
        assert(Math.abs(part.matrixWorld.determinant() - 1) < 1e-6, 'Stretched ' + part.name)
        measures.push(...part.position, ...part.quaternion)
        if (part.name !== 'letter')
          assert(part.position.distanceTo(rest) < 1e-6, 'Joint moved off its pivot')
      }
      if (i <= 100) history.push(measures)
      else assert.deepEqual(measures, history[j])
      samples++
      if (t < 0.42) positions.push(y)
    }
    assert(((Math.max(...positions) - Math.min(...positions)) * h * fraction) / 2 > 10, 'No visible action')
  }
}
assert(minimum > 0, 'Pinching hand cropped')
console.log(
  samples,
  'poses verified. Minimum space beyond moving fingertip',
  (100 * minimum).toFixed(2) + '%.',
)
