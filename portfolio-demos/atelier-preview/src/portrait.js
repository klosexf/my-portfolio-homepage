import { paintedLight } from './relight.js'
import { swallow, skyRepair } from './swallow.js'
import { sweep } from './movement.js'
import { separateGesture, eyelids } from './gesture.js'
import * as T from 'three'
import { laptopDial } from './dial.js'
import { makeRig, ramp } from './pose.js'
import { makeEditor, displayShader } from './typing.js'
import reader from './geometry/inventor.bin'
import archivist from './geometry/archivist.bin'
import writer from './geometry/coder.bin'

const W = 1672,
  H = 941,
  D = 5,
  clamp = T.MathUtils.clamp,
  mix = T.MathUtils.lerp
const focusPoints = [
  [614, 679],
  [753, 323],
  [943, 487],
]
const targets = [
  [1092, 357],
  [511, 329],
  [1040, 442],
]
const samples = [reader, archivist, writer]

// Each grid stores the inferred relative inverse distance at 224 x 126 sites.
// Separate the landscape, sitter and desk; ease the change in distance beside
// silhouettes and keep machined surfaces and the two sitters' faces coherent.
export function depthSampler(data) {
  let z = Float32Array.from(data)
  // Filter at the small source resolution to keep depth slopes continuous.
  for (let step = 0; step < 3; step++) {
    for (const axis of [0, 1]) {
      const dst = new Float32Array(z.length)
      for (let y = 0; y < 126; y++)
        for (let x = 0; x < 224; x++) {
          let sum = 0
          for (let k = -10; k <= 10; k++)
            sum += z[axis ? x + 224 * clamp(y + k, 0, 125) : 224 * y + clamp(x + k, 0, 223)]
          dst[y * 224 + x] = sum / 21
        }
      z = dst
    }
  }
  return function depth(x, y) {
    const u = clamp((x / W) * 224 - 0.5, 0, 222.999),
      v = clamp((y / H) * 126 - 0.5, 0, 124.999)
    const a = Math.floor(u) + Math.floor(v) * 224
    return mix(mix(z[a], z[a + 1], u % 1), mix(z[a + 224], z[a + 225], u % 1), v % 1) / 255
  }
}
function distanceField(index) {
  const depth = depthSampler(samples[index])
  return (x, y) => {
    const k = depth(x, y)
    let height = -1.06 + 1.04 * ramp(0.01, 0.31, k) + k * 1.36
    if (index === 0) {
      const face = ramp(801, 1015, x) * ramp(521, 380, y) * ramp(1620, 1440, x)
      height = mix(height, 0.48 + 0.065 * (k - 0.28), face)
      // The inferred depth of the foreground arm used to pull the lower
      // bodice forward. Keep the stitch line and pendant on the same plane.
      const bodice = ramp(986, 1175, x) * ramp(1510, 1370, x) *
        ramp(315, 415, y) * ramp(759, 665, y)
      height = mix(height, 0.48 + 0.089 * ramp(373, 688, y) + 0.06 * (k - 0.3), bodice)
      const lid =
        ramp(172, 394, x - 0.268 * (y - 520)) *
        ramp(905, 754, x - 0.3 * (y - 506)) *
        ramp(254, 502, y + 0.033 * (x - 420)) *
        ramp(970, 857, y - 0.06 * (x - 600))
      height = mix(height, 0.95 + 0.00032 * (x - 550), lid)
      const touch = ramp(722, 852, x) * ramp(1360, 1230, x) *
        ramp(518, 674, y - 58 * bodice) * ramp(847, 778, y)
      height = mix(height, 0.883 + 0.13 * (k - 0.5), touch)
    } else if (index === 1) {
      height = mix(height, 0.335 + 0.09 * (k - 0.27), ramp(665, 495, x) * ramp(563, 361, y))
      const sky = ramp(516, 683, x) * ramp(500, 218, y)
      height = mix(height, -0.82, sky)
      const wrist = ramp(408, 601, x) * ramp(989, 742, x) * ramp(281, 473, y) * ramp(786, 626, y)
      height = mix(height, 0.818 + 0.033 * (k - 0.55), wrist)
    } else {
      const display =
        ramp(366, 675, x - 0.074 * (y - 332)) *
        ramp(10, 278, y) *
        ramp(1440, 1211, x - 0.06 * (y - 328)) *
        ramp(971, 746, y)
      height = mix(height, 0.493 + 0.00012 * (x - 700) + 0.00028 * (y - 330), display)
      const head = ramp(1150, 1347, x) * ramp(605, 365, y)
      height = mix(height, 1.14 + 0.43 * (k - 0.76), head)
    }
    return height
  }
}
export function createTableau(image, index) {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera((Math.atan(1 / D) * 360) / Math.PI, 1, 0.05, 32)
  const tex = new T.Texture(image)
  tex.needsUpdate = true
  tex.anisotropy = 4
  const relief = distanceField(index)
  const isPhone = index === 1
  const lid = { value: 0 },
    incident = { value: 0 }
  const finger = { value: new T.Vector2() }
  const light = paintedLight(index, tex, samples[index])
  const editor = index === 2 ? makeEditor() : null
  const stroke = { value: 0 }
  const gesture = separateGesture(index, tex)
  // A cooler, reflected key from the running device, never a luminous halo.
  function reflected(surface, grip) {
    const compile = surface.onBeforeCompile
    surface.customProgramCacheKey = () => 'reflected-' + index + '-' + grip
    surface.onBeforeCompile = (shader, r) => {
      compile.call(surface, shader, r)
      shader.uniforms.incident = incident
      const location = grip
        ? ['933.,758.', '728.,341.', '995.,676.']
        : ['1076.,285.', '419.,221.', '1251.,361.']
      const radii = grip
        ? ['195.,75.', '87.,155.', '250.,108.']
        : ['125.,151.', '168.,120.', '163.,178.']
      shader.fragmentShader =
        'uniform float incident;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
        vec2 pointPx=vec2(vMapUv.x,1.-vMapUv.y)*vec2(1672.,941.);
        vec2 dist=(pointPx-vec2(${location[index]}))/vec2(${radii[index]});
        diffuseColor.rgb+=vec3(.016,.056,.108)*incident*exp(-dot(dist,dist));
        #include <color_fragment>
      `,
        )
      light.bind(shader, isPhone && !grip)
    }
  }
  const material = new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide })
  material.customProgramCacheKey = () => 'tableau-' + index
  material.onBeforeCompile = (shader) => {
    shader.uniforms.outline = { value: gesture.mask }
    shader.uniforms.closure = lid
    shader.uniforms.finger = finger
    if (editor) {
      shader.uniforms.glass = { value: editor.texture }
      shader.uniforms.stroke = stroke
      shader.uniforms.nibUV = { value: editor.nib }
    }
    shader.fragmentShader =
      'uniform float closure; uniform sampler2D outline; uniform vec2 finger;\n' +
      (editor ? 'uniform sampler2D glass;uniform float stroke;uniform vec2 nibUV;\n' : '') +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        '#include <map_fragment>\n' +
          (editor ? displayShader : '') +
          gesture.cover +
          (index === 0 ? skyRepair : '') +
          (index === 2 ? '' : eyelids(index)),
      )
    // The hand mesh renders last and naturally restores opacity over the
    // exposed glass. RGB remains the unmodified, fully painted portrait.
    if (editor) shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      '#include <opaque_fragment>\ngl_FragColor.a = 1. - exposedGlass;',
    )
  }
  let w = (W / H) * 2,
    h = 2,
    cx = 0,
    cy = 0,
    mobile = false
  function world(x, y, z = relief(x, y), out = new T.Vector3()) {
    const factor = (D - z) / D
    return out.set((cx + (x / W - 0.5) * w) * factor, (cy + (0.5 - y / H) * h) * factor, z)
  }
  const flight = index === 0 ? swallow(scene, tex, world) : null
  reflected(material, false)
  reflected(gesture.surface, true)
  const rig = makeRig(index, world)
  scene.add(rig.root)
  const layers = []
  function addPiece(surface, grip = false) {
    const [x0, y0, sw, sh] = gesture.bounds
    const geometry = grip ? new T.PlaneGeometry(1, 1, 76, 72) : new T.PlaneGeometry(1, 1, 288, 162)
    const { position, uv } = geometry.attributes
    const z = new Float32Array(position.count)
    for (let j = 0; j < position.count; j++) {
      if (grip) uv.setXY(j, (x0 + uv.getX(j) * sw) / W, 1 - (y0 + (1 - uv.getY(j)) * sh) / H)
      const x = uv.getX(j) * W,
        y = (1 - uv.getY(j)) * H
      z[j] = grip ? gesture.depth(x, y, relief(x, y)) : relief(x, y)
    }
    const mesh = rig.attach(geometry, surface, grip)
    if (grip) {
      mesh.renderOrder = 2
      mesh.material.depthWrite = false
    }
    scene.add(mesh)
    layers.push({ position, uv, z })
  }
  addPiece(material)
  addPiece(gesture.surface, true)
  const dial = index === 0 ? laptopDial() : null
  if (dial) scene.add(dial)
  const contact = new T.Vector3(),
    anchor = new T.Vector3(),
    midpoint = new T.Vector3(),
    visible = new T.Vector3()
  function layOut(aspect) {
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    mobile = matchMedia('(max-aspect-ratio:1/1)').matches
    const ratio = W / H
    h = (mobile ? 2.074 : 2.094) * Math.max(1, aspect / ratio)
    w = h * ratio
    const span = (2 * aspect) / w
    const center = [0.581, 0.313, 0.665][index]
    const fx = mobile ? clamp((center - span * 0.5) / (1 - span), 0.14, 0.87) : [0.51, 0.38, 0.5][index]
    const fy = mobile ? 0.38 : Math.max(0.245, 0.041 / (h - 2))
    cx = (0.5 - fx) * (w - 2 * aspect)
    cy = (fy - 0.5) * (h - 2)
    const point = new T.Vector3()
    for (const { position, uv, z } of layers) {
      for (let j = 0; j < position.count; j++) {
        world(uv.getX(j) * W, (1 - uv.getY(j)) * H, z[j], point)
        position.setXYZ(j, point.x, point.y, point.z)
      }
      position.needsUpdate = true
    }
    rig.refit()
    midpoint.copy(world(...targets[index]))
    if (dial) {
      dial.position.copy(world(...focusPoints[0], 1.19))
      dial.scale.setScalar(0.081 * Math.min(1.28, h / 2))
      dial.visible = !mobile && aspect < 2.2 && aspect > 1.19
    }
  }
  const corners = editor
    ? [
        [716, 352],
        [1202, 348],
        [1228, 632],
        [736, 648],
      ].map(([x, y]) => ({ x, y, pt: new T.Vector3() }))
    : []
  const sky = new T.Vector3()
  const limb = new T.Vector3()
  const lens = new T.Vector3()
  const sight = new T.Quaternion()
  const pan = new T.Vector3()
  function draw(score, mouse, source, time, phase, transition = 0, study = 0) {
    const p = source ? phase : 0
    light.set(mouse, source, phase, transition, study)
    if (editor) stroke.value = (1 - study) * sweep(p, .554, .679)
    rig.animate(p, time)
    flight?.(time, p)
    incident.value =
      index === 0
        ? sweep(p, 0.135, 0.28)
        : index === 1
          ? sweep(p, 0.03, 0.209)
          : 0.26 + 0.74 * sweep(p, 0.503, 0.614)
    // Eyelid motion runs in real seconds. A half-blink cannot get
    // stranded on a paused scroll. Vary the intervals between blinks.
    const cycle = (time + (index === 0 ? 2.25 : 1.13)) % 15.41
    lid.value = 0
    for (const at of [3.51, 9.46, 13.26]) {
      const elapsed = cycle - at
      if (elapsed >= 0 && elapsed < 0.217)
        lid.value = ramp(0, 0.081, elapsed) * (1 - ramp(0.088, 0.217, elapsed))
    }
    editor?.set(p)
    if (dial?.visible) dial.userData.spin(time, score.brass, mouse)
    // Map the skinned fingertip back onto the metal in painting space.
    // The contact shadow widens and fades as the hand lifts away.
    if (index === 0) {
      const tip = rig.jointPoint(world(922, 796, 0.9277, contact), 'point')
      const k = D / (D - tip.z)
      finger.value.set((0.5 + (tip.x * k - cx) / w) * W, (0.5 - (tip.y * k - cy) / h) * H)
    }
    if (isPhone) rig.jointPoint(world(753, 323, 0.855, anchor), 'grip')
    else if (dial?.visible) anchor.copy(dial.position)
    else anchor.copy(world(...focusPoints[index]))
    // First keep her chin and fingertips in the same shot. Accelerate the
    // push only as the hand comes to rest. The other two shots track a device.
    const push =
      index === 0
        ? score.dolly * (0.6 + 0.51 * sweep(p, 0.378, 0.898))
        : isPhone
          ? 0.49 * sweep(p, 0.1, 0.41) + 0.89 * sweep(p, 0.391, 0.67)
          : 0.97 * sweep(p, 0.09, 0.535) + 1.31 * sweep(p, 0.517, 0.925)
    const amount = (source ? push : score.incoming * 0.53) * (mobile ? 0.52 : 1)
    const focus = mobile ? sweep(p, 0.21, 0.61) : sweep(p, 0.255, 0.756)
    const aim = (
      mobile
        ? [
            [975, 505],
            [584, 324],
            [922, 498],
          ]
        : [
            [875, 527],
            [659, 317],
            [937, 516],
          ]
    )[index]
    pan.copy(midpoint).lerp(isPhone ? anchor : world(...aim), focus)
    const follow = amount / (D - pan.z)
    pan.multiplyScalar(
      follow + (1 - follow) * focus * (mobile ? 0.91 : isPhone ? 0.77 : index === 2 ? 0.68 : 0.39),
    )
    const side =
      (mobile ? [0.023, 0.009, -0.025] : [0.042, -0.045, 0.058])[index] *
      Math.sin(Math.PI * sweep(p, 0, 0.92))
    // Keep the approach within the extended field of the most distant mesh.
    const maxX =
        (mobile ? Math.max(0, (w / 2 - camera.aspect) * 0.685) : 0) +
        amount * camera.aspect * 0.19 +
        0.024,
      maxY = amount * 0.188 + 0.02
    camera.position.set(
      clamp(pan.x + side, -maxX, maxX) + mouse.x * 0.027,
      clamp(pan.y, -maxY, maxY) + mouse.y * 0.017,
      D - amount,
    )
    camera.rotation.set(
      mouse.y * 0.004,
      -mouse.x * 0.006,
      score.roll * (source ? (isPhone ? -1 : 1) : -0.42),
    )
    if (isPhone) {
      // Tilt the actual view up from the hand, keeping the depth of the
      // sitter, phone and sky. The outer edge gives us the moon's angular size.
      world(622, 95, undefined, sky)
      world(637, 95, sky.z, limb)
      if (source && transition > 0) {
        sight.copy(camera.quaternion)
        camera.lookAt(sky)
        camera.quaternion.slerp(sight, 1 - sweep(transition, .033, .44, .4, .47))
      }
    }
    camera.updateMatrixWorld()
    visible.copy(anchor).project(camera)
    if (isPhone) {
      sky.project(camera)
      limb.project(camera)
      rig.jointPoint(world(775, 239, gesture.depth(775, 239, 0), lens), 'grip').project(camera)
    }
    // Keep each travelling light on its source, including in portrait crops.
    if (index === 0 && (!dial.visible || Math.abs(visible.x) > 0.94))
      visible.copy(contact).project(camera)
    if (editor) {
      world(392, 205, undefined, sky).project(camera)
      corners.forEach(({ x, y, pt }) => pt.copy(world(x, y)).project(camera))
      const point = p < 0.21 ? [1100, 434] : [editor.caret.x, editor.caret.y]
      visible.copy(world(...point)).project(camera)
    }
    if (
      mobile ||
      (dial && !dial.visible) ||
      camera.aspect < 1.17 ||
      Math.abs(visible.y) > 0.8 ||
      Math.abs(visible.x) > 0.89
    )
      visible.z = -5
    return visible
  }
  return { scene, camera, layOut, draw, light, flight, limb, lens, sky, corners: corners.map((c) => c.pt) }
}
