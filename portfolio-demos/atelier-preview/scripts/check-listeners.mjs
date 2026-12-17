// Run from the preview directory. Project the actual skinned mesh, including
// the changing camera, and measure local stretch in source-painting pixels.
import assert from 'node:assert/strict'
import { buildSync } from 'esbuild'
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
const { camera, relief, layOut, draw } = newPortrait({}, 8)
const { uv } = relief.geometry.attributes
const v = camera.position.clone()
const samples = []
for (let i = 0; i < uv.count; i++) {
  const x = uv.getX(i) * 1672, y = (1 - uv.getY(i)) * 941
  // Lace, visor, chin, neck, fingertips and the cuff. Include the gaps
  // between these landmarks so a crease in the background also fails.
  if (x > 1220 && y > 185 && y < 665) samples.push({ i, x, y })
}
assert(samples.length > 3000)
let drift = 0, margin = 1
for (const aspect of [390 / 844, 16 / 10, 1254 / 702, 844 / 390]) {
  layOut(aspect / portraitHeight(8, aspect))
  for (const slot of [7, 8]) {
    for (let step = 0; step <= 60; step++) {
      const phase = (step <= 30 ? step : 60 - step) / 30
      const t = transitionProgress(slot, phase)
      const mouse = { x: Math.sin(step * .2), y: Math.cos(step * .2) }
      draw(null, mouse, slot === 8, step / 8, phase, t, 0)
      const height = 2 * camera.position.z * Math.tan(camera.fov * Math.PI / 360) / camera.zoom
      let dx, dy
      for (const { i, x, y } of samples) {
        relief.getVertexPosition(i, v).project(camera)
        const ox = v.x * height * camera.aspect / 2 - x
        const oy = -v.y * height / 2 - y
        dx ??= ox
        dy ??= oy
        drift = Math.max(drift, Math.hypot(ox - dx, oy - dy))
        if (x <= 1614 && y >= 300 && y <= 490)
          margin = Math.min(margin, (1 - v.x) / 2)
      }
    }
  }
}
console.log('Maximum local displacement (px)',drift.toFixed(4),'minimum right margin', (100 * margin).toFixed(2)+'%')
assert(drift < 0.01, 'Right sitter deforms relative to the camera')
assert(margin > .005, 'Raised fingers leave the frame')
