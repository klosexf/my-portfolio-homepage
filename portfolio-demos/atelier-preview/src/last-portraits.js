import { correspondence } from './correspondence.js'
import * as T from 'three'
import { paintedLight } from './relight.js'
import { depthSampler } from './portrait.js'
import { sweep } from './movement.js'
import { ramp } from './pose.js'
import proofs from './geometry/proofs.bin'
import council from './geometry/council.bin'

// The painted rooms share a lens. The architect at the right of the
// lagoon is registered as one plane, with a separate map for lighting.
const W = 1672,
  H = 941,
  D = 2352.5
const bell = (x, y, cx, cy, rx, ry, inside = 0.48) =>
  ramp(1, inside, Math.hypot((x - cx) / rx, (y - cy) / ry))
const pulse = (x, a, b, c) => sweep(x, a, b) - sweep(x, b, c)
const rect = (x, y, l, t, r, b, margin) => ramp(-margin, 0, Math.min(x - l, y - t, r - x, b - y))

// Pixel coordinates on the original painting. The disk catches the
// intensity of the spoken syllables in the same lens as the reader.
export const speaker = [271, 772, 40]
// Extremes of the painted, foreshortened screen. The two sloping sides
// are calibrated in library.glsl relative to this bounding rectangle.
export const glassBounds = [1342, 146, 1644, 500]
export function portraitHeight(i, aspect) {
  if (aspect > 1) return Math.min(1, aspect / (i === 10 ? 1.7 : 1.695))
  return Math.min(0.64, aspect / (i === 10 ? 1.778 : 1.68))
}

