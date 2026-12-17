import * as T from 'three'
import { sweep } from './movement.js'

// Project the cover rule into the landscape, behind both arms. The rule
// follows the print's actual four corners as the card tips toward the lens.
export function mountRule(scene, camera, corners, onPrint) {
  const point = new T.Vector3()
  const ends = corners.map(() => new T.Vector2())
  const size = new T.Vector2()
  const fade = { value: 1 }
  const ring = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthWrite: false,
      depthTest: false,
      transparent: true,
      uniforms: { ends: { value: ends }, size: { value: size }, fade },
      vertexShader: `
      varying vec2 at;uniform vec2 size;
      void main(){at=vec2(uv.x,1.-uv.y)*size;gl_Position=vec4(position.xy,0.,1.);}
    `,
      fragmentShader: `
      varying vec2 at;uniform vec2 ends[4];uniform float fade;
      float edge(vec2 a,vec2 b){
        vec2 v=b-a;
        return length((at-a)-v*clamp(dot(at-a,v)/dot(v,v),0.,1.));
      }
      void main(){
        float d=min(min(edge(ends[0],ends[1]),edge(ends[1],ends[2])),
                    min(edge(ends[2],ends[3]),edge(ends[3],ends[0])));
        gl_FragColor=vec4(1.,.969,.877,(1.-smoothstep(.08,1.,d))*fade);
      }
    `,
    }),
  )
  ring.frustumCulled = false
  ring.renderOrder = -1
  scene.add(ring)
  return function update(p, rect, w, h) {
    ring.visible = p < 0.415
    if (!ring.visible) return
    const f = sweep(p, 0.095, 0.36, 0.42, 0.435)
    fade.value = (0.84 - 0.46 * Math.sin(Math.PI * sweep(p, 0.06, 0.345))) * (1 - sweep(p, 0.344, 0.399))
    size.set(w, h)
    corners.forEach(([x, y], n) => {
      onPrint(point, x, y).project(camera)
      ends[n].set(
        T.MathUtils.lerp(x < 0 ? rect.left : rect.right, (point.x + 1) * 0.5 * w, f),
        T.MathUtils.lerp(y > 0 ? rect.top : rect.bottom, (1 - point.y) * 0.5 * h, f),
      )
    })
  }
}
