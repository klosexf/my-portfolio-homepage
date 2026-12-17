import * as T from 'three'
import { sweep } from './movement.js'
import { manuscript } from './story.js'
import { editorGrid } from './typing.js'
import vertexShader from './rain.vert.glsl'
import fragmentShader from './rain.frag.glsl'

// The compositor reads the sharp strokes and two widths of halo from
// separate channels of one mipmapped texture. Rasterise once, not per frame.
function typeCase() {
  const symbols = [
    ...'01234567890123456789010011010101ABCDEF0123456789=+-*#&%<>/!?;:[]',
    ...'WIDGETTODOabcdef0123456789@{}()✓',
    ...manuscript,
    ...'ΔΠΣΩφλπ∞ⅢⅣⅤⅥⅦⅧⅨⅩ',
  ]
  const page = document.createElement('canvas')
  page.width = 1024
  page.height = 512
  const ctx = page.getContext('2d')
  ctx.fillStyle = 'black'
  ctx.fillRect(0, 0, 1024, 512)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.globalCompositeOperation = 'lighter'
  for (let n = 0; n < 128; n++) {
    const x = ((n % 16) + 0.5) * 64
    const y = ((n >> 4) + 0.5) * 64
    ctx.font = '600 ' + (n >= 96 ? 33 : 42) + 'px Menlo, Consolas, monospace'
    // Offset the source outside the sheet for the two soft impressions.
    for (const [blur, color] of [
      [12, '#0000ff'],
      [3, '#00ff00'],
      [0, '#ff0000'],
    ]) {
      ctx.shadowOffsetX = blur ? 1200 : 0
      ctx.shadowBlur = blur
      ctx.shadowColor = blur ? color : 'transparent'
      ctx.fillStyle = color
      ctx.fillText(symbols[n] || '0', x - ctx.shadowOffsetX, y + 1, 36)
    }
  }
  const pageTexture = new T.CanvasTexture(page)
  pageTexture.flipY = false
  return pageTexture
}

function volume() {
  let seed = 417
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const rows = [],
    letters = []
  // Lines share a speed and a leading glint. Each contains enough upright
  // glyphs to pass the edges of a widescreen window during the push.
  function line(y, z, pitch) {
    const start = random(),
      rate = 0.64 + random() * 0.88
    for (let x = -48; x < 48; x++) {
      rows.push(y, z, pitch, start)
      letters.push(x, rate, random(), random())
    }
  }
  // Each second line is interleaved only as the camera enters the screen.
  const { baseline, lineHeight, height, midline } = editorGrid
  for (let i = -2; i < 29; i++) {
    const y = 0.5 - (baseline - midline + i * lineHeight * 0.5) / height
    line(y, i % 2 ? 1.13 : 1.08, 0.036)
  }
  for (let bank = 0; bank < 9; bank++) {
    const z = 1.53 + bank * 0.62
    const span = bank < 6 ? 1.02 : 1.92
    const count = bank < 6 ? 26 : 50
    for (let j = 0; j < count; j++) {
      const y = (((j + 0.12 + random() * 0.74) / count) * 2 - 1) * span
      if (bank < 6 && Math.abs(y) < 0.043) continue
      line(y, z + random() * 0.49, (0.032 + 0.032 * random()) * (bank < 6 ? 1 : 1.34))
    }
  }
  const geometry = new T.InstancedBufferGeometry()
  const quad = new T.PlaneGeometry()
  geometry.setIndex(quad.index)
  geometry.setAttribute('position', quad.attributes.position)
  geometry.setAttribute('uv', quad.attributes.uv)
  geometry.setAttribute('lineData', new T.InstancedBufferAttribute(new Float32Array(rows), 4))
  geometry.setAttribute('letter', new T.InstancedBufferAttribute(new Float32Array(letters), 4))
  geometry.instanceCount = letters.length / 4
  return geometry
}

export function compileTask(scene, panels, u) {
  const task = document.querySelector('.story-task')
  const material = new T.ShaderMaterial({
    uniforms: {
      progress: u.progress,
      aspect: u.aspect,
      gateBox: u.gateBox,
      glass: u.glass,
      iris: u.iris,
      flowTime: u.flowTime,
      atlas: { value: typeCase() },
    },
    vertexShader,
    fragmentShader,
    transparent: true,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneFactor,
    depthTest: false,
    depthWrite: false,
  })
  const field = new T.Mesh(volume(), material)
  field.frustumCulled = false
  scene.add(field)
  let lastTime = -Infinity
  let lastPosition = 0
  return (p) => {
    // Only stretch the passing rows while the camera moves. Glyphs
    // keep drifting at rest, but a paused or reversed scroll stays crisp.
    const now = u.flowTime.value
    const dt = now - lastTime
    const speed = dt > 0 && dt < 0.12 ? Math.abs(p - lastPosition) / dt : 0
    u.codeSpeed.value = T.MathUtils.lerp(
      u.codeSpeed.value,
      T.MathUtils.smoothstep(speed, 0.08, 0.78),
      1 - Math.exp(-dt * 36),
    )
    lastTime = now
    lastPosition = p
    field.visible = p > 0.009 && p < 0.818
    const g = u.glass.value
    const x = (g[0].x + g[1].x + g[2].x + g[3].x) * 0.25
    const y = (g[0].y + g[1].y + g[2].y + g[3].y) * 0.25
    const open = sweep(p, 0.085, 0.3)
    const scale = (g[0].y - g[3].y + g[1].y - g[2].y) * 0.5
    u.gateBox.value.set(
      (x - 0.5) * u.aspect.value * (1 - open),
      (y - 0.5) * (1 - open),
      T.MathUtils.lerp(Math.min(1.26, scale), 1.22, open),
      Math.atan2(g[1].y - g[0].y, (g[1].x - g[0].x) * u.aspect.value) * (1 - open),
    )
    // Lock onto the live checkbox, even when the panel is scaled or the
    // text wraps in a narrow window. The task itself belongs to the UI.
    const [left, top, r] = task.ink || [0.287, 0.278, 0.0167]
    const box = task.parentElement.getBoundingClientRect()
    const land = sweep(p, 0.634, 0.779, 0.387, 0.624)
    const aperture = Math.min(1, u.aspect.value * 1.35) * (0.149 + 0.117 * sweep(p, 0.443, 0.662))
    const radius = T.MathUtils.lerp(aperture, (box.width * r * 0.936) / innerHeight, land)
    u.iris.value.set(
      ((box.left + left * box.width - innerWidth * 0.5) / innerHeight) * land,
      (0.5 - (box.top + top * box.height) / innerHeight) * land,
      radius,
      land,
    )
  }
}
