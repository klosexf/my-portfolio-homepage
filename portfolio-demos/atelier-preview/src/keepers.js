import { paintedLight } from './relight.js'
import * as T from 'three'
import { depthSampler } from './portrait.js'
import { ramp } from './pose.js'
import { sweep } from './movement.js'
import depth from './geometry/hours.bin'
import pigments from './keepers.glsl'

const W = 1672,
  H = 941,
  D = 2352.5
const { lerp } = T.MathUtils
const sample = depthSampler(depth)
const oval = (x, y, cx, cy, w, h, edge = 0.3) =>
  ramp(1, edge, ((x - cx) / w) ** 2 + ((y - cy) / h) ** 2)
const sleeve = (x, y) =>
  ramp(1200, 1310, x) * ramp(1600, 1400, x) * ramp(480, 692, y) * ramp(842, 764, y)

// A separate, continuous mesh from index finger to elbow. The independently
// painted lining fills the portion of the red velvet uncovered on withdrawal.
const silhouette = new Path2D(
  'M918 497 Q923 495 945 491 Q983 481 996 482 L1049 494 Q1065 492 1084 508 ' +
    'L1178 560 Q1208 572 1230 597 Q1316 684 1352 698 L1427 740 L1370 819 L1278 780 ' +
    'Q1228 698 1190 652 Q1176 635 1162 628 Q1127 619 1061 585 L1051 588 ' +
    'Q1044 601 1060 610 Q1072 620 1066 627 Q1055 626 1038 617 L1016 607 ' +
    'Q1001 600 998 574 L989 553 Q983 539 1025 516 L991 506 ' +
    'Q968 505 932 510 Q918 511 918 497 Z',
)
function handMatte(clear) {
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')
  ctx.fillRect(0, 0, W, H)
  if (clear) {
    ctx.shadowColor = '#fff'
    ctx.shadowBlur = 9
  }
  ctx.fillStyle = ctx.strokeStyle = '#fff'
  ctx.lineJoin = 'round'
  ctx.lineWidth = clear ? 5 : 0.65
  ctx.fill(silhouette)
  ctx.stroke(silhouette)
  const fade = ctx.createLinearGradient(1210, 655, 1308, 701)
  fade.addColorStop(0, 'rgba(0,0,0,0)')
  fade.addColorStop(1, '#000')
  ctx.fillStyle = fade
  ctx.fillRect(1150, 560, 410, 304)
  const map = new T.CanvasTexture(c)
  map.anisotropy = 4
  return map
}

// The fist passes *in front of* two lines of embroidery. Even a short lift
// pulls those lines apart if the knuckles and doublet share vertices.
const forearm = new Path2D(
  'M675 362 Q685 363 696 372 L757 414 Q768 423 802 438 L830 467 ' +
    'Q842 459 857 469 L880 490 Q892 501 885 516 L915 542 ' +
    'Q927 535 933 549 Q939 542 944 552 L986 594 Q999 600 1018 626 ' +
    'L1074 664 L1058 790 L992 837 Q948 832 903 789 L849 711 ' +
    'Q832 707 830 685 Q802 681 811 655 L816 649 Q810 640 823 628 ' +
    'L804 594 L772 565 L775 554 Q756 519 737 517 Q709 516 677 503 ' +
    'Q676 515 661 512 L637 513 Q630 514 612 497 Q602 489 610 474 ' +
    'Q606 470 609 462 Q598 454 612 437 L616 430 Q607 413 625 402 ' +
    'L643 383 Q646 380 653 379 Q666 362 675 362 Z',
)
function armMatte() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')
  ctx.fillRect(0, 0, 512, 512)
  ctx.translate(-576, -330)
  ctx.lineJoin = 'round'
  // Red extends the underpainting past the old contour. Green is the
  // crisp edge of the moving arm. Keep both in one small texture.
  ctx.fillStyle = ctx.strokeStyle = ctx.shadowColor = '#f00'
  ctx.shadowBlur = 7
  ctx.lineWidth = 4
  ctx.stroke(forearm)
  ctx.fill(forearm)
  ctx.shadowBlur = 0
  ctx.fillStyle = ctx.strokeStyle = '#fff'
  ctx.lineWidth = 0.8
  ctx.stroke(forearm)
  ctx.fill(forearm)
  return new T.CanvasTexture(canvas)
}

