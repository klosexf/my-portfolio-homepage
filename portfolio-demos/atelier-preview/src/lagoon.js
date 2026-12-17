import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { sweep } from './movement.js'

const lerp = T.MathUtils.lerp
// Distances in bay widths. Keep the first arcade still while the hand
// draws, then carry the eye across the water at one bay per beat.
function journey(p, screen) {
  const dive = sweep(p, 0, 0.374, 0.66, 0.41)
  const crane = sweep(p, 0.035, 0.423, 0.46, 0.54)
  const breath = Math.sin(Math.PI * sweep(p, 0.071, 0.58, 0.31, 0.52))
  const roll = -0.069 * breath + 0.044 * Math.sin(Math.PI * sweep(p, 0.312, 0.748))
  const scale = lerp(screen, 1, sweep(p, 0.028, 0.264))
  const speed = sweep(p, 0.024, 0.356, 0.53, 0.43)
  // Ease in projected space at a distance, then in world units when
  // passing the piers. The lens never stops at a doorway.
  const near = 1 / lerp(0.085 * screen, 0.501, speed)
  const track = (p - 0.323) * 12.7
  const z = lerp(near, 1.35 - track, sweep(p, 0.205, 0.392, 0.54, 0.46))
  return {
    scale,
    roll,
    z,
    x: 0.095 * breath * Math.cos(10 * p - 0.93),
    y: 0.548 - 0.355 * crane + 0.14 * sweep(p, 0.36, 0.61),
    lift: 0.524 - 0.079 * breath + 0.053 * sweep(p, 0.326, 0.578),
    centre: sweep(p, 0, 0.336, 0.46, 0.48),
    distance: 1 - 0.67 * dive,
    zoom: ((1 + 0.73 * dive) * scale) / screen,
  }
}

// Move a separate photographic camera, keeping the portrait rig in its
// own space. Use its projected sunset as the principal point for the
// subsequent off-axis camera, including a change of aspect on phones.
export function followSun(lens, portrait, p, screen, aspect) {
  const s = journey(p, screen)
  const { camera, lightSource } = portrait
  const sun = lightSource.clone().unproject(camera)
  lens.copy(camera)
  lens.aspect = aspect / s.scale
  lens.zoom *= s.zoom
  lens.position.z *= s.distance
  const angle = Math.tan((lens.fov * Math.PI) / 360)
  const half = (angle * lens.position.z) / lens.zoom
  const x = lerp(lightSource.x, 0, s.centre)
  const y = lerp(lightSource.y, 2 * s.lift - 1, s.centre)
  lens.rotation.z = s.roll
  const offset = new T.Vector3(x * half * lens.aspect, y * half, 0).applyQuaternion(lens.quaternion)
  lens.position.x = sun.x - offset.x
  lens.position.y = sun.y - offset.y
  lens.updateProjectionMatrix()
  lens.updateMatrixWorld()
  const projected = sun.project(lens)
  s.vanish = new T.Vector2(
    0.5 + 0.5 * projected.x,
    1 - (1 - s.scale) * 0.286 - (0.5 - 0.5 * projected.y) * s.scale,
  )
  return s
}

