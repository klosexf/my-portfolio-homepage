import * as T from 'three'
import { ramp } from './pose.js'
import { sweep } from './movement.js'

// Coordinates on the two 1672 x 941 paintings. Each sleeve has an actual
// painted lining underneath it. Fingers, carried objects and cuffs share
// a pivot. No deformation field crosses a hand, the jawline or the visor.
const W = 1672,
  H = 941,
  D = 2352.5
const letter = {
  name: 'letter',
  bounds: [288, 489, 416, 344],
  pivot: [365, 781],
  depth: 148,
  path: 'M325 522 Q373 528 445 524 L547 520 L615 515 L622 512 L621 523 L630 569 L642 610 L653 642 L663 682 L678 716 L686 734 Q571 731 492 731 L413 734 L418 759 L411 783 L395 803 L365 816 L343 795 L326 763 L332 736 Q316 729 322 716 Q306 697 316 680 Q310 654 329 648 L360 637 L373 638 L363 607 L350 585 L338 553 Z',
  seam: [0, 755, 0, 804],
}
const pinch = {
  name: 'pinch',
  bounds: [1324, 348, 304, 296],
  pivot: [1390, 554],
  depth: 76,
  path: 'M1332 561 L1413 543 L1441 528 L1468 515 Q1473 502 1490 499 L1493 490 L1497 489 L1498 482 L1508 476 L1511 481 L1527 461 Q1533 453 1536 406 Q1535 401 1548 398 L1563 377 L1586 371 Q1608 364 1605 372 Q1604 377 1587 379 L1570 387 Q1593 391 1602 398 Q1617 399 1606 411 L1593 425 L1584 439 L1570 459 L1562 464 L1544 485 L1549 502 L1552 509 L1540 513 L1536 521 L1527 527 L1519 536 Q1500 592 1454 620 L1370 637 Z M1568 413 L1578 411 L1586 412 L1576 423 Q1568 420 1568 413Z',
  seam: [1467, 530, 1396, 581],
}
const bird = {
  name: 'swift',
  bounds: [1210, 138, 85, 63],
  pivot: [1254, 172],
  depth: -51,
  path: 'M1225 147 Q1266 154 1264 168 L1266 169 Q1270 162 1280 168 L1275 169 L1264 177 L1227 195 L1252 177 L1222 180 L1243 175 L1221 170 L1251 172 Q1249 157 1225 147 Z',
}
const point = {
  name: 'point',
  bounds: [798, 353, 408, 230],
  pivot: [835, 445],
  depth: 117,
  path: 'M803 389 Q832 366 875 397 L908 406 L926 418 L949 417 L967 425 L984 422 L1005 430 L1035 429 L1050 432 Q1060 419 1068 426 Q1079 422 1086 433 L1114 423 L1129 422 L1143 421 L1183 420 Q1191 423 1181 427 L1143 434 L1160 448 L1152 461 Q1150 466 1142 463 L1110 458 L1093 460 L1090 479 L1081 491 L1070 496 L1056 490 L1029 507 L945 543 L895 582 L831 515 Z',
  seam: [901, 0, 833, 0],
}
function mask(shapes, clear, bounds) {
  const c = document.createElement('canvas')
  const [x, y, w, h] = bounds
  c.width = w
  c.height = h
  const g = c.getContext('2d')
  g.fillRect(0, 0, w, h)
  g.translate(-x, -y)
  for (const s of shapes) {
    g.save()
    const outline = new Path2D(s.path)
    g.fillStyle = g.strokeStyle = '#fff'
    g.lineJoin = 'round'
    g.lineWidth = clear ? 5 : 0.55
    if (clear) {
      g.shadowBlur = 6
      g.shadowColor = '#fff'
    }
    g.fill(outline, 'evenodd')
    g.stroke(outline)
    if (s.seam) {
      g.shadowBlur = 0
      const fade = g.createLinearGradient(...s.seam)
      fade.addColorStop(clear ? 0.18 : 0, 'rgba(0,0,0,0)')
      fade.addColorStop(1, 'black')
      g.fillStyle = fade
      g.fillRect(...s.bounds)
    }
    g.restore()
  }
  const tex = new T.CanvasTexture(c)
  tex.anisotropy = 4
  return tex
}