const armDepth = 410
// Both joints share the same pivot, independent of tessellation. The
// support follows camera orientation and the forearm rotates about it.
const elbow = [1054, 746, armDepth]
const upperEdge = (x) => Math.max(348, Math.min(474, 0.56 * x - 39), 1001 - x)
function support(x, y) {
  return ramp(695, 815, x) * ramp(1280, 1200, x) * ramp(480, 590, y) * ramp(903, 849, y)
}

function height(x, y) {
  let z = 42 + 362 * sample(x, y)
  const faces = [
    [419, 230, 250, 244, 174],
    [819, 182, 249, 264, 154],
    [1354, 219, 285, 249, 218],
  ]
  for (const [cx, cy, w, h, d] of faces)
    z = lerp(z, d + 56 * oval(x, y, cx, cy, w, h, 0.02), oval(x, y, cx, cy, w, h, 0.56))
  z = lerp(z, 453, ramp(318, 456, x) * ramp(731, 566, x) * ramp(437, 583, y))
  // Ease the depth change across the whole sleeve, beyond the moving mesh.
  const upper = upperEdge(x)
  return lerp(
    z,
    armDepth,
    ramp(456, 594, x) * ramp(1320, 1200, x) * ramp(upper - 156, upper, y) * ramp(928, 852, y),
  )
}
function world(x, y, z = height(x, y)) {
  const k = (D - z) / D
  return new T.Vector3((x - W / 2) * k, (H / 2 - y) * k, z)
}

