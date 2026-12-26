import { painting } from './assets.js'
import { newPortrait, portraitHeight } from './last-portraits.js'
import { matinee } from './matinee.js'
import miniatures from './matinee.glsl'
import { makeLagoon } from './lagoon.js'
import curve from './filament.glsl'
import { spindrift } from './spindrift.js'
import crossing from './crossing.glsl'
import library from './library.glsl'
import { makeKeepers } from './keepers.js'
import { detailPass } from './detail-pass.js'
import { makeSun } from './sun.js'
import hours from './hours.glsl'
import { displayBounds } from './passages.js'
import { editorGrid } from './typing.js'
import lunar from './lunar.glsl'
import passages from './passages.glsl'
import { mountFlight } from './swallow.js'
import { makeOverture } from './overture.js'
import { transitionProgress, dissolveStart, sweep } from './movement.js'
import { ramp } from './pose.js'
import { createDesk } from './desk.js'
import * as T from 'three'
import { createTableau } from './portrait.js'
import composite from './composite.glsl'
import light from './light.glsl'
import aperture from './aperture.glsl'
import drawing from './drawing.glsl'
import { makeScore } from './score.js'

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n))
const hashSeed = () => {
  let seed = 1927
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
function noiseTexture() {
  const rng = hashSeed(),
    data = new Uint8Array(256 * 256)
  const values = Float32Array.from({ length: 256 * 256 }, rng)
  const curve = (t) => t * t * (3 - 2 * t)
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 256; x++) {
      let v = 0
      for (const [period, k] of [
        [32, 0.43],
        [16, 0.25],
        [8, 0.16],
        [4, 0.1],
        [1, 0.06],
      ]) {
        const i = Math.floor(x / period),
          j = Math.floor(y / period),
          l = 256 / period
        const a = curve(x / period - i),
          b = curve(y / period - j)
        const p = (u, w) => values[((j + w) % l) * 256 + ((i + u) % l)]
        v += k * ((1 - b) * (p(0, 0) * (1 - a) + p(1, 0) * a) + b * (p(0, 1) * (1 - a) + p(1, 1) * a))
      }
      data[y * 256 + x] = clamp((v - 0.5) * 366 + 128, 0, 255)
    }
  const tex = new T.DataTexture(data, 256, 256, T.RedFormat)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.minFilter = tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}