function joint(scene, image, shape, light, hasPaint) {
  const {
    bounds: [x, y, w, h],
    pivot: [cx, cy],
    depth: z,
  } = shape
  const k = 1 - z / D
  const geom = new T.PlaneGeometry(w, h, 36, 26)
  const { uv, position } = geom.attributes
  geom.setAttribute('uv1', uv.clone())
  for (let i = 0; i < position.count; i++) {
    const u = x + w * uv.getX(i),
      v = y + h * (1 - uv.getY(i))
    uv.setXY(i, u / W, 1 - v / H)
    position.setXYZ(i, (u - cx) * k, (cy - v) * k, 0)
  }
  const matte = hasPaint ? mask([shape], false, shape.bounds) : null
  if (matte) matte.channel = 1
  const material = new T.MeshBasicMaterial({
    map: image,
    alphaMap: matte,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    side: T.DoubleSide,
  })
  material.forceSinglePass = true
  material.onBeforeCompile = (shader) => light.bind(shader)
  material.customProgramCacheKey = () => 'atelier-gesture'
  const part = new T.Mesh(geom, material)
  part.name = shape.name
  part.position.set((cx - W * 0.5) * k, (H * 0.5 - cy) * k, z)
  part.frustumCulled = false
  part.renderOrder = shape === letter ? 3 : 2
  scene.add(part)
  const rest = part.position.clone()
  const mark = new T.Vector3()
  return {
    part,
    rest,
    k,
    project(x, y, camera, out) {
      part.updateMatrixWorld()
      mark.set((x - cx) * k, (cy - y) * k, 0)
      return out.copy(mark).applyMatrix4(part.matrixWorld).project(camera)
    },
  }
}
const pulse = (p, a, b, c) => sweep(p, a, b) - sweep(p, b, c)
export function correspondence(scene, paper, lining, light, isTV) {
  const shapes = isTV ? [point] : [letter, pinch, bird]
  const under = lining ? new T.Texture(lining) : null
  if (under) under.needsUpdate = true
  const clear = lining ? mask(shapes, true, [0, 0, W, H]) : null
  const lightPass = { value: 0 }
  const limbs = shapes.map((s) => joint(scene, paper, s, light, !!lining))
  const [lead, hand, swift] = limbs
  const reach = new T.Vector3(),
    pin = new T.Vector3()
  const wing = swift?.part.geometry.attributes.position
  const neutral = wing?.clone()
  const eye = { value: new T.Vector2() }
  function bind(shader) {
    shader.uniforms.underpaint = { value: under }
    shader.uniforms.erase = { value: clear }
    shader.uniforms.eyeAct = eye
    shader.uniforms.gesture = lightPass
    shader.fragmentShader =
      'uniform sampler2D underpaint,erase; uniform vec2 eyeAct; uniform float gesture;\n' +
      shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #include <map_fragment>
      float fill=texture2D(erase,vMapUv).g;
      diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(underpaint,vMapUv).rgb,fill);
      vec2 pixelAt=vec2(vMapUv.x,1.-vMapUv.y)*vec2(1672.,941.);
      if (keyMotion.x==4.){
        // The lash follows the upper and lower arcs of each painted eye.
        bool nearEye=pixelAt.x>690.;
        vec2 origin=nearEye?vec2(701.,265.):vec2(646.,266.);
        vec2 size=nearEye?vec2(37.,11.):vec2(24.,9.);
        float t=(pixelAt.x-origin.x)/size.x;
        if(t>0. && t<1. && abs(pixelAt.y-262.)<21.){
          float arch=4.*t*(1.-t);
          float chord=origin.y-t*(nearEye?8.:-6.);
          float upper=chord-.52*arch*size.y;
          float lower=chord+.78*arch*size.y;
          float seam=mix(upper,lower,eyeAct.x);
          float soft=smoothstep(.0,.16,t)*(1.-smoothstep(.84,1.,t));
          float shift=soft*smoothstep(upper-1.,upper+2.,pixelAt.y)*(1.-smoothstep(lower-3.,lower,pixelAt.y));
          vec3 iris=texture2D(map,vMapUv-vec2(eyeAct.y*.0011,-.0006)).rgb;
          diffuseColor.rgb=mix(diffuseColor.rgb,iris,shift);
          vec3 lid=texture2D(map,vec2(vMapUv.x,1.-(upper-6.-(seam-pixelAt.y)*.22)/941.)).rgb;
          lid=mix(lid,vec3(.49,.244,.119),.47)*(.93-.21*arch);
          float lash=(1.-smoothstep(.45,1.85,abs(seam-pixelAt.y)))*sqrt(arch);
          float fold=smoothstep(upper-5.,upper,pixelAt.y)*(1.-smoothstep(seam,seam+2.,pixelAt.y));
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(lid,vec3(.18,.068,.028),lash),soft*fold*smoothstep(.01,.32,eyeAct.x));
        }
        vec2 shadow=(pixelAt-vec2(491.-gesture*30.,645.-gesture*37.))/vec2(195.,128.);
        diffuseColor.rgb*=1.-.31*exp(-dot(shadow,shadow)*1.6)*fill;
      }
    `,
    )
  }
  function pose(f, entry, mouse, time, preview) {
    const idle = 1 - sweep(f, 0.0, 0.43)
    const air = Math.sin(time * 1.23)
    const look = mouse.y * idle
    const cast = lead.part
    cast.position.copy(lead.rest)
    if (isTV) {
      // Wind up, reach to the keystone, settle. The cuff and hand travel
      // with the sleeve in one shoulder rotation, preserving their lengths.
      const ask = pulse(f, 0.01, 0.105, 0.243),
        pointUp = sweep(f, 0.108, 0.392)
      const hold = pointUp - 0.26 * sweep(f, 0.397, 0.705)
      const explain = preview * (1 - pointUp)
      const ret = entry * 0.136 + 0.115 * ask
      cast.rotation.set(
        0.018 * air - 0.075 * hold,
        -0.064 * hold,
        -0.035 -
          ret +
          0.317 * hold +
          0.145 * explain +
          idle * (0.02 * air + 0.068 * look + 0.022 * mouse.x),
      )
      return
    }
    // The letter comes to rest before the projected elevation answers.
    // The wax stays pressed into the fold throughout this passage.
    const offer = 0.42 * pulse(f, 0.002, 0.132, 0.315) - 0.29 * sweep(f, 0.16, 0.42)
    const anticipate = pulse(f, 0.0, 0.043, 0.103)
    const pinch = sweep(f, 0.025, 0.19) - 0.48 * sweep(f, 0.23, 0.315) - 0.52 * sweep(f, 0.33, 0.5)
    const tap = preview * idle
    cast.rotation.set(
      -0.18 * offer + 0.02 * air,
      -0.24 * offer,
      0.021 -
        0.114 * entry -
        0.025 * anticipate +
        0.237 * offer +
        idle * (0.021 * air + 0.047 * mouse.x + 0.032 * tap),
    )
    cast.position.y += 13 * offer + idle * (3.7 * air + 5 * look + 4 * tap)
    cast.position.z += 94 * offer
    hand.part.rotation.z =
      -0.035 -
      0.086 * entry +
      0.21 * pinch +
      idle * (0.03 * Math.sin(time * 1.36 + 0.4) + 0.052 * look + 0.027 * mouse.x + 0.054 * tap)
    const beat = (time + 1.63) % 5.47
    eye.value.set(
      Math.max(pulse(beat, 0.0, 0.085, 0.219), pulse(f, 0.158, 0.2, 0.247)),
      mouse.x * 0.8 + 0.8 * offer,
    )
    lightPass.value = offer
    // The swallow enters and leaves above the frame. The trajectory
    // wraps only out of sight, so it never glides backwards at rest.
    const flight = sweep(f, 0, 0.63)
    const path = (2 * ((time + 5.4) % 11)) / 11 - 1
    const flap = 1.21 * Math.sin(time * 7.15 + flight * 12) * (0.79 + 0.21 * Math.sin(time * 2.39))
    const bird = swift.part
    bird.position.copy(swift.rest)
    bird.position.x += 28 + 268 * Math.sin(path * 1.15) + 271 * flight
    bird.position.y += 19 + 245 * path ** 4 + 8 * Math.cos(time * 1.68) + 93 * flight
    bird.rotation.z = 0.88 * path ** 3 + 0.18 * Math.cos(time * 1.13) + 0.33 * flight
    bird.scale.setScalar(1 - 0.33 * path ** 2 + 0.89 * flight)
    for (let i = 0; i < wing.count; i++) {
      const x = neutral.getX(i),
        y = neutral.getY(i)
      const angle = flap * ramp(1, 10, Math.abs(y)) * ramp(12, 0, x)
      wing.setXYZ(i, x, y * Math.cos(angle), Math.abs(y) * Math.sin(angle))
    }
    wing.needsUpdate = true
  }
  function project(camera) {
    if (isTV) lead.project(1182, 423, camera, reach)
    else {
      lead.project(499, 615, camera, reach)
      hand.project(1603, 371, camera, pin)
    }
  }
  return { bind, pose, project, reach, pin, limbs }
}