export function newPortrait(image, index, lining) {
  const isTV = index === 10
  const grid = isTV ? council : proofs
  const sample = depthSampler(grid)
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(22, 1, 10, 5200)
  const paper = new T.Texture(image)
  paper.needsUpdate = true
  paper.anisotropy = 4
  const light = paintedLight(index / 2, paper, grid)
  const action = correspondence(scene, paper, lining, light, isTV)
  const mat = new T.MeshBasicMaterial({ map: paper })
  const reflectedLight = { value: new T.Vector2() }
  mat.onBeforeCompile = (shader) => {
    light.bind(shader)
    shader.uniforms.visorLight = reflectedLight
    shader.fragmentShader = 'uniform vec2 visorLight;\n' + shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
     #include <map_fragment>
     vec2 pigmentCell=vMapUv * vec2(1672.,941.);
     if(keyMotion.x==4.){
       // Keep the new painting's own brush marks. Follow the curvature
       // of the reflected skyline in the glass, in texture coordinates.
       vec2 glass=(pigmentCell-vec2(1482.,645.))/vec2(56.,28.);
       float dome=1.-smoothstep(.62,1.,length(glass));
       float slant=glass.x-.19*glass.y+.09*glass.y*glass.y-visorLight.x;
       vec3 dusk=vec3(1.,.67,.36)*.29*exp(-abs(slant)*5.);
       dusk+=vec3(.59,.71,1.)*.10*exp(-abs(slant+.13)*22.);
       diffuseColor.rgb+=dome*(1.-diffuseColor.rgb)*visorLight.y*dusk;
     }
   `,
    )
    action.bind(shader)
  }
  mat.customProgramCacheKey = () => 'last-portrait'
  const room = new T.PlaneGeometry(W, H, 230, 130)
  const attr = room.attributes.position
  const indices = new Uint16Array(attr.count * 4),
    weights = new Float32Array(indices.length)
  const pivots = isTV
    ? [
        [836, 471],
        [303, 191],
        [440, 182],
        [705, 434],
        [1007, 391],
        [1085, 731],
      ]
    : [
        [836, 471],
        [830, 429],
        [1022, 809],
      ]
  const bones = pivots.map(() => new T.Bone())
  const world = (x, y, z) => new T.Vector3((x - W * 0.5) * (1 - z / D), (H * 0.5 - y) * (1 - z / D), z)
  function depth(x, y) {
    let z = sample(x, y) * 202 - 83
    if (isTV) {
      // Pin the screen, stand and bezel to one physical plane.
      const flat = rect(x, y, 1306, 107, 1672, 557, 103)
      z *= 1 - flat
      z += rect(x, y, 863, 408, 1184, 496, 54) * 49
    } else {
      const sheet = rect(x, y, 304, 504, 680, 762, 86)
      z += sheet * (121 - z)
      // The estimated depth crosses the veil, fingers and column. Fade
      // out geometric parallax before the right sitter. Normals still
      // use the original grid for the glass, face and velvet.
      z *= 1 - ramp(942, 1140, x)
    }
    return z
  }
  function worldAt(x, y) {
    return world(x, y, depth(x, y))
  }
  for (let j = 1; j < bones.length; j++) {
    bones[j].position.copy(worldAt(...pivots[j]))
    bones[0].add(bones[j])
  }
  for (let i = 0; i < attr.count; i++) {
    const x = attr.getX(i) + W / 2,
      y = H / 2 - attr.getY(i)
    const pos = worldAt(x, y)
    attr.setXYZ(i, pos.x, pos.y, pos.z)
    const parts = isTV
      ? [
          bell(x, y, 324, 123, 110, 128, 0.63) * ramp(448, 380, x),
          bell(x, y, 459, 127, 92, 117, 0.61),
          bell(x, y, 713, 370, 116, 112, 0.65) * ramp(814, 758, x),
          bell(x, y, 997, 334, 88, 93, 0.64),
          bell(x, y, 1098, 643, 155, 147, 0.57),
        ]
      : [rect(x, y, 591, 75, 893, 399, 120), bell(x, y, 980, 640, 218, 235, 0.32) * ramp(1140, 1020, x)]
    let remaining = 1,
      k = 1
    for (let n = parts.length - 1; n >= 0 && k < 4; n--) {
      if (parts[n] < 0.0001) continue
      const w = remaining * parts[n]
      indices[4 * i + k] = n + 1
      weights[4 * i + k++] = w
      remaining -= w
    }
    weights[4 * i] = remaining
  }
  room.setAttribute('skinIndex', new T.Uint16BufferAttribute(indices, 4))
  room.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  const relief = new T.SkinnedMesh(room, mat)
  relief.add(bones[0])
  relief.bind(new T.Skeleton(bones))
  relief.frustumCulled = false
  scene.add(relief)
  let height = 0,
    offset = 0
  function layOut(aspect) {
    camera.aspect = aspect
    height = Math.min(H, W / aspect) * (isTV ? 0.993 : 0.988)
    // Keep the raised fingertips inside the frame on narrow displays.
    offset = isTV ? 0 : Math.max(0, (W - height * aspect) * 0.5 - 14)
    camera.fov = (2 * Math.atan(height / (2 * D)) * 180) / Math.PI
    camera.updateProjectionMatrix()
  }
  const anchor = new T.Vector3(),
    upper = new T.Vector3(),
    lower = new T.Vector3()
  const lightSource = new T.Vector3(),
    ear = new T.Vector3()
  const soundDisk = new T.Vector3(),
    soundRim = new T.Vector3()
  const local = (i, x, y) => worldAt(x, y).sub(bones[i].position)
  const bud = local(1, 833, 262)
  const sun = isTV ? worldAt(1530, 83) : worldAt(1187, 366)
  const speakerTop = worldAt(speaker[0], speaker[1])
  const speakerSide = worldAt(speaker[0] + speaker[2], speaker[1])
  function draw(score, mouse, source, time, phase, t, study, preview = 0) {
    const f = source ? phase : 0
    const enter = source ? 0 : 1 - sweep(t, 0.12, 0.96)
    const lift = source ? sweep(f, 0, 0.67) : 0
    const breathe = Math.sin(time * 1.08)
    action.pose(f, enter, mouse, time, preview)
    light.set(mouse, source, phase, t, study)
    if (isTV) {
      // The queen inclines her head first. The architect turns and
      // raises his sleeve, then the index finger picks out the bay.
      const ask = pulse(f, 0.01, 0.13, 0.36),
        answer = pulse(f, 0.096, 0.345, 0.67)
      bones[1].rotation.z = -0.071 * ask + 0.013 * breathe + 0.024 * mouse.y
      bones[2].rotation.z = 0.056 * answer + 0.014 * Math.sin(time * 0.81)
      bones[3].rotation.z = -0.062 * ask + 0.098 * answer + 0.026 * mouse.y + 0.017 * Math.sin(time * 1.27)
      bones[4].rotation.z = 0.073 * answer + 0.014 * breathe
      bones[5].rotation.z = -0.038 * pulse(f, 0.225, 0.42, 0.685) + 0.005 * breathe
    } else {
      const nod = sweep(f, 0.04, 0.33)
      bones[1].rotation.z = 0.077 * nod + 0.012 * breathe + 0.018 * mouse.x
      bones[2].rotation.z = -0.027 * nod + 0.009 * breathe
      const glance = sweep(f, 0.02, 0.277)
      const glint = pulse(f, 0.028, 0.132, 0.278)
      reflectedLight.value.set(
        0.64 * mouse.x + 0.65 * Math.sin(time * 0.94) * (1 - glint) + (1.82 * glance - 0.91) * glint,
        (0.55 + 0.54 * glint) * (1 - study),
      )
    }
    const listen =
      !isTV && source ? sweep(f, 0.028, 0.3) - 0.17 * sweep(f, 0.3, 0.386) + 0.86 * sweep(f, 0.39, 0.63) : 0
    const bias = source ? sweep(t, 0, 0.59) : 0
    camera.zoom =
      1.018 +
      0.006 * breathe +
      (isTV ? 0.118 * enter + 0.19 * lift + 1.99 * bias : 0.067 * enter + 0.136 * listen)
    camera.updateProjectionMatrix()
    const scale = height / H
    const zoomIn = 1 - 1 / camera.zoom
    if (isTV) {
      // Pan toward the vanishing point without exposing the canvas edge.
      camera.position.set(
        8 * mouse.x + 731 * zoomIn,
        5 * mouse.y + Math.min(108, (H - height) * 0.34) + 168 * zoomIn,
        D,
      )
    } else {
      // Ease towards the space between the sunset and visor. Keep the
      // fingertip in shot while the paper rises, also when scrubbing back.
      camera.position.set(
        offset + mouse.x * 8 + (750 - offset) * zoomIn,
        mouse.y * 6 + scale * 111 * zoomIn - Math.min(82, (H - height) * 0.39),
        D,
      )
    }
    camera.updateMatrixWorld()
    bones[0].updateMatrixWorld(true)
    action.project(camera)
    if (isTV) {
      upper.copy(world(glassBounds[0], glassBounds[1], 0)).project(camera)
      lower.copy(world(glassBounds[2], glassBounds[3], 0)).project(camera)
      anchor.copy(upper).lerp(lower, 0.5)
    } else {
      soundDisk.copy(speakerTop).project(camera)
      soundRim.copy(speakerSide).project(camera)
      ear.copy(bud).applyMatrix4(bones[1].matrixWorld).project(camera)
      anchor.copy(action.reach)
    }
    lightSource.copy(sun).project(camera)
    return anchor.setZ(-5)
  }
  return {
    scene,
    camera,
    action,
    light,
    draw,
    layOut,
    upper,
    lower,
    lightSource,
    ear,
    soundDisk,
    soundRim,
    bones,
    relief,
  }
}