function arcadeGeometry() {
  const elements = []
  const part = (shape, x, y, z, finish) => {
    shape.translate(x, y, z)
    const data = new Float32Array(shape.attributes.position.count).fill(finish)
    shape.setAttribute('finish', new T.BufferAttribute(data, 1))
    elements.push(shape)
  }
  const block = (x, y, w, h, d, finish) => part(new T.BoxGeometry(w, h, d), x, y, 0, finish)
  const turn = (x, profile, finish) =>
    part(
      new T.LatheGeometry(
        profile.map((a) => new T.Vector2(...a)),
        56,
      ),
      x,
      0,
      0,
      finish,
    )
  for (const x of [-1.5, -0.5, 0.5, 1.5]) {
    // Dark porphyry, turned brass collars, fluted drums, stepped abaci.
    block(x, 0.054, 0.214, 0.108, 0.237, 0)
    block(x, 0.115, 0.211, 0.014, 0.225, 1)
    turn(
      x,
      [
        [0.092, 0.122],
        [0.094, 0.134],
        [0.087, 0.142],
        [0.075, 0.145],
        [0.081, 0.15],
        [0.081, 0.16],
        [0.064, 0.173],
        [0.06, 0.195],
      ],
      1,
    )
    const col = new T.CylinderGeometry(0.054, 0.064, 1.055, 96, 4)
    let pos = col.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const a = Math.atan2(pos.getX(i), pos.getZ(i))
      const w = 0.972 + 0.035 * Math.cos(16 * a)
      pos.setX(i, pos.getX(i) * w)
      pos.setZ(i, pos.getZ(i) * w)
    }
    col.computeVertexNormals()
    part(col, x, 0.706, 0, 0)
    for (const y of [0.199, 0.212, 1.173, 1.189]) {
      const r = y < 0.5 ? 0.065 : 0.056
      turn(
        x,
        [
          [r - 0.004, y - 0.006],
          [r + 0.003, y - 0.003],
          [r + 0.003, y + 0.002],
          [r - 0.002, y + 0.005],
        ],
        1,
      )
    }
    turn(
      x,
      [
        [0.054, 1.192],
        [0.068, 1.224],
        [0.077, 1.239],
        [0.069, 1.248],
        [0.088, 1.263],
        [0.096, 1.275],
      ],
      1,
    )
    block(x, 1.286, 0.207, 0.029, 0.221, 0)
    block(x, 1.307, 0.225, 0.013, 0.235, 1)
    block(x, 1.327, 0.189, 0.033, 0.204, 0)
  }
  for (let x = -1; x <= 1; x++) {
    // Intrados, two concentric gold mouldings and the inset rosette band.
    const arch = new T.Shape()
    arch.absarc(0, 0, 0.511, 0, Math.PI, false)
    arch.absarc(0, 0, 0.437, Math.PI, 0, true)
    arch.closePath()
    part(
      new T.ExtrudeGeometry(arch, {
        depth: 0.157,
        curveSegments: 48,
        bevelSize: 0.003,
        bevelThickness: 0.003,
        bevelSegments: 1,
      }),
      x,
      1.333,
      -0.0785,
      2,
    )
    for (const [radius, thick, z] of [
      [0.435, 0.009, 0.079],
      [0.452, 0.004, 0.087],
      [0.499, 0.007, 0.082],
      [0.441, 0.006, -0.078],
      [0.437, 0.003, 0.046],
      [0.437, 0.003, -0.046],
    ]) {
      part(new T.TorusGeometry(radius, thick, 8, 64, Math.PI), x, 1.333, z, 1)
    }
    for (let j = 0; j < 25; j++) {
      const a = ((j + 0.5) * Math.PI) / 25,
        r = 0.476
      const boss = new T.OctahedronGeometry(0.016).scale(1, 1, 0.51).rotateZ(a)
      part(boss, x + r * Math.cos(a), 1.333 + r * Math.sin(a), 0.083, 1)
    }
    const wall = new T.Shape()
    wall.moveTo(-0.5, 0.004)
    wall.absarc(0, 0, 0.5, Math.PI, 0, true)
    wall.lineTo(0.5, 0.52)
    wall.lineTo(-0.5, 0.52)
    wall.closePath()
    part(
      new T.ExtrudeGeometry(wall, { depth: 0.109, curveSegments: 40, bevelEnabled: false }),
      x,
      1.333,
      -0.055,
      0,
    )
    for (const sign of [-1, 1]) {
      part(new T.TorusGeometry(0.045, 0.005, 6, 24), x + sign * 0.408, 1.743, 0.064, 1)
      part(new T.OctahedronGeometry(0.031), x + sign * 0.408, 1.743, 0.064, 1)
    }
    block(x, 1.85, 1, 0.024, 0.192, 1)
    block(x, 1.904, 1, 0.085, 0.17, 2)
    block(x, 1.954, 1, 0.016, 0.226, 1)
  }
  const geometry = mergeGeometries(elements.map((g) => (g.index ? g.toNonIndexed() : g)))
  elements.forEach((g) => g.dispose())
  return geometry
}

