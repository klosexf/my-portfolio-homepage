import * as T from 'three'
import { sweep } from './movement.js'

// Wing joints fold in depth around the bird's long axis. The tail and
// shoulders travel together while each set of flight feathers banks.
export function swallow(scene, map, world) {
  const pivots = new T.Group()
  const paths = [
    'M61 112 L70 108 Q74 101 85 105 L105 98 L126 107 L147 103 L194 88 L151 107 L148 114 L200 132 L146 119 L133 119 Q101 136 70 114Z',
    'M86 114 L92 90 Q103 64 168 36 Q131 72 126 115Z',
    'M97 121 L125 117 Q143 142 180 161 Q131 150 114 138Z',
  ]
  const parts = paths.map((outline, i) => {
    const mask = document.createElement('canvas')
    mask.width = 230
    mask.height = 200
    const g = mask.getContext('2d'),
      path = new Path2D(outline)
    g.fillStyle = g.strokeStyle = '#fff'
    g.fill(path)
    g.stroke(path)
    const geom = new T.PlaneGeometry(230, 200, 16, 12)
    const material = new T.MeshBasicMaterial({
      map,
      alphaMap: new T.CanvasTexture(mask),
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    })
    const uv = geom.attributes.uv
    const stencil = uv.clone()
    geom.setAttribute('uv1', stencil)
    material.alphaMap.channel = 1
    for (let j = 0; j < uv.count; j++)
      uv.setXY(j, (673 + 230 * uv.getX(j)) / 1672, 1 - (126 + 200 * (1 - uv.getY(j))) / 941)
    geom.translate(6, 14, 0)
    const part = new T.Mesh(geom, material)
    part.renderOrder = i === 0 ? 1 : 0
    pivots.add(part)
    return part
  })
  scene.add(pivots)
  function animate(time, phase) {
    const dip = sweep(phase, 0, 0.78)
    const air = Math.sin(time * 1.86)
    const wing = 0.48 + 0.43 * Math.sin(4.75 * time + 0.76 * air) + 0.16 * dip
    const point = world(782 - 91 * dip + 13 * Math.sin(time * 0.86), 240 - 37 * dip + 6 * air, 0.11)
    pivots.position.copy(point)
    pivots.scale.setScalar(
      point.distanceTo(
        world(783 - 91 * dip + 13 * Math.sin(time * 0.86), 240 - 37 * dip + 6 * air, 0.11),
      ),
    )
    pivots.rotation.z = -0.055 * air + 0.09 * dip
    parts[1].rotation.x = wing * 0.87
    parts[2].rotation.x = -wing * 0.93
  }
  animate.bird = pivots
  return animate
}

export const skyRepair = `
  if(p.x>687.&&p.x<911.&&p.y>116.&&p.y<342.){
    vec2 offset=(p-vec2(799.,226.))/vec2(111.,107.);
    float keep=smoothstep(.64,.955,dot(offset,offset));
    vec3 sky=texture2D(map,vMapUv-vec2(.106,.0)).rgb;
    diffuseColor.rgb=mix(sky*vec3(1.04,1.05,1.037),diffuseColor.rgb,keep);
  }
`

// The print, transition and next painting share a single articulated bird.
// Reproject its actual perspective transform into the final composite so it
// can cross the paper border. At the end, this is the exact portrait crop.
export function mountFlight(stage, hero) {
  const bird = hero.flight.bird
  const layer = new T.Group()
  layer.matrixAutoUpdate = false
  layer.renderOrder = 6
  stage.add(layer)
  // Match the raw colours of the render target when the bird rejoins it.
  // Lift its warm highlights only while it is inside the silver emulsion.
  const sheen = { value: 0 }
  for (const part of bird.children) {
    part.material.onBeforeCompile = (shader) => {
      shader.uniforms.sheen = sheen
      shader.fragmentShader =
        'uniform float sheen;\n' +
        shader.fragmentShader.replace(
          '#include <colorspace_fragment>',
          'gl_FragColor.rgb=mix(gl_FragColor.rgb,sqrt(max(gl_FragColor.rgb,vec3(0.)))*vec3(1.,.96,.89),sheen);',
        )
    }
  }
  const dest = new T.Vector3()
  const { sin, PI } = Math
  const mix = T.MathUtils.lerp
  return function fly(p, print, crop, click, study) {
    const preview = p < 0.2 && click > 0 && click < 1
    const airborne = p > 0.48 && p < 0.85 && study < 0.999
    const flying = preview || airborne
    const parent = flying ? layer : hero.scene
    if (bird.parent !== parent) parent.add(bird)
    layer.visible = flying
    sheen.value = preview ? 0.1 : flying ? 0.92 * (1 - sweep(p, 0.605, 0.785)) : 0
    for (const part of bird.children) {
      part.material.opacity = flying ? (1 - study) * (preview ? 1 - sweep(p, 0.068, 0.171) : 1) : 1
      part.frustumCulled = !flying
    }
    if (!flying) return
    const aspect = hero.camera.aspect * crop
    const span = Math.min(1, aspect)
    dest.copy(bird.position).project(hero.camera)
    const x = dest.x
    const y = 1 - crop * (1 - dest.y)
    const lift = preview ? sweep(click, 0.084, 0.87, 0.32, 0.26) : sweep(p, 0.488, 0.81, 0.35, 0.42)
    const rise = sin(PI * lift)
    const enter = preview ? sweep(click, 0.078, 0.236) : sweep(p, 0.482, 0.568)
    const scale = preview
      ? enter * (0.48 + 0.76 * rise) * Math.min(1, aspect / 0.76)
      : enter * (1 + 0.29 * rise) * mix(Math.min(1, aspect / 0.72), 1, lift)
    const startX = 2 * (print.x - 0.5) - (1.42 * print.z) / aspect
    const startY = 2 * (print.y - 0.5) + (preview ? -1.86 : 1.03) * print.z
    const targetX = preview
      ? mix(startX, -1.55, lift)
      : mix(startX, x, lift) - (0.171 * rise * span) / aspect
    // The optional flight passes below the proffered arm, away from
    // both faces and the heading. Leave the mobile masthead clear.
    const targetY = preview
      ? startY - 0.19 * span * rise - 0.066 * lift
      : mix(startY, y, lift) + (0.09 + 0.137 * sweep(aspect, 0.65, 1.25)) * rise
    const bank = preview ? -0.26 : 0.27
    bird.rotation.z -= bank * sin(2 * PI * lift)
    const flap = 0.46 * rise * sin((preview ? click * 6 : lift * 3) * 2 * PI)
    bird.children[1].rotation.x += flap
    bird.children[2].rotation.x -= flap
    // Translate about the bird rather than the centre of the viewport.
    layer.visible = scale > 0.0001
    layer.matrix
      .set(
        scale,
        0,
        0,
        targetX - scale * dest.x,
        0,
        scale * crop,
        0,
        targetY - scale * crop * dest.y,
        0,
        0,
        0,
        -0.5,
        0,
        0,
        0,
        1,
      )
      .multiply(hero.camera.projectionMatrix)
      .multiply(hero.camera.matrixWorldInverse)
    layer.matrixWorldNeedsUpdate = true
  }
}
