import * as T from 'three'
import { ramp } from './pose.js'

// Plate-space measurements. Work in the camera's tilted axes so the glass,
// flash shoe and lugs shrink by the same amount. Ease out only in the folds.
const ratio = 0.715
export function mountCamera(world, x, y, z) {
  const dx = x - 248,
    dy = y - 546
  const u = dx * 0.966 + dy * 0.259,
    v = dy * 0.966 - dx * 0.259
  const box = Math.pow(Math.pow(u / 70, 6) + Math.pow(v / 78, 6), 1 / 6)
  const body = ramp(2.17, 1.06, box)
  const strap = ramp(292, 462, y) * ramp(552, 448, y) * ramp(165, 78, Math.abs(u))
  const fit = 1 - (1 - ratio) * body
  const width = 1 - (1 - ratio) * Math.max(body, strap)
  const px = 248 + u * width * 0.966 - v * fit * 0.259
  const py = 546 + u * width * 0.259 + v * fit * 0.966 + 6 * body
  const elevation = ramp(1.26, 0.89, box)
  return world(px, py, T.MathUtils.lerp(z, 166 + u * 0.059 - v * 0.042, elevation))
}

// A lathed black-anodised barrel, a brushed retaining ring and a convex
// coated front element. Their highlights follow the view, not the canvas.
export function mountLens(strap, origin, bind) {
  const rim = bind(266, 566, 100).sub(origin)
  const group = new T.Group()
  group.position.copy(rim)
  group.rotation.set(0.112, -0.232, -0.247)
  group.scale.setScalar(ratio * (1 - 166 / 2700))
  const shape = [
    [0, 0],
    [43.2, 0],
    [43.5, 1],
    [42.1, 2],
    [40, 2.4],
    [39, 4],
    [36, 4],
    [35, 6],
    [35, 10],
    [33, 11.5],
    [29.5, 11.5],
    [28, 10.6],
    [25, 10],
    [23, 8.2],
    [21, 8],
    [20, 7],
    [18, 6],
    [15, 6.7],
    [11, 7.3],
    [7, 7.8],
    [0, 8],
  ]
  const geo = new T.LatheGeometry(
    shape.map(([r, z]) => new T.Vector2(r, z)),
    80,
  )
  geo.rotateX(Math.PI / 2)
  const mat = new T.ShaderMaterial({
    side: T.FrontSide,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
      varying vec3 P, N, V;
      void main(){P=position;N=normalMatrix*normal;
        vec4 pos=modelViewMatrix*vec4(position,1.);V=-pos.xyz;gl_Position=projectionMatrix*pos;}
    `,
    fragmentShader: `
      varying vec3 P,N,V;
      void main(){
        vec3 v=normalize(V), n=normalize(N);
        vec2 q=P.xy/43.5;
        float r=length(P.xy),a=atan(q.y,q.x);
        float e=pow(max(0.,cos(a-1.96)),5.);
        float spec=pow(max(dot(normalize(vec3(-.45,.64,1.)+v),n),0.),15.);
        float grooves=.923+.077*sin(r*3.35);
        vec3 gold=vec3(1.,.811,.52);
        vec3 col=vec3(.094,.079,.071)+gold*(.085*e+.27*spec+.045*max(0.,sin(a*2.+.4)));
        col*=grooves;
        col+=gold*(.09+.28*e)*(exp(-abs(r-41.)*2.)+exp(-abs(r-29.)*2.)+.47*exp(-abs(r-23.)));
        vec2 p=P.xy/20.-v.xy*.3;
        vec3 glass=mix(vec3(.028,.052,.087),vec3(.081,.23,.35),.85*clamp(dot(p,vec2(-.4,.91))+.05,0.,1.));
        glass+=vec3(.34,.63,.86)*exp(-44.*dot(p-vec2(-.34,.44),p-vec2(-.34,.44)));
        glass+=vec3(.15,.26,.35)*exp(-11.*abs(length(p)-.78))*(1.-e);
        glass+=vec3(.6,.64,.6)*exp(-152.*dot(p-vec2(-.52,.32),p-vec2(-.52,.32)));
        col=mix(glass,col,smoothstep(18.1,20.6,r));
        gl_FragColor=vec4(col,.92);
      }
    `,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.renderOrder = 5
  mesh.frustumCulled = false
  group.add(mesh)
  strap.add(group)
}