export function makeLagoon(u, renderer) {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(53.13010235, 1, 0.028, 42)
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { grain: u.grain, progress: u.progress },
    vertexShader: `
      attribute float finish;
      varying vec3 N,world,eye;
      varying float metal;
      void main(){
        vec4 pt=modelMatrix*vec4(position,1.);
        world=pt.xyz;
        eye=cameraPosition-world;
        N=mat3(modelMatrix)*normal;
        metal=finish;
        gl_Position=projectionMatrix*viewMatrix*pt;
      }`,
    fragmentShader: `
      uniform sampler2D grain;
      uniform float progress;
      varying vec3 N,world,eye;
      varying float metal;
      void main(){
        vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
        vec3 v=normalize(eye);
        vec3 h=reflect(-v,n);
        float edge=1.-abs(dot(n,v));
        float d=length(eye);
        float reflected=1.-step(0.,world.y);
        float illumination=max(0.,dot(n,normalize(vec3(-world.x,.26-world.y,-1.))));
        vec2 uv=vec2(world.x+.68*world.z,world.y);
        float s=texture2D(grain,uv*2.91).r;
        float vein=texture2D(grain,uv*vec2(.95,.62)+.047*s).r;
        float stripe=pow(.5+.5*cos(vein*20.+1.5*s),8.);
        float brass=1.-step(.4,abs(metal-1.));
        float inset=step(1.5,metal);
        vec3 stone=vec3(.225,.135,.095)*(.34+.69*vein+.48*s+.62*stripe);
        float brassThread=pow(.5+.5*cos(vein*49.+3.*s),18.);
        stone+=vec3(.084,.05,.021)*brassThread;
        stone+=vec3(.015,.029,.053)*(1.+n.y);
        vec3 color=mix(stone,vec3(.561,.292,.119)*(.62+.63*s),brass);
        color*=.51+1.63*illumination+.22*n.y;
        float skim=pow(max(0.,dot(h,normalize(vec3(-sign(world.x),.14,-.59)))),7.);
        color+=vec3(.94,.53,.23)*(.46*skim+.146*illumination)*(.63+.74*vein);
        color+=vec3(.086,.131,.177)*max(0.,dot(n,vec3(.46,.18,.67)));
        vec3 light=vec3(1.,.758,.431);
        float gleam=exp(-abs(h.y+.185)*9.)+.71*exp(-abs(h.y-.43)*26.);
        float line=pow(max(0.,dot(h,normalize(vec3(-world.x,.42,-.46)))),32.);
        color+=light*(.117+.67*brass)*(.48*gleam+1.65*line+.89*pow(edge,3.));
        color+=vec3(.165,.197,.24)*smoothstep(.12,.9,h.y);
        float halo=exp(-abs(world.x)*1.4)*(.7+.3*s);
        color+=light*halo*(.064+.23*pow(edge,2.))*smoothstep(.5,2.8,d);
        if(inset>.5)color*=.80+.17*cos(52.*(world.x+world.y));
        vec3 sky=vec3(1.,.58,.245);
        float fog=1.-exp(-.082*max(0.,d-.46));
        color=mix(color,sky,fog*halo);
        float write=smoothstep(.05,.21,progress);
        color=mix(vec3(1.,.83,.52)*(.53+.44*brass),color,write);
        float opacity=mix(.46,1.,write)*smoothstep(.044-.022*world.z,.164-.021*world.z,progress);
        if(reflected>.5){
          color*=vec3(.87,.69,.62);
          opacity*=.48*smoothstep(.132,.26,progress)*exp(-abs(world.y)*.77);
        }
        gl_FragColor=vec4(color*opacity,opacity);
      }`,
  })
  const geo = arcadeGeometry()
  for (let i = 0; i < 3; i++) {
    const arch = new T.Mesh(geo, material)
    arch.position.z = -i * 1.68
    const reflection = arch.clone()
    reflection.scale.y = -1
    scene.add(arch, reflection)
  }
  // The spring line and coffers continue into depth. The sun is never
  // obscured by a sheet spanning the space between bays.
  for (let i = 0; i < 2; i++) {
    for (const x of [-1.5, -0.5, 0.5, 1.5]) {
      const stone = new T.BoxGeometry(0.158, 0.14, 1.68)
      stone.setAttribute(
        'finish',
        new T.BufferAttribute(new Float32Array(stone.attributes.position.count), 1),
      )
      const lintel = new T.Mesh(stone, material)
      lintel.position.set(x, 1.854, -0.84 - i * 1.68)
      scene.add(lintel)
    }
  }
  // Link the material while the gallery is opening, never on the first
  // frame immediately after the pinch.
  renderer.compile(scene, camera)
  const lens = new T.PerspectiveCamera()
  let lateral = 0
  function photograph(p, panel) {
    const s = followSun(lens, panel, p, u.screen.value, u.aspect.value)
    lateral = s.x
    u.horizon.value.copy(s.vanish)
    u.passage.value.set(s.roll, s.z, s.scale, s.y)
    return lens
  }
  function draw(renderer, target) {
    const s = u.passage.value
    camera.position.set(lateral, s.w, s.y)
    camera.rotation.z = s.x
    camera.aspect = u.aspect.value
    camera.updateProjectionMatrix()
    const e = camera.projectionMatrix.elements
    e[8] = 1 - 2 * u.horizon.value.x
    e[9] = 1 - 2 * u.horizon.value.y
    renderer.setRenderTarget(target)
    renderer.setClearColor(0, 0)
    renderer.render(scene, camera)
    renderer.setClearColor(0, 1)
  }
  return { photograph, draw }
}
