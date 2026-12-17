import * as T from 'three'
import { handoff, magnification } from './handoff.js'
import { depthSampler } from './portrait.js'
import relief from './geometry/overture.bin'
import velvet from './geometry/velvet.bin'
import { ramp } from './pose.js'
import { handBind, fitFingers, jointGrid } from './hands.js'
import { mountLens } from './instant.js'
import { mountRule } from './rule.js'
import { valley } from './valley.js'
import { sweep } from './movement.js'

// Bind coordinates on the chosen 1672 × 941 plate. The two outlines
// return along the thumbs, leaving the old print out of both grips.
const outlines = [
  'M0 140 C60 123 62 73 118 95 Q159 93 174 132 Q193 141 216 133 Q248 110 275 142 Q302 127 321 152 Q347 128 385 151 Q434 146 455 195 L445 227 Q453 244 449 252 L437 256 Q442 265 432 267 L426 289 Q419 300 379 293 L355 318 Q367 304 392 316 Q431 299 462 305 Q504 299 526 336 C578 316 586 338 660 329 C676 324 693 315 705 310 Q711 307 714 310 C711 318 710 325 711 330 Q714 335 720 335 C729 336 740 338.5 746.8 343.3 C753 349 747 355.3 740 354.6 L735 354 C733 359 732 366 728 369 Q724 374 721 368 Q711 375 711 368 Q711 365 714 361 C700 357 681 373 658 367 C621 366 549 400 501 389 Q486 418 448 432 L411 454 Q386 450 371 424 L335 466 L330 487 C372 467 384 454 413 469 Q460 469 476 511 Q523 530 464 595 L425 628 Q424 700 327 790 Q297 850 214 878 Q158 937 86 913 L51 941 H0 V398 L79 383 L119 394 L131 374 Q73 405 0 367 L0 200 Q24 188 80 227 L110 235 Q106 210 97 181 Q65 191 0 174 L0 163 Q70 174 93 149 L95 129 Q33 164 0 145 Z',
  'M1672 319 Q1652 296 1620 289 L1547 248 Q1535 237 1512 251 Q1439 277 1414 312 L1396 308 L1374 307 Q1397 294 1389 283 Q1401 271 1386 253 Q1398 238 1384 227 Q1390 210 1370 205 Q1368 185 1334 187 Q1319 163 1295 171 Q1280 152 1263 171 Q1240 162 1227 186 Q1197 166 1190 199 Q1161 202 1176 224 Q1161 237 1177 249 Q1172 261 1187 256 L1190 265 Q1188 272 1179 284 Q1177 290 1192 292 L1197 299 L1195 302 L1203 312 Q1194 330 1209 335 L1241 332 Q1254 331 1278 362 L1260 368 Q1249 364 1247 368 Q1228 357 1209 368 Q1193 369 1188 384 L1171 384 Q1160 376 1145 386 L1132 387 Q1121 379 1097 384 Q1063 366 1032 370 Q1000 369 954 349 L929 341 Q918 337 897 317 Q889 309 885 310 C888 327 887 340 873 343 L868 344 Q847 348 843 355 C839 362 848 365 857 364 L859 373 Q864 379 870 377 Q880 381 881 374 C894 381 910 387 926 383 C971 406 1025 442 1086 444 Q1090 461 1106 460 Q1114 468 1130 466 C1182 476 1253 470 1289 498 Q1321 542 1358 591 Q1346 625 1339 673 Q1309 695 1327 726 Q1328 768 1386 814 Q1409 895 1538 894 L1611 941 H1672 Z',
]
const D = 2700,
  Z = 100,
  k = 1 - Z / D