// Joint weights run up to the support points, leaving the bench, hourglass
// and the fingertips resting on its cap outside the moving shoulder.
function influences(x, y, layer) {
  if (layer === 'watch') {
    // Only the soft folds between cuff and elbow absorb the bend.
    return [
      [4, ramp(1680, 1564, x + y)],
      [3, 1],
    ]
  }
  if (layer === 'finger') {
    const finger = ramp(1075, 972, x) * ramp(555, 511, y)
    const hand = ramp(1220, 1090, x)
    return [
      [8, finger],
      [7, hand],
      [6, 1],
    ]
  }
  const edge = ramp(0, 78, Math.min(x, W - x, y, H - y))
  // A soft elbow bend around a planted hand. The pads on the glass are still.
  const cradle = oval(x, y, 295, 633, 289, 180, 0.31) * ramp(445, 368, x) * ramp(425, 517, y)
  return [
    [6, sleeve(x, y)],
    [9, cradle],
    [3, support(x, y)],
    [
      1,
      oval(x, y, 390, 237, 257, 287, 0.51) *
        ramp(507, 403, y) *
        (1 - ramp(504, 554, x) * ramp(345, 395, y)),
    ],
    [
      2,
      oval(x, y, 813, 156, 255, 254, 0.56) *
        ramp(395, 323, y) *
        ramp(402, 311, y + Math.max(0, 805 - x) * 0.62),
    ],
    [5, oval(x, y, 1395, 224, 320, 320, 0.43) * ramp(505, 372, y)],
  ].map(([id, f]) => [id, f * edge])
}
export function makeKeepers(image, lining) {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(22.62, 1, 10, 4000)
  const art = new T.Texture(image),
    under = new T.Texture(lining)
  for (const t of [art, under]) {
    t.anisotropy = 4
    t.needsUpdate = true
  }
  const light = paintedLight(3, art, depth)
  const u = {
    under: { value: under },
    erase: { value: handMatte(true) },
    armMask: { value: armMatte() },
    pivot: { value: new T.Vector2(elbow[0], elbow[1]) },
    armAngle: { value: 0 },
    epoch: { value: 0 },
    touch: { value: 0 },
    sunset: { value: 0 },
    tide: { value: 0 },
    flutter: { value: new T.Vector3() },
    advance: { value: 0 },
    palm: { value: new T.Vector2() },
  }
  function paint(layer) {
    const hand = layer === 'finger'
    const watch = layer === 'watch'
    const surface = new T.MeshBasicMaterial({
      map: art,
      transparent: hand || watch,
      depthWrite: !hand && !watch,
      depthTest: !hand && !watch,
      alphaMap: hand ? handMatte(false) : null,
      side: T.DoubleSide,
    })
    surface.forceSinglePass = true
    surface.customProgramCacheKey = () => 'watchmakers-' + layer
    surface.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, u)
      shader.fragmentShader =
        pigments +
        '\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          diffuseColor.rgb=oil(diffuseColor.rgb, vMapUv, ${hand}, ${watch}, map);
          ${watch ? 'diffuseColor.a *= armOpacity(vMapUv);' : ''}`,
        )
      light.bind(shader)
    }
    return surface
  }
  const bones = [],
    bind = []
  for (const [x, y, z, parent] of [
    [836, 470.5, 0],
    [299, 435, 167, 0],
    [860, 349, 165, 0],
    [...elbow, 0],
    [...elbow, 3],
    [1464, 459, 181, 0],
    [1379, 764, 433, 0],
    [1152, 587, 445, 6],
    [1053, 519, 427, 7],
    [473, 577, 440, 0],
  ]) {
    const b = new T.Bone()
    ;(bones[parent] || scene).add(b)
    b.position.copy(world(x, y, z))
    if (parent !== undefined) b.position.sub(world(...bind[parent].point))
    bones.push(b)
    bind.push({ position: b.position.clone(), point: [x, y, z] })
  }
  scene.updateMatrixWorld(true)
  const skeleton = new T.Skeleton(bones)
  // Back to front, including the fingertip when it crosses the watch face.
  for (const [layer, x0, y0, width, heightPx, nx, ny] of [
    ['portrait', 0, 0, W, H, 276, 159],
    ['watch', 576, 330, 512, 512, 96, 96],
    ['finger', 890, 458, 563, 383, 114, 79],
  ]) {
    const geo = new T.PlaneGeometry(1, 1, nx, ny)
    const { position, uv } = geo.attributes
    const ids = new T.Uint16BufferAttribute(new Uint16Array(uv.count * 4), 4)
    const weights = new T.Float32BufferAttribute(new Float32Array(uv.count * 4), 4)
    for (let i = 0; i < uv.count; i++) {
      const x = x0 + uv.getX(i) * width
      const y = y0 + (1 - uv.getY(i)) * heightPx
      uv.setXY(i, x / W, 1 - y / H)
      let z = height(x, y)
      if (layer === 'watch') z = armDepth
      if (layer === 'finger')
        z = lerp(423 + 22 * oval(x, y, 1110, 551, 230, 139), z, ramp(1105, 1250, x))
      const p = world(x, y, z)
      position.setXYZ(i, p.x, p.y, p.z)
      let left = 1,
        k = 0
      for (const [b, w] of influences(x, y, layer)) {
        if (w <= 0) continue
        ids.array[4 * i + k] = b
        weights.array[4 * i + k] = left * w
        left *= 1 - w
        if (++k === 3 || left < 1e-6) break
      }
      weights.array[4 * i + k] = left
    }
    geo.setAttribute('skinIndex', ids)
    geo.setAttribute('skinWeight', weights)
    const mesh = new T.SkinnedMesh(geo, paint(layer))
    mesh.name = layer
    mesh.renderOrder = layer === 'finger' ? 2 : layer === 'watch' ? 1 : 0
    mesh.bindMode = T.DetachedBindMode
    mesh.bind(skeleton, new T.Matrix4())
    mesh.frustumCulled = false
    scene.add(mesh)
  }
  const glass = new T.Vector3(),
    rim = new T.Vector3()
  function layOut() {
    camera.aspect = Math.max(1.27, innerWidth / innerHeight)
    camera.fov = (360 / Math.PI) * Math.atan(Math.min(H, W / camera.aspect) / (2 * D * 1.022))
    camera.updateProjectionMatrix()
  }
  const anchor = new T.Vector3()
  function joint(i, v) {
    return v.applyMatrix4(skeleton.boneInverses[i]).applyMatrix4(bones[i].matrixWorld)
  }
  function draw(_score, mouse, source, time, phase, transition = 0, study = 0) {
    light.set(mouse, source, phase, transition, study)
    const p = source ? phase : 0
    const lift = sweep(p, 0.005, 0.212, 0.38, 0.48)
    const present = sweep(p, 0.055, 0.24) - sweep(p, 0.395, 0.625)
    const touch = sweep(p, 0.149, 0.294, 0.36, 0.425) - sweep(p, 0.341, 0.514, 0.42, 0.4)
    const reach = sweep(p, 0.045, 0.254) - sweep(p, 0.351, 0.565)
    const spent = sweep(p, 0.291, 0.474)
    const blink = (offset, cycle) => {
      const z = (time + offset) % cycle
      return ramp(0, 0.085, z) * (1 - ramp(0.093, 0.21, z))
    }
    u.flutter.value.set(blink(0.5, 5.67), blink(2.2, 6.42), blink(4.2, 5.28))
    u.epoch.value = time
    u.touch.value = touch
    u.advance.value = spent
    u.tide.value = mouse.dawn
    u.sunset.value = sweep(p, 0.06, 0.67)
    bones.forEach((b, i) => b.position.copy(bind[i].position))
    // Separate beats: looking in, presenting the dial, touching, withdrawing.
    const settle = sweep(p, 0.002, 0.132) - sweep(p, 0.262, 0.463)
    bones[9].rotation.set(-0.013 * settle, 0.021 * settle, -0.042 * settle)
    bones[1].rotation.set(
      0.021 * lift,
      0.043 * lift,
      -0.07 * lift + 0.034 * spent + 0.012 * Math.sin(time * 1.25) + .018*mouse.y,
    )
    bones[2].rotation.set(
      0.029 * present,
      -0.031 * present,
      0.047 * present - 0.023 * spent + 0.011 * Math.sin(time * 1.06 + 2) - .016*mouse.x,
    )
    bones[2].position.y -= 3.8 * present
    bones[1].position.x += 3.8 * lift
    bones[5].position.x -= 4.4 * reach
    // Keep the hand parallel to the sensor as the camera travels sideways.
    // This preserves ratios in projection too, not just in world space.
    const sideways = Math.sin(Math.PI * sweep(p, 0, 0.85))
    camera.rotation.set(mouse.y * 0.0016, -mouse.x * 0.002 - 0.014 * sideways, -0.016 * sideways)
    // A single hinge degree of freedom. The small settling beat ends
    // before the tap, then the hand is held still until the finger leaves.
    const raise = sweep(p, 0.055, 0.232, 0.37, 0.48)
    const rest = sweep(p, 0.232, 0.287, 0.43, 0.48)
    const lower = sweep(p, 0.395, 0.625, 0.44, 0.46)
    bones[3].rotation.set(camera.rotation.x, camera.rotation.y, 0)
    bones[4].rotation.z = -0.083 * raise + 0.004 * rest + 0.079 * lower
    u.armAngle.value = bones[4].rotation.z
    bones[5].rotation.set(
      0.013 * reach,
      -0.042 * reach,
      0.054 * reach - 0.016 * spent + 0.012 * Math.cos(time * 1.2) + .02*mouse.y,
    )
    bones[6].rotation.set(0.018 * reach, -0.008 * reach, -0.027 * reach)
    bones[7].rotation.z = -0.098 * reach + 0.065 * touch
    bones[8].rotation.z = 0.13 * touch - 0.056 * reach
    scene.updateMatrixWorld(true)
    const wrist = joint(4, world(846, 503))
    // Reach the *moving* watch face and plant there. Solve in the elbow's
    // parent coordinates, including depth. Reverse scroll needs no inertia.
    const fingertip = () =>
      joint(8, world(919, 502, 423 + 22 * oval(919, 502, 1110, 551, 230, 139)))
    const point = fingertip()
    const goal = joint(4, world(861, 505))
    goal.sub(point).multiplyScalar(touch)
    goal.y += 23 * (reach - touch)
    goal.x -= 18 * (reach - touch)
    bones[6].position.addScaledVector(goal, 0.36)
    bones[7].position.addScaledVector(
      goal.clone().applyQuaternion(bones[6].quaternion.clone().invert()),
      0.64,
    )
    scene.updateMatrixWorld(true)
    const tip = fingertip()
    u.palm.value.set(
      ((tip.x * D) / (D - tip.z) - 83) * 0.82,
      ((-tip.y * D) / (D - tip.z) - 31.5) * 0.82,
    )
    // Hold parallax within the angle where all surfaces stay front facing.
    const push = 213 * sweep(p, 0, 0.32) + 244 * sweep(p, 0.29, 0.85)
    camera.zoom = 1 + 0.085 * sweep(p, 0, 0.33) + 0.39 * sweep(p, 0.29, 0.875)
    camera.updateProjectionMatrix()
    const aspect = camera.aspect
    const crop = Math.max(0, H - W / aspect)
    camera.position.set(
      mouse.x * 9 - 44 * sideways,
      mouse.y * 4 + crop * 0.07 * (1 - lift) + (wrist.y * push) / (D - wrist.z),
      D - push,
    )
    camera.updateMatrixWorld()
    const c = world(517, 710, 453).project(camera)
    const w = world(648, 710, 453).project(camera)
    glass.set(0.5 + 0.5 * c.x, 0.5 - 0.5 * c.y, (w.x - c.x) * 0.5)
    anchor.copy(wrist).project(camera).setZ(-5)
    rim.copy(joint(4, world(866, 503))).project(camera)
    return anchor
  }
  return { scene, camera, layOut, draw, light, glass, rim }
}
