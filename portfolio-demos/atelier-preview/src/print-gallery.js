import { hang, subjects } from './print-order.js'
import * as T from 'three'
import { sweep } from './movement.js'

// The press opens into two banks of bent prints. Units are relative to
// frame height at z=0. The selected print lives above this pass in the DOM.
export function printGallery(scene, images, u) {
  const sheets = []
  const stock = new T.PlaneGeometry(1, 1, 22, 1)
  const points = stock.attributes.position
  for (let k = 0; k < points.count; k++) points.setZ(k, 0.31 * points.getX(k) ** 2)
  const atlases = images.map((img) => {
    const texture = new T.Texture(img)
    texture.anisotropy = 4
    texture.needsUpdate = true
    return texture
  })
  const materials = hang.map((id) => {
    const cell = id % 6
    return new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: {
        photo: { value: atlases[Math.floor(id / 6)] },
        centre: { value: new T.Vector2(((cell % 3) + 0.5) / 3, cell < 3 ? 0.75 : 0.25) },
        run: u.progress,
        noiseMap: u.grain,
      },
      vertexShader: `
      varying vec2 v; varying vec3 eye;
      void main(){v=uv;vec4 mv=modelViewMatrix*vec4(position,1.);eye=mv.xyz;gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `
      varying vec2 v;varying vec3 eye; uniform sampler2D photo,noiseMap; uniform vec2 centre; uniform float run;
      void main(){
        vec2 uv=(v-vec2(.5,.546))*vec2(1.12,1.27);
        // Reserve the painted edges for the paper rabbet. Clamp first so
        // even the distant, minified prints never sample a neighbouring work.
        vec2 sampleAt=centre+clamp(uv,-.5,.5)*vec2(.315,.4725);
        vec3 pigment=texture2D(photo,sampleAt,-.28 + max(0.,.61+eye.z)*1.9).rgb;
        float dist=max(abs(uv.x),abs(uv.y));
        float aa=max(.0005,fwidth(dist)*.55);
        float rim=1.-smoothstep(.001,.001+aa,abs(dist-.519));
        float flourish=1.-smoothstep(.006,.007+aa,abs(v.x-.5)+abs(v.y-.076));
        flourish+=1.-smoothstep(.001,.002+aa,abs(v.y-.076)+max(0.,abs(v.x-.5)-.12));
        vec3 paper=mix(vec3(.97,.86,.69),vec3(.54,.305,.092),max(rim,flourish));
        vec3 col=mix(pigment,paper,smoothstep(.5-aa,.5+aa,dist));
        float edge=abs(v.x-.5);
        float lamp=abs(eye.x*.59+v.x*.51+.24*eye.y+eye.z*.53+run*.24);
        float speckle=texture2D(noiseMap,v*3.3).r;
        col*=.77+.13*v.y+.114*speckle+.085*cos(4.*v.x);
        col+=vec3(1.,.74,.37)*(.48*exp(-lamp*22.)+.65*exp(-(.5-edge)*141.)+.43*rim);
        col=mix(col,vec3(.12,.195,.223),smoothstep(1.15,4.3,-eye.z)*.92);
        gl_FragColor=vec4(col,1.);
      }`,
    })
  })
  for (const [i, material] of materials.entries()) {
    const sheet = new T.Mesh(stock, material)
    sheet.name = subjects[hang[i]]
    scene.add(sheet)
    sheets.push(sheet)
  }
  return (p) => {
    const aspect = u.aspect.value
    const room = Math.min(1, aspect / 1.2)
    const open = sweep(p, 0.009, 0.285, 0.34, 0.52)
    const turn = sweep(p, 0.054, 0.838, 0.4, 0.51)
    const release = sweep(p, 0.435, 0.798)
    sheets.forEach((m, i) => {
      const side = i % 2 ? 1 : -1
      const n = i >> 1,
        level = (n % 3) - 1,
        row = Math.floor(n / 3)
      const angle = (0.24 * Math.sin(i * 13.2) - 0.44 + 0.89 * turn) * (0.42 + 0.58 * room)
      const across = side * (0.55 + 0.074 * Math.sin(i * 4.5) + 0.2 * release) * Math.min(1, aspect * 0.89)
      const y = (0.235 + 0.2 * room) * level + 0.06 * Math.sin(i * 3.23) + 0.132 * (turn - 0.4)
      const depth = -0.53 - row * 0.92 + turn * 4.1 + 0.157 * Math.sin(i * 12)
      m.visible = depth < 0.954
      m.position.set(
        (across * Math.cos(angle) - y * Math.sin(angle)) * open +
          (1 - open) * (u.focus.value.x - 0.5) * aspect,
        (across * Math.sin(angle) + y * Math.cos(angle)) * open + (1 - open) * (u.focus.value.y - 0.5),
        depth,
      )
      m.rotation.set(
        -y * 0.58,
        side * (-1.34 + 0.83 * open + 0.29 * turn),
        angle + 0.13 * Math.sin(n * 2.31),
      )
      const w = (0.34 + 0.045 * Math.cos(2.147 * i)) * (0.37 + 0.63 * room) * open
      m.scale.set(w, w * 1.124, w)
    })
  }
}
