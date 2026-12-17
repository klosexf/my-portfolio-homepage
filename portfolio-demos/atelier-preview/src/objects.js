import * as T from 'three'
import { group, shape, disc, ring, sphere, cable, contact, tau } from './craft.js'
import { sphereArmillary } from './armillary.js'
import { watch } from './watch.js'
import { seal, modelArcade } from './relics.js'
import { sandglass } from './hourglass.js'

// Reflections of the tall windows and dark walls of an imagined Italian studio.
// Output matches the display-encoded painting in the same render target.
function surface(color, gloss = 1, metal = 0.75) {
  return new T.ShaderMaterial({
    uniforms: {
      pigment: { value: new T.Color(color).convertLinearToSRGB() },
      gloss: { value: gloss },
      metal: { value: metal },
    },
    vertexShader: `
      varying vec3 n,v,f;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        n=normalMatrix*normal;v=-p.xyz;f=position;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying vec3 n,v,f;
      uniform vec3 pigment;
      uniform float gloss,metal;
      void main(){
        vec3 N=normalize(n),V=normalize(v);
        vec3 r=reflect(-V,N);
        float fres=pow(clamp(1.-dot(V,N),0.,1.),3.);
        float key=max(0.,dot(N,normalize(vec3(-.53,.88,.63))));
        float strip=pow(max(0.,1.-abs(r.x+.47+r.y*.24)),14.)*smoothstep(-.3,.5,r.y);
        float edge=exp(-20.*abs(r.x-.72+r.y*.21));
        float soft=pow(max(0.,dot(r,normalize(vec3(-.28,.78,.64)))),7.);
        float spot=pow(max(0.,dot(r,normalize(vec3(-.48,.55,.62)))),90.);
        float shade=.24+.56*key+.14*N.y+.14*max(0.,-N.x);
        float env=(.25+.53*smoothstep(-.15,.1,r.y)+.24*sin(r.y*11.)+.12*sin(r.y*24.))*.7;
        vec3 color=pigment*(shade+metal*env);
        color+=gloss*(.81*strip+.28*edge+.38*soft+.71*spot+.35*fres)*mix(vec3(1.),vec3(1.,.92,.68),metal);
        color+=.016*(fract(sin(dot(f,vec3(93.,47.,127.)))*8363.)-.5);
        gl_FragColor=vec4(color,1.);
      }`,
  })
}
function phones(parent, brass, bright, ink) {
  const h = group(parent)
  const red = surface(0xb42118, 0.73, 0.42)
  const leather = surface(0x6b120f, 0.28, 0.09)
  const enamel = surface(0xae1614, 0.36, 0.24)
  contact(parent, 0.21, -0.38, 2.9, 2.5, 0.4)
  const arc = [
    [-0.68, -0.18, 0],
    [-0.78, 0.32, 0],
    [-0.57, 0.77, 0],
    [0, 0.98, 0],
    [0.57, 0.77, 0],
    [0.78, 0.32, 0],
    [0.68, -0.18, 0],
  ]
  for (const z of [-0.075, 0.075])
    cable(
      h,
      arc.map(([x, y]) => [x, y, z]),
      0.07,
      leather,
    )
  cable(h, arc, 0.116, red)
  cable(
    h,
    arc.map(([x, y]) => [x, y, 0.126]),
    0.013,
    bright,
  )
  const cups = []
  for (const dir of [-1, 1]) {
    const side = group(h)
    side.position.set(dir * 0.635, -0.32, 0)
    cups.push(side)
    contact(parent, dir * 0.53 + 0.14, -0.44, 1.34, 1.08, 0.87)
    const yoke = new T.CylinderGeometry(0.052, 0.052, 0.44, 20)
    shape(side, yoke, brass, 0, 0.49, 0)
    sphere(side, 0.118, red, 0, 0.44, 0)
    ring(side, 0.344, 0.137, leather, 0, 0, -0.17)
    disc(side, 0.38, 0.123, red)
    ring(side, 0.367, 0.024, bright, 0, 0, 0.069)
    disc(side, 0.346, 0.139, enamel, 0, 0, 0.127)
    ring(side, 0.32, 0.031, red, 0, 0, 0.186)
    ring(side, 0.246, 0.008, brass, 0, 0, 0.198)
    const petals = new T.Shape()
    for (let i = 0; i < 32; i++) {
      const radius = i % 2 ? 0.068 : i % 4 ? 0.128 : 0.18,
        a = (tau * i) / 32
      petals[i === 0 ? 'moveTo' : 'lineTo'](Math.sin(a) * radius, Math.cos(a) * radius)
    }
    shape(side, new T.ShapeGeometry(petals), bright, 0, 0, 0.202)
    const boss = sphere(side, 0.044, brass, 0, 0, 0.21)
    if (dir === -1) boss.name = 'dissolveOrigin'
  }
  return (t, turn, mouse) => {
    h.rotation.set(0.28 + mouse.y * 0.17, mouse.x * 0.21 + 0.1, -0.56 + turn * 1.33)
    cups.forEach((cup, i) =>
      cup.rotation.set(0.03, (i ? 1 : -1) * (0.49 + 0.085 * Math.sin(t * 1.22)), i ? -0.24 : 0.24),
    )
  }
}
export function makeProp(n) {
  const root = new T.Group()
  const update =
    n === 0
      ? phones(root, surface(0xb77630, 0.9), surface(0xe8b765), surface(0x151221, 0.49, 0.36))
      : [null, sphereArmillary, watch, sandglass, seal, modelArcade][n](root)
  // The cast shadow stays on the paper. Its projected width and the spacing
  // of the two ear cushions vary as their supporting frame turns edge on.
  const [model, ...shadows] = root.children
  const offsets = shadows.map((plane) => plane.position.x)
  root.userData.update = (t, turn, mouse, angle, sweepTurn = 0, passage = 0) => {
    update(t, turn, mouse, sweepTurn, passage)
    model.rotateY(angle)
    const projected = Math.cos(angle)
    const slim = [0.54, 0.87, 0.34, 0.93,.82,.56][n]
    const width = slim + (1 - slim) * Math.abs(projected)
    shadows.forEach((shadow, i) => {
      shadow.scale.x = width
      shadow.rotation.z = model.rotation.z * (1 - width)
      if (n === 0 && i > 0) shadow.position.x = 0.14 + (offsets[i] - 0.14) * projected
    })
  }
  return root
}