export async function makeExhibition(canvas, images, ending) {
  if (
    !window.WebGL2RenderingContext ||
    (location.protocol === 'file:' && !images[0].src.startsWith('data:'))
  )
    return null
  // The opening samples only the first portrait and the three cover plates.
  // Decode their original, full resolution images before starting WebGL.
  const [heroImage, ...coverImages] = await Promise.all(
    [images[0], ...document.querySelectorAll('.front-art img[data-plate]')].map(painting),
  )
  const context = canvas.getContext('webgl2', {
    antialias: false,
    alpha: false,
    powerPreference: 'low-power',
  })
  if (!context) return null
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: false, alpha: false })
  // Sparse slots keep the original scene numbers, including when the
  // visitor opens a deep link or changes direction mid-download.
  const panels = new Array(images.length)
  panels[0] = createTableau(heroImage, 0)
  const outgoing = new T.WebGLRenderTarget(1, 1, {
      samples: devicePixelRatio < 1.3 && innerWidth <= 1750 ? 2 : 0,
    }),
    incoming = new T.WebGLRenderTarget(1, 1, {
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
    })
  const foreground = new T.WebGLRenderTarget(1, 1, { samples: outgoing.samples })
  const stage = new T.Scene(),
    flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  const at = makeScore()
  const drawDetail = detailPass(renderer, flat)
  const plan = new T.CanvasTexture(ending.canvas)
  const glassPlan = new T.CanvasTexture(ending.glass)
  plan.anisotropy = glassPlan.anisotropy = 4
  let revision = -1,
    nightRevision = -1
  const tv = document.querySelector('.television'),
    seal = document.querySelector('.seal-touch')
  const speakerButton = document.querySelector('.speaker-touch')
  const survey = document.querySelector('.survey'),
    readerPage = document.querySelector('.vellum .specimen')
  const landing = document.querySelector('.damask .live')
  const u = {
    planMap: { value: plan },
    glassMap: { value: glassPlan },
    setBox: { value: new T.Vector4() },
    deskBox: { value: new T.Vector4() },
    keySun: { value: new T.Vector2() },
    bud: { value: new T.Vector2() },
    voiceLevels: { value: ending.meter },
    soundDisk: { value: new T.Vector3() },
    level: { value: 0 },
    clock31: { value: 0 },
    hearing: { value: 0 },
    daylight: { value: 0 },
    skyPlate: { value: null },
    horizon: { value: new T.Vector2() },
    passage: { value: new T.Vector4() },
    playback: { value: new T.Vector4() },
    cue: { value: new T.Vector2() },
    survey: { value: 0 },
    study: { value: 0 },
    nib: { value: new T.Vector2() },
    foreground: { value: foreground.texture },
    occluder: { value: 0 },
    track: { value: new T.Vector3() },
    glass: { value: Array.from({ length: 4 }, () => new T.Vector2()) },
    outgoing: { value: outgoing.texture },
    incoming: { value: incoming.texture },
    grain: { value: noiseTexture() },
    progress: { value: 0 },
    phase: { value: 0 },
    secondTip: { value: new T.Vector2() },
    moon: { value: new T.Vector2() },
    lens: { value: new T.Vector2() },
    globe: { value: new T.Vector3() },
    dial: { value: new T.Vector3() },
    gateBox: { value: new T.Vector4() },
    editorRows: {
      value: new T.Vector2(
        editorGrid.height / editorGrid.lineHeight,
        (editorGrid.baseline - editorGrid.midline) / editorGrid.lineHeight,
      ),
    },
    iris: { value: new T.Vector4() },
    flowTime: { value: 0 },
    codeSpeed: { value: 0 },
    movement: { value: new T.Vector3() },
    sweepTip: { value: new T.Vector2() },
    ignition: { value: 0 },
    chapter: { value: 0 },
    screen: { value: 1 },
    span: { value: 1 },
    focus: { value: new T.Vector2() },
    aspect: { value: 1 },
    pixel: { value: new T.Vector2() },
  }
  const cover = makeOverture(coverImages, incoming.texture, u.pixel)
  const sun = makeSun(renderer, u, flat)
  u.printAxis = { value: cover.axis }
  u.paperCorner = { value: cover.corner }
  u.developmentOrigin = cover.developmentOrigin
  u.developmentScale = cover.developmentScale
  const shader = new T.ShaderMaterial({
    uniforms: u,
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: composite
      .replace('// exposure-pass', aperture)
      .replace('// matinee',miniatures)
      .replace('// study-pass', drawing)
      .replace('// library', library.replace('// crossing', crossing.replace('// filament', curve)))
      .replace('// light-pass', light)
      .replace('// passages', passages + '\n' + lunar + '\n' + hours),
    depthTest: false,
    depthWrite: false,
  })
  stage.add(new T.Mesh(new T.PlaneGeometry(2, 2), shader))
  const lagoon = makeLagoon(u, renderer)
  const develop = matinee(renderer, panels, u, foreground)
  const glints = spindrift(stage, u, hashSeed())
  renderer.compile(glints, flat, stage)
  const waveOrigin = new T.Vector2()
  const bars = new T.Vector4()
  const fly = mountFlight(stage, panels[0])
  const point = new T.Vector2()
  point.print = cover.axis
  let dpr = 1,
    viewportWidth,
    viewportHeight,
    portraitCrop = 1
  let panelCrop = 1
  function fitPanel(panel, i) {
    const aspect = u.aspect.value
    panel.layOut(aspect / (i % 2 ? 1 : i >= 8 ? portraitHeight(i, aspect) : panelCrop))
  }

  // Install each transition with its destination. Building the scroll path
  // first lets a turn run without any asynchronous work inside render().
  async function prepare(i) {
    if (panels[i]) return
    const extra = { 6: 'lining', 8: 'loggia', 10: 'brocade' }[i]
    const sources = [images[i]]
    if (extra) sources.push(document.getElementById(extra))
    if (i === 1) sources.push(...document.querySelectorAll('#print-atlases img'))
    const [img, ...layers] = await Promise.all(sources.map(painting))
    const panel = i === 8 || i === 10
      ? newPortrait(img, i, layers[0])
      : i === 6
        ? makeKeepers(img, layers[0])
        : i % 2
          ? createDesk(img, (i - 1) / 2)
          : createTableau(img, i / 2)
    fitPanel(panel, i)
    if (i === 8) u.skyPlate.value = panel.relief.material.map
    develop.prepare(i - 1, layers)
    panels[i] = panel
  }

  function fit(scale = 1) {
    const width = canvas.clientWidth,
      height = canvas.clientHeight
    viewportWidth = width
    viewportHeight = height
    dpr = Math.min(devicePixelRatio, 1.85, Math.sqrt(3000000 / (width * height))) * scale
    const w = Math.round(width * dpr),
      h = Math.round(height * dpr)
    renderer.setSize(w, h, false)
    outgoing.setSize(w, h)
    incoming.setSize(w, h)
    foreground.setSize(w, h)
    sun.fit(w, h)
    u.aspect.value = width / height
    u.pixel.value.set(1 / w, 1 / h)
    panelCrop = document.querySelector('.pictures').clientHeight / height
    portraitCrop = Math.min(1, panelCrop)
    cover.fit(width, height, portraitCrop)
    panels.forEach(fitPanel)
    // The outgoing page can have a temporary retreat transform at resize.
    // Always measure the receiver in its untransformed landing pose.
    const page = readerPage
    const retreat = page.style.transform
    page.style.transform = 'none'
    const strip = page.querySelector('.bars').getBoundingClientRect()
    const bar = page.querySelector('.bars i').getBoundingClientRect()
    // The flex gap is not part of a voice sample. Store the centre of
    // the first and last marks so the strip can contract in place.
    bars.set(
      (strip.left + bar.width * 0.5) / width,
      1 - (strip.top + 0.5 * strip.height) / height,
      (strip.width - bar.width) / width,
      strip.height / height,
    )
    const pageBox = page.getBoundingClientRect()
    waveOrigin.set(strip.left + 0.5 * strip.width - pageBox.x, strip.top + 0.5 * strip.height - pageBox.y)
    page.style.transform = retreat
    const dest = landing.getBoundingClientRect()
    u.deskBox.value.set(
      dest.left / width,
      1 - dest.bottom / height,
      dest.width / width,
      dest.height / height,
    )
  }
  function render(position, time, mouse, sketch) {
    point.display = null
    glints.visible = false
    u.study.value = sketch.mix
    u.nib.value.set(sketch.x, sketch.y)
    if (position < 0) {
      const p = position + 1
      const hero = panels[0]
      hero.light.prepare(renderer)
      const dim = 1 - sweep(p, 0.85, 1) * (1 - sketch.mix)
      const focus = hero.draw(at(0), mouse, true, time, 0, 0, dim)
      u.focus.value.set(0.5 + 0.5 * focus.x, 1 - (0.5 - 0.5 * focus.y) * portraitCrop)
      u.screen.value = portraitCrop
      u.span.value = 1
      u.chapter.value = -1
      u.progress.value = p
      u.ignition.value = 0
      if (p < 0.85) cover.draw(p, time, mouse)
      fly(p, cover.axis, portraitCrop, mouse.shutter, sketch.mix)
      renderer.setRenderTarget(incoming)
      renderer.render(hero.scene, hero.camera)
      if (p < 0.85) {
        renderer.setRenderTarget(outgoing)
        renderer.render(cover.scene, cover.camera)
      }
      renderer.setRenderTarget(null)
      renderer.render(stage, flat)
      point.hidden = true
      return point
    }
    fly(1, cover.axis, portraitCrop, 0, sketch.mix)
    const slot = Math.min(panels.length - 2, Math.floor(position))
    const score = at(position - slot + (slot % 2))
    const transition = transitionProgress(slot, position - slot)
    const advance = slot % 2 ? 0 : ramp(0.064, 0.47, position - slot)
    u.screen.value = portraitCrop + (1 - portraitCrop) * advance * 0.935
    u.span.value = portraitCrop / u.screen.value
    if (slot >= 7) {
      const i = slot < 9 ? 8 : 10
      u.screen.value = portraitHeight(i, u.aspect.value)
      u.span.value = 1
      u.clock31.value = time
      u.hearing.value = ending.listening ? 1 : 0
      u.level.value = ending.level
      u.daylight.value = ending.daylight
      u.survey.value = ending.survey
      if (slot >= 9 && nightRevision !== ending.night.revision) {
        glassPlan.needsUpdate = true
        nightRevision = ending.night.revision
      }
      if (slot >= 9 && revision !== ending.sketch.revision) {
        plan.needsUpdate = true
        revision = ending.sketch.revision
      }
    } else if (slot >= 5) {
      const base = Math.min(1, u.aspect.value / 1.27)
      const approach = slot === 6 ? sweep(position - slot, 0.044, 0.68) : 0
      u.screen.value = base + Math.min(base * 0.86, (1 - base) * 0.87) * approach
      u.span.value = base / u.screen.value
    }
    // A small reflection anticipates the dissolve on the end of the stroke.
    // Both are driven by the same reversible scroll clock as the bones.
    const trigger = dissolveStart(slot)
    u.ignition.value =
      sweep(position - slot, trigger - 0.066, trigger + 0.055) * (1 - sweep(transition, 0.035, 0.29))
    if (slot !== 0) u.ignition.value = 0
    u.progress.value = transition
    u.phase.value = position - slot
    u.chapter.value = slot
    function layer(n, source, buffer) {
      const panel = panels[n]
      panel.light?.prepare(renderer)
      const anchor = panel.draw(
        score,
        mouse,
        source,
        time,
        position - slot,
        transition,
        sketch.mix,
        n === 10 ? ending.daylight : n === 8 ? ending.survey : u.globe.value,
        u.dial.value,
      )
      // The lunar shot still needs its projected sightline after the
      // portrait is gone. Skip the two skinned meshes once fully masked.
      if (source && n === 8 && transition > 0.00001) {
        const lens = lagoon.photograph(transition, panel)
        if (transition < 0.38) {
          renderer.setRenderTarget(buffer)
          renderer.render(panel.scene, lens)
        }
      } else if (n >= 3 && n % 2 && !panel.inFlight) {
        // Keep the brass stamp out of the offscreen pass until the desk comes into view.
        if (n !== 9 || source || transition >= 0.734) drawDetail(panel, buffer)
      } else if (!(source && n === 2 && transition >= 0.38)) {
        renderer.setRenderTarget(buffer)
        renderer.render(panel.scene, panel.camera)
      }
      const x = 0.5 + (0.5 * anchor.x) / (n % 2 ? 1 : u.span.value),
        y = 0.5 + 0.5 * anchor.y
      // Always originate the light in the departing scene. Once it has
      // disappeared the new focus is used by the drawing mode.
      if (source || transition >= 0.99999) {
        u.focus.value.set(x, n % 2 ? y : 1 - (1 - y) * u.screen.value)
      }
      if (n === 8 || n === 10) {
        const h = u.screen.value,
          margin = (1 - h) * 0.286
        const Y = (pt) => 1 - margin - (0.5 - 0.5 * pt.y) * h
        const X = (pt) => 0.5 + 0.5 * pt.x
        const cue = n === 8 ? panel.action.pin : panel.action.reach
        u.cue.value.set(X(cue), Y(cue))
        u.keySun.value.set(X(panel.lightSource), Y(panel.lightSource))
        if (n === 8) {
          u.bud.value.set(X(panel.ear), Y(panel.ear))
          const disk = panel.soundDisk,
            r = X(panel.soundRim) - X(disk)
          u.soundDisk.value.set(X(disk), Y(disk), r)
          const w = viewportWidth,
            h = viewportHeight
          survey.style.left = Math.round(w * X(cue)) + 'px'
          survey.style.top = Math.round(h * (1 - Y(cue))) + 'px'
          speakerButton.style.left = Math.round(w * X(disk)) + 'px'
          speakerButton.style.top = Math.round(h * (1 - Y(disk)) + r * w) + 'px'
          speakerButton.style.width = Math.round(r * w * 3.15) + 'px'
          seal.style.left = Math.round(x * w) + 'px'
          seal.style.top = Math.round((1 - Y(anchor)) * h) + 'px'
        } else {
          const a = panel.upper,
            b = panel.lower
          u.setBox.value.set(X(a), Y(b), X(b) - X(a), Y(a) - Y(b))
          const w = viewportWidth,
            h = viewportHeight
          tv.style.left = Math.round(x * w) + 'px'
          tv.style.top = Math.round((1 - Y(anchor)) * h) + 'px'
          tv.style.width = Math.round((X(b) - X(a)) * w) + 'px'
          tv.style.height = Math.round((Y(a) - Y(b)) * h) + 'px'
        }
        if (source) u.focus.value.set(x, Y(anchor))
      }
      if (source && n === 5) {
        u.secondTip.value.set(0.5 + 0.5 * panel.second.x, 0.5 + 0.5 * panel.second.y)
      }
      if (n === 2) {
        const project = (out, p) =>
          out.set(0.5 + (0.5 * p.x) / u.span.value, 1 - (0.5 - 0.5 * p.y) * u.screen.value)
        project(u.moon.value, panel.sky)
        project(u.lens.value, panel.lens)
        const radius = (0.5 * (panel.limb.x - panel.sky.x) * u.aspect.value) / u.span.value
        u.globe.value.set(u.moon.value.x, u.moon.value.y, radius)
      }
      if (n === 6) {
        const crop = u.screen.value
        const top = (1 - crop) * 0.245
        const glass = point.glass || (point.glass = new T.Vector3())
        glass.copy(panel.glass)
        glass.y = top + glass.y * crop
        glass.x = 0.5 + (glass.x - 0.5) / u.span.value
        glass.z /= u.span.value
        point.watch = point.watch || new T.Vector3()
        point.watch.set(x, top + (1 - y) * crop, ((panel.rim.x - anchor.x) * 0.5) / u.span.value)
        point.watch.marks=null
        u.dial.value.set(x, 1 - point.watch.y, point.watch.z * u.aspect.value)
      }
      const showSource = transition < 0.5
      if (source === showSource) {
        point.set(x, y)
        point.hidden = anchor.z === -5
      }
    }
    // Project this frame's wrist before positioning the departing watch.
    if (slot === 5 && transition > 0.00001) layer(6, false, incoming)
    if (transition < 0.99999) layer(slot, true, outgoing)
    if (slot !== 5 && transition > 0.00001) layer(slot + 1, false, incoming)
    if (slot === 8) {
      glints.visible = transition > 0.112 && transition < 0.72
      if (transition > 0.00001 && transition < 0.65) lagoon.draw(renderer, foreground)
      // Carry the waveform into the *real* player. Its CSS transform and
      // the film gate share the same origin and width in device pixels.
      const back = 1 - sweep(transition, 0.606, 0.97, 0.42, 0.56)
      const zoom = 1 + back * (Math.min(3.6, 0.76 / bars.z) - 1)
      const x = bars.x + 0.5 * bars.z
      const dx = (0.5 - x) * back,
        dy = (0.491 - bars.y) * back
      u.playback.value.set(x + dx, bars.y + dy, bars.z * zoom, bars.w * zoom)
      if (transition >= 0.53 && transition < 0.99999) {
        readerPage.style.transformOrigin = waveOrigin.x + 'px ' + waveOrigin.y + 'px'
        readerPage.style.transform =
          'translate3d(' + dx * viewportWidth + 'px,' + -dy * viewportHeight + 'px,0) scale(' + zoom + ')'
      } else {
        readerPage.style.transformOrigin = ''
        readerPage.style.transform = 'none'
      }
    }
    if (transition > 0.00001 && transition < 0.99999) {
      if ((slot === 2 && transition >= 0.19 && panels[3].inFlight) || slot === 3 || slot === 5) {
        const device = panels[slot === 5 ? 5 : 3]
        u.occluder.value = device.radius
        renderer.setClearColor(0, 0)
        drawDetail(device, foreground, true)
        renderer.setClearColor(0, 1)
        if (slot === 3) sun.draw(transition, panels[4].sky)
      }
      if (slot === 4) {
        u.flowTime.value = time
        const display = displayBounds(panels[4].corners, transition, u.screen.value, u.span.value)
        u.track.value.set(display.dx, display.dy, display.zoom)
        display.bounds.forEach(([x, y], i) => u.glass.value[i].set(x, y))
      }
      develop(slot,transition,point)
    }
    renderer.setRenderTarget(null)
    renderer.render(stage, flat)
    return point
  }
  fit()
  return { render, fit, prepare }
}