const world = (x, y, z = Z) => new T.Vector3((x - 795) * (1 - z / D), (351 - y) * (1 - z / D), z)
const mix = T.MathUtils.lerp
const { sin, cos, PI } = Math
function actor(i, tex, depth) {
  const left = !i,
    sign = left ? 1 : -1
  const bind = handBind(left, world, Z)
  const c = document.createElement('canvas')
  c.width = 1672
  c.height = 941
  const g = c.getContext('2d')
  // Three reads the green channel of alphaMap. An opaque black base
  // preserves subpixel coverage at the nails even after unpremultiplication.
  g.fillStyle = 'black'
  g.fillRect(0, 0, c.width, c.height)
  g.fillStyle = 'white'
  g.shadowColor = 'rgba(255,255,255,.32)'
  g.shadowBlur = 0.74
  g.fill(new Path2D(outlines[i]))
  const matte = new T.CanvasTexture(c)
  const mat = new T.MeshBasicMaterial({
    map: tex,
    alphaMap: matte,
    transparent: true,
    depthWrite: false,
    depthTest: false,
  })
  const cols = left ? jointGrid(0, 844, 636, 759) : jointGrid(828, 1672, 830, 955)
  const rows = jointGrid(0, 941, 300, 391)
  const geometry = new T.PlaneGeometry(1, 1, cols.length - 1, rows.length - 1)
  const { position, uv } = geometry.attributes
  const root = new T.Bone(),
    bones = [root]
  const points = left
    ? [
        [360, 391, 0],
        [523, 362, 1],
        [655, 349, 2],
        [695, 342, 3],
        [314, 265, 0],
        [205, 221, 5],
        [266, 310, 0],
        [340, 527, 0],
      ]
    : [
        [1293, 408, 0],
        [1120, 424, 1],
        [937, 362, 2],
        [895, 353, 3],
        [1311, 301, 0],
        [1317, 253, 5],
        [1116, 421, 2],
        [1410, 329, 0],
      ]
  points.push(left ? [157, 560, 0] : [1460, 598, 0])
  const origins = [new T.Vector3()]
  for (const [x, y, parent] of points) {
    const b = new T.Bone(),
      v = bind(x, y)
    b.position.copy(v).sub(origins[parent])
    origins.push(v)
    bones[parent].add(b)
    bones.push(b)
  }
  for (const index of left ? [1, 5, 7, 8] : [1, 5, 8]) bones[9].attach(bones[index])
  const ids = new T.Uint16BufferAttribute(new Uint16Array(uv.count * 4), 4)
  const weights = new T.Float32BufferAttribute(new Float32Array(uv.count * 4), 4)
  for (let j = 0; j < uv.count; j++) {
    const x = cols[j % cols.length],
      y = rows[Math.floor(j / cols.length)]
    uv.setXY(j, x / 1672, 1 - y / 941)
    const reach = left ? x : 1590 - x
    // Both profiles overlap their outstretched arms in X. The
    // jaw must stay with the skull when the shoulder reaches forward.
    // Pass between chin and sleeve, in the sky. Keep the shoulder
    // cap on one side of the blend instead of pinching its top fold.
    const armEdge = left ? mix(295, 269, ramp(430, 550, reach)) : mix(337, 270, ramp(408, 589, reach))
    const upper =
      ramp(left ? 352 : 272, left ? 464 : 425, reach) *
      ramp(armEdge, armEdge + (left ? 10 : 20), y) *
      ramp(left ? 499 : 572, left ? 419 : 461, y)
    const elbow = upper * (left ? ramp(473, 584, reach) : ramp(428, 509, reach))
    const cuff = left ? 0 : 0.58 * ramp(432, 460, reach) * ramp(514, 485, reach) * ramp(407, 459, y)
    const wrist = elbow * ramp(605, 671, reach)
    const support = ramp(686, 713, reach) * ramp(left ? 351 : 361, left ? 363 : 373, y)
    const pinch = wrist * ramp(691, 729, reach) * ramp(left ? 365 : 374, left ? 354 : 364, y)
    const head = (left ? ramp(331, 293, y) : ramp(378, 333, y)) * ramp(132, 290, reach)
    const hair = left
      ? ramp(214, 115, reach) * ramp(291, 212, y)
      : ramp(227, 152, y) * ramp(113, 231, reach) * ramp(426, 310, reach)
    const strap = left ? ramp(312, 462, y) * ramp(702, 622, y) * ramp(80, 159, x) * ramp(408, 326, x) : 0
    const cloth = left
      ? ramp(339, 471, x) * ramp(415, 505, y)
      : ramp(1340, 1630, x) * ramp(501, 239, y) + ramp(1323, 1142, x) * ramp(460, 608, y)
    // Continuous ribcage and brow volumes below the painted surface.
    const chestD = ((reach - 225) / 194) ** 2 + ((y - 411) / 190) ** 2
    const browD = ((reach - 329) / 103) ** 2 + ((y - (left ? 215 : 242)) / 114) ** 2
    const z = mix(25 + depth(x, y) * 102 + 58 * Math.exp(-chestD) + 45 * Math.exp(-browD), Z, upper)
    const v = bind(x, y, z)
    // Relax the two folded fingertips, staggering their silhouettes.
    const ring = support * ramp(696, 719, reach) * ramp(740, 729, reach)
    position.setXYZ(j, v.x - sign * ring * (left ? 1 : 0), v.y - ring * (left ? 3.5 : 3), v.z - 6 * ring)
    // Always blend the non-arm share. Discarding it as soon as the arm
    // contributed a single vertex made a visible seam across the bodice.
    const rest = 1 - upper,
      neck = rest * (1 - strap) * (1 - hair)
    const torso = neck * (1 - head),
      fabric = Math.min(cloth, 1)
    const ribs = ramp(708, 437, y)
    const influences = [
      [4, pinch],
      [3, wrist - pinch],
      [2, (elbow - wrist) * (1 - cuff)],
      [1, (upper - elbow) * (1 - cuff)],
      [7, rest * strap + upper * cuff],
      [6, rest * (1 - strap) * hair],
      [5, neck * head],
      [8, torso * fabric],
      [9, torso * (1 - fabric) * ribs],
      [0, torso * (1 - fabric) * (1 - ribs)],
    ]
      .filter((pair) => pair[1] > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
    const sum = influences.reduce((total, pair) => total + pair[1], 0)
    for (let n = 0; n < influences.length; n++) {
      ids.array[j * 4 + n] = influences[n][0]
      weights.array[j * 4 + n] = influences[n][1] / sum
    }
  }
  geometry.setAttribute('skinIndex', ids)
  geometry.setAttribute('skinWeight', weights)
  const mesh = new T.SkinnedMesh(geometry, mat)
  mesh.add(root)
  mesh.bind(new T.Skeleton(bones))
  mesh.frustumCulled = false
  mesh.renderOrder = 4
  if (left) mountLens(bones[7], origins[7], bind)
  const curl = fitFingers(left, tex, bind, bones[3], origins[3], Z)
  const thumbPad = bind(left ? 742 : 849, left ? 348 : 357).sub(origins[4])
  const tip = new T.Vector3()
  const restArm = bones[1].position.clone()
  const travel = new T.Vector3()
  function pose(beat, t, target) {
    const { p, offer, release, regrip } = beat
    const breathe = sin(1.47 * t + i * 2.1)
    const drift = sin(t - 0.8 * i)
    const off = left ? release : 0
    const open = left ? off : 1 - regrip
    const reach = left ? offer : sweep(p, 0.068, 0.36)
    const swing = sin(PI * reach)
    const carry = reach - off
    const [base, arm, fore, wrist, digit, head, hair, strap, silk, chest] = bones
    base.position.set(0, 0, 0)
    base.rotation.z = -sign * 0.019 * carry
    chest.rotation.set(
      0.009 * breathe,
      -sign * (0.027 * carry),
      sign * (0.003 * breathe - 0.034 * carry + 0.014 * off),
    )
    // The shoulder stays articulated at its bind position. A small
    // clavicle glide follows the reach but never stretches the chest.
    arm.position.copy(restArm)
    arm.position.x += sign * (3.6 * carry)
    arm.position.y += 3.5 * swing
    arm.rotation.set(
      0.011 * drift,
      sign * (0.052 * open - 0.025 * carry),
      sign * (-0.055 * open + 0.039 * swing + 0.041 * carry + 0.005 * breathe),
    )
    fore.rotation.z = sign * (-0.073 * open + 0.067 * swing - 0.035 * off)
    wrist.rotation.z = sign * ((left ? 0.082 : 0.15) * open - 0.061 * swing + 0.041 * off)
    curl(p, t)
    digit.rotation.z =
      -sign * (left ? 0.056 * sweep(p, 0.411, 0.504) : 0.067 * (1 - sweep(p, 0.216, 0.355)))
    // Small counter-rotation keeps the eye line calm during the dolly.
    head.rotation.z = sign * (-0.022 * carry + 0.021 * off + 0.004 * breathe)
    const lag = sin(2 * PI * sweep(p, 0.078, 0.566, 0.33, 0.39))
    const settleWave = sin(2 * PI * sweep(p, 0.421, 0.694, 0.32, 0.48))
    hair.rotation.z = 0.012 * drift - sign * (0.047 * lag + 0.024 * settleWave)
    strap.rotation.z = left
      ? 0.006 * sin(t * 1.8) + 0.018 * lag - 0.013 * settleWave
      : 0.06 * sin(2 * PI * sweep(p, 0.239, 0.588))
    silk.rotation.z = sign * (0.009 * breathe + (left ? 0.036 : 0.023) * (lag + 0.5 * settleWave))
    // Inverse contact: translate the WHOLE skeleton to the solved
    // thumb, never feed the paper's travel into shoulder skin weights.
    digit.localToWorld(tip.copy(thumbPad))
    travel.copy(target).sub(tip)
    if (left) travel.lerp(aFree.set(-71, -18, -17), off)
    else travel.lerp(aFree.set(31, -13 + 10 * swing, -9), open)
    base.position.copy(travel)
  }
  const aFree = new T.Vector3()
  return { mesh, pose }
}

export function makeOverture(images, live, pixel) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(30, 1, 5, 8000)
  const texture = (img) => {
    const tex = new T.Texture(img)
    tex.needsUpdate = true
    tex.anisotropy = 4
    return tex
  }
  const depth = depthSampler(relief),
    tex = texture(images[1])
  const players = [actor(0, tex, depth), actor(1, texture(images[2]), depthSampler(velvet))]
  const landscape = valley(texture(images[0]))
  const u = {
    live: { value: live },
    pixel,
    grip: { value: new T.Vector2() },
    bend: { value: 0 },
    drop: { value: new T.Vector2() },
    paperScale: { value: k },
    release: { value: 0 },
    glint: { value: 0 },
    shutter: { value: 0 },
    projection: { value: 1 },
    imageOrigin: { value: new T.Vector2() },
    crop: { value: 1 },
    face: { value: new T.Vector2() },
    span: { value: new T.Vector2() },
  }
  const card = new T.Mesh(
    new T.PlaneGeometry(120 * k, 149 * k, 24, 22),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      // The alpha channel of the outgoing target doubles as an
      // exact print matte. Hands rendered later put the opacity back.
      blending: T.CustomBlending,
      blendSrc: T.SrcAlphaFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
      blendSrcAlpha: T.ZeroFactor,
      blendDstAlpha: T.OneMinusSrcAlphaFactor,
      uniforms: u,
      vertexShader: `
     varying vec2 v;uniform float bend, paperScale;uniform vec2 drop;
     void main(){v=(uv-.5)*1.036+.5;vec3 pt=position;pt.xy*=1.036;
       float s=clamp((v.x*120.-7.)/107.,0.,1.);
       float r=clamp((.95-v.y)/.95,0.,1.);
       float bow=4.*s*(1.-s);
       pt.y-=paperScale*(mix(drop.x,drop.y,s)*(1.-.57*r)+bend*.32*bow);
       pt.z+=paperScale*(bend*bow*(.3+.7*r)+r*(drop.x-drop.y)*(1.-2.*s)*.7);
       gl_Position=projectionMatrix*modelViewMatrix*vec4(pt,1.);}
   `,
      fragmentShader: `
    varying vec2 v;uniform sampler2D live;
    uniform vec2 pixel,span,face,grip;uniform float release,glint,shutter,crop,bend,projection;uniform vec2 imageOrigin;
    void main(){
     vec2 q=(v-vec2(.056,.207))/vec2(.888,.743);
     vec2 dest=gl_FragCoord.xy*pixel;dest.y=1.-(1.-dest.y)/crop;
     vec2 uv=mix(face+(q-.5)*span,dest/projection+imageOrigin,release);
     vec3 image=texture2D(live,uv).rgb;
     if(crop<.999)image=mix(vec3(.039,.094,.114),image,smoothstep(.0,.164,uv.y));
     float area=min(min(q.x,q.y),min(1.-q.x,1.-q.y));
     float edge=max(.0001,fwidth(area)*.55);
     float noise=fract(sin(dot(floor(v*450.),vec2(49.7,31.56)))*6712.48);
     vec3 stock=vec3(.968,.923,.826)+.044*(noise-.5)-.04*v.x+.024*sin(v.x*5.)*bend;
     vec3 color=mix(stock,image,smoothstep(-edge,edge,area));
     // A tapped print briefly develops from a blue contact proof into
     // its warm colours. Only the small print changes exposure.
     if (shutter > 0. && area > 0.) {
       float density = dot(image,vec3(.24,.67,.09));
       float pass = q.y + .16*q.x - 1.64*shutter + .26 + (noise-.5)*.044;
       float weight=smoothstep(.0,.135,shutter)*smoothstep(-.14,.17,pass);
       vec3 proof=vec3(.026,.098,.157)+density*vec3(1.,1.,.89);
       color=mix(color,proof,weight);
       color+=vec3(.35,.3,.18)*exp(-abs(pass)*19.)*smoothstep(.0,.16,shutter);
     }
     // Very short contact shadows under the thumbs on the two paper corners.
     vec2 offset=(v-vec2(.062-.046*(1.-grip.x),.935))*vec2(12.,26.);
     vec2 other=(v-vec2(.948+.038*(1.-grip.y),.934))*vec2(12.,25.);
     vec2 dist=vec2(dot(offset,offset),dot(other,other));
     color*=1.-dot(grip,.33*exp(-dist)+.085*exp(-.24*dist));
     // Grazing reflection across the top lip. Keep the emulsion below
     // the lip clear, especially over the portrait's eyes.
     float shine=sin(3.14159*glint);
     vec2 lip=(v-vec2(.977-.945*glint,.978))*vec2(1.,1.24);
     float light=exp(-abs(lip.y)*29.-abs(lip.x)*4.3);
     color+=shine*vec3(1.,.927,.77)*(.51*light+.76*exp(-length(lip)*22.));
     vec2 rim=min(v,1.-v)/max(fwidth(v),vec2(.000001));
     gl_FragColor=vec4(color,smoothstep(-.68,.68,min(rim.x,rim.y)));
    }`,
    }),
  )
  card.renderOrder = 3
  scene.add(landscape, card, ...players.map((x) => x.mesh))
  const frame = document.querySelector('.front-frame')
  const corners = [
    [-60, 74.5],
    [60, 74.5],
    [60, -74.5],
    [-60, -74.5],
  ]
  // Evaluate the same curved surface for the grip, the print's
  // projected limits and the rule. No independent screen-space anchors.
  function onPrint(out, x, y) {
    const s = T.MathUtils.clamp((x + 53) / 107, 0, 1)
    const r = T.MathUtils.clamp((0.95 - (y / 149 + 0.5)) / 0.95, 0, 1)
    const { x: l, y: h } = u.drop.value
    const bow = 4 * s * (1 - s) * u.bend.value
    const down = mix(l, h, s) * (1 - 0.57 * r) + bow * 0.32
    const z = bow * (0.3 + 0.7 * r) + r * (l - h) * (1 - 2 * s) * 0.7
    return card.localToWorld(out.set(x * k, (y - down) * k, z * k))
  }
  const updateRule = mountRule(scene, camera, corners, onPrint)
  const a = new T.Vector3(),
    b = new T.Vector3()
  const axis = new T.Vector4(),
    corner = new T.Vector2()
  let width, height, vh, vw, rect
  function fit(w, h, crop) {
    width = w
    height = h
    const ratio = w / h
    vh = Math.max(1328 / ratio, Math.min(973, 1562 / ratio))
    vw = vh * ratio
    camera.fov = (360 / PI) * Math.atan((0.5 * vh) / D)
    landscape.fit(vw, vh)
    rect = frame.getBoundingClientRect()
    u.crop.value = crop
    const renderAspect = ratio / crop
    const portrait = ratio <= 1
    const span = Math.min(1, renderAspect / (1672 / 941)) / (portrait ? 1.037 : 1.047)
    u.face.value.set(portrait ? 0.5 + 0.1 / span : 0.51 + 0.168 / span, 0.706)
    u.span.value.set((0.46 * (106.56 / 110.707)) / renderAspect, 0.46)
  }
  function draw(p, t, mouse) {
    const beat = handoff(p)
    const { offer, take } = beat
    const narrow = 1 - sweep(width / height, 0.78, 1.31)
    const wide = sweep(width / height, 2.04, 2.5)
    const zoom = magnification(beat, narrow, 1.09 * Math.max(vw / 106.56, vh / 110.7))
    const aim = sweep(p, 0.29, 0.743)
    const m = 1 - aim
    const breath = sin(t * 1.55)
    const hinge = 1 - sweep(p, 0.51, 0.718)
    const catchArc = sin(PI * take)
    const tipTurn = sin(PI * offer)
    card.position.set(beat.x * k, (beat.y + 1.9 * breath) * k, Z)
    card.rotation.set(
      (0.04 - 0.173 * catchArc) * hinge,
      (0.045 * cos(t * 0.92) + 0.21 * tipTurn - 0.241 * catchArc) * hinge,
      (-0.093 + 0.057 * tipTurn - 0.091 * catchArc + 0.019 * breath) * hinge,
    )
    card.updateMatrixWorld()
    u.grip.value.set(1 - sweep(p, 0.402, 0.477), beat.regrip)
    const slack = sweep(p, 0.41, 0.495)
    const rebound = sin(PI * sweep(p, 0.496, 0.587))
    u.drop.value.set(
      (5.2 * slack - 1.5 * rebound) * (1 - sweep(p, 0.5, 0.683)),
      2.35 * (1 - beat.regrip) + 0.36 * sin(PI * sweep(p, 0.32, 0.415)),
    )
    u.bend.value = 3.6 * sin(PI * sweep(p, 0.238, 0.525)) + 1.3 * sin(PI * sweep(p, 0.452, 0.636))
    players[0].pose(beat, t, onPrint(a, -53, 67))
    players[1].pose(beat, t, onPrint(b, 54, 67))
    // The paper scales past the viewport. Limit the photograph's scale
    // independently so the portrait settles without shrinking back.
    const ratio = (110.707 * zoom) / (vh * 0.46 * u.crop.value)
    const beyond = Math.max(ratio - 0.66, 0)
    const projected = ratio - beyond + 0.34 * (1 - Math.exp(-beyond / 0.34))
    u.shutter.value = (mouse.shutter || 0) * (1 - sweep(p, 0.068, 0.17))
    u.glint.value = sweep(p, 0.394, 0.528, 0.31, 0.47)
    u.release.value = sweep(p, 0.506, 0.572, 0.45, 0.46)
    camera.setViewOffset(vw, vh, 0, (width / height < 0.95 ? 0.07 : 0.1 + wide * 0.026) * vh * m, vw, vh)
    camera.position.set(
      card.position.x * aim + (mouse.x * 16 + 30 + 8 * narrow + 5 * tipTurn - 10 * take) * m,
      (card.position.y + 11.5 * k) * aim + (mouse.y * 13 + 8 * tipTurn) * m,
      card.position.z + (D - Z) / zoom,
    )
    camera.updateMatrixWorld()
    if (p < 0.85) {
      onPrint(a, 0, 11.7).project(camera)
      onPrint(b, 53, 11.7).project(camera)
      const du = ((b.x - a.x) * width) / height,
        dv = b.y - a.y
      axis.set(0.5 + 0.5 * a.x, 0.5 + 0.5 * a.y, 0.5 * Math.hypot(du, dv), Math.atan2(dv, du))
      onPrint(b, 54, 67).project(camera)
      corner.set(0.5 + 0.5 * b.x, 0.5 + 0.5 * b.y)
    }
    if (p > 0.505) {
      let x0 = 1,
        x1 = 0,
        y0 = 1,
        y1 = 0
      const crop = u.crop.value
      for (const x of [-53.28, 53.28])
        for (const y of [-43.657, 67.05]) {
          const corner = onPrint(a, x, y).project(camera)
          const px = corner.x * 0.5 + 0.5,
            py = 1 - (0.5 - 0.5 * corner.y) / crop
          x0 = Math.min(px, x0)
          x1 = Math.max(px, x1)
          y0 = Math.min(py, y0)
          y1 = Math.max(py, y1)
        }
      x0 = Math.max(0, x0)
      x1 = Math.min(1, x1)
      y0 = Math.max(0, y0)
      y1 = Math.min(1, y1)
      const center = onPrint(a, 0, 11.6965).project(camera)
      const settle = sweep(p, 0.606, 0.766, 0.53, 0.45)
      const eye = u.face.value
      const scale = Math.max(projected, x1 - x0, y1 - y0, sweep(p, 0.49, 0.762, 0.53, 0.5))
      u.projection.value = scale
      // Once the emulsion extends beyond the print, release the corner
      // constraints. A portrait crop would otherwise drag the last row of
      // sky into the top of the screen as the paper passes the lens.
      const sx = eye.x - (center.x * 0.5 + 0.5) / scale
      const sy = eye.y - (1 - (0.5 - 0.5 * center.y) / crop) / scale
      u.imageOrigin.value
        .set(
          T.MathUtils.clamp(sx, -x0 / scale, 1 - x1 / scale),
          T.MathUtils.clamp(sy, -y0 / scale, 1 - y1 / scale),
        )
        .multiplyScalar(1 - settle)
    }
    landscape.update(t)
    updateRule(p, rect, width, height)
  }
  return {
    scene,
    camera,
    fit,
    draw,
    axis,
    corner,
    developmentOrigin: u.imageOrigin,
    developmentScale: u.projection,
  }
}
