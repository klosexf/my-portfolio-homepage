import * as T from 'three'
import { sweep } from './movement.js'
import shafts from './shafts.glsl'

// The foreground target contains the moving brass only (cleared to alpha
// zero). The separate radiance mask admits light from the sky, never from
// a laptop, a jewel, gold trim or a bright patch on a sleeve.
export function makeSun(renderer, u, camera) {
  const half = renderer.extensions.has('EXT_color_buffer_float')
  const options = {
    format: T.RedFormat,
    type: half ? T.HalfFloatType : T.UnsignedByteType,
    minFilter: T.LinearFilter,
    magFilter: T.LinearFilter,
    depthBuffer: false,
  }
  const mask = new T.WebGLRenderTarget(1, 1, options)
  const beams = new T.WebGLRenderTarget(1, 1, options)
  mask.texture.name = 'Sky aperture'
  beams.texture.name = 'Sun shafts'
  const sun = new T.Vector2()
  Object.assign(u, {
    sunUV: { value: sun },
    shafts: { value: beams.texture },
    skyOpen: { value: mask.texture },
  })
  const geometry = new T.PlaneGeometry(2, 2)
  function quad(defines) {
    const mesh = new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        defines,
        uniforms: u,
        depthTest: false,
        depthWrite: false,
        vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: shafts,
      }),
    )
    mesh.frustumCulled = false
    return mesh
  }
  const aperture = quad({ APERTURE: 1 })
  const rays = quad({})
  function fit(width, height) {
    const scale = Math.min(0.5, 960 / Math.max(width, height))
    const w = Math.ceil(width * scale),
      h = Math.ceil(height * scale)
    mask.setSize(w, h)
    beams.setSize(w, h)
  }
  function draw(p, sky) {
    if (p <= 0.145 || p >= 0.91 || u.study.value >= 1) return
    // First the sun is a reflection in the instrument. At the hinge it
    // aligns with a point in the landscape projected by the incoming camera.
    const aspect = u.aspect.value
    const k = sweep(p, 0.245, 0.563, 0.34, 0.43)
    sun.copy(u.focus.value)
    sun.x += (0.47 * u.occluder.value) / aspect
    sun.y += 0.36 * u.occluder.value
    sun.x = T.MathUtils.lerp(sun.x, Math.max(0.165, 0.5 + 0.5 * sky.x), k)
    sun.y = T.MathUtils.lerp(sun.y, 1 - (0.5 - 0.5 * sky.y) * u.screen.value, k)
    renderer.setRenderTarget(mask)
    renderer.render(aperture, camera)
    renderer.setRenderTarget(beams)
    renderer.render(rays, camera)
  }
  return { fit, draw }
}
