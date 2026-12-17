import * as T from 'three'
import { sweep } from './movement.js'
import response from './pigment-map.glsl'
import rake from './relight.glsl'

// Poses are keyed to the same local phase as the gesture, never elapsed time.
// [entry start/peak/end, exit start/peak/end, band at rest, colour of the key]
const poses = [
  [0, 0, 0, 0.04, 0.34, 0.84, 0.82, 0],
  [0.12, 0.49, 0.95, 0.015, 0.36, 0.69, 0.31, 0.85],
  [0.275, 0.61, 0.981, 0.02, 0.423, 0.733, 0.946, 0],
  [0.14, 0.49, 0.962, 0.014, 0.293, 0.63, 0.607, 0],
  [.07,.56,.98,.01,.225,.71,.633,.08],
  [.18,.61,.98,.01,.337,.76,.546,.57],
]
const pulse = (t, a, b, c) => sweep(t, a, b) - sweep(t, b, c)

export function paintedLight(sitter, colour, grid) {
  const pose = new T.Vector4()
  const finish = new T.Vector2(sitter, poses[sitter][7])
  const target = new T.WebGLRenderTarget(836, 470, { depthBuffer: false })
  let ready = false

  // Bake only once on the GPU, from the decoded paint and its existing
  // inverse depth. No duplicate image assets, canvas, renderer or RAF.
  function prepare(renderer) {
    if (ready) return
    const height = new T.DataTexture(grid, 224, 126, T.RedFormat)
    height.flipY = true
    height.generateMipmaps = true
    height.minFilter = T.LinearMipmapLinearFilter
    height.magFilter = T.LinearFilter
    height.needsUpdate = true
    const pass = new T.ShaderMaterial({
      uniforms: {
        painting: { value: colour },
        heightMap: { value: height },
        sitter: { value: sitter },
      },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: response,
      depthTest: false,
      depthWrite: false,
    })
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2), pass)
    quad.frustumCulled = false
    const previous = renderer.getRenderTarget()
    renderer.setRenderTarget(target)
    renderer.render(quad, new T.OrthographicCamera(-1, 1, 1, -1, 0, 2))
    renderer.setRenderTarget(previous)
    height.dispose()
    quad.geometry.dispose()
    pass.dispose()
    ready = true
  }

  function bind(shader, skyRepair = false) {
    // The painted phone moved with the grip. Its normals must not leave a
    // second reflection on the replacement sky below it (see gesture.js).
    const tone = 'rakeLight(diffuseColor.rgb,vMapUv)'
    const pigment = skyRepair ? 'mix(' + tone + ',diffuseColor.rgb,skyMask)' : tone
    shader.uniforms.paintResponse = { value: target.texture }
    shader.uniforms.keyPose = { value: pose }
    shader.uniforms.keyMotion = { value: finish }
    shader.vertexShader =
      'varying vec3 paintPoint;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\npaintPoint=mvPosition.xyz;',
      )
    shader.fragmentShader =
      rake +
      '\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
          'diffuseColor.rgb=' + pigment + ';\n#include <color_fragment>',
      )
  }

  function set(mouse, source, phase, transition, study) {
    const [a, b, c, d, e, f, rest] = poses[sitter]
    const enter = source || !sitter ? 0 : pulse(transition, a, b, c)
    const leave = source ? pulse(phase, d, e, f) : 0
    const active = enter + leave
    const pointer = Math.min(1, Math.hypot(mouse.x, mouse.y)) * (1 - active)
    const steer = mouse.x * (1 - 0.89 * active)
    const flight = source ? sweep(phase, d, f) : sweep(transition, a, c)
    const width = sitter === 3 ? 0.65 : 0.41
    const offset = (flight - 0.5) * width * (source && sitter !== 1 ? -1 : 1)
    pose.set(
      -0.38 + 0.93 * steer + offset * 0.89 * active,
      0.14 + 0.77 * mouse.y * (1 - active),
      rest + offset * active + 0.31 * steer,
      (1 - study) * (enter * (sitter === 2 ? 1.11 : 0.86) + 0.81 * leave + 0.58 * pointer),
    )
  }
  return { prepare, bind, set }
}
