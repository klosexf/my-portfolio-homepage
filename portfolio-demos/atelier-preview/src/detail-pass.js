import * as T from 'three'

// Render a crop of the same camera, not an enlarged screen capture. Only
// a single artefact is on camera at a time. The tile, lens and quad are
// shared by all desks. Prefilter the colour along with its coverage.
export function detailPass(renderer, flat) {
  const side = matchMedia('(max-width: 600px)').matches ? 768 : 1024
  const detail = new T.WebGLRenderTarget(side, side, {
    minFilter: T.LinearMipmapLinearFilter,
    generateMipmaps: true,
    samples: 2,
  })
  detail.texture.name = 'Instrument portrait'
  const lens = new T.PerspectiveCamera()
  const centre = new T.Vector3()
  const overlay = new T.Scene()
  const stamp = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      uniforms: { colour: { value: detail.texture } },
      vertexShader: `
      varying vec2 st;
      void main(){
        st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec2 st;
      uniform sampler2D colour;
      void main(){
        vec4 base=texture2D(colour,st);
        // Scatter just the whitest edge of the window, over both the
        // silhouette and the coloured cloth. Leave the porcelain alone.
        vec3 soft=textureLod(colour,st,3.75).rgb;
        vec3 broad=textureLod(colour,st,5.35).rgb;
        float field=smoothstep(.153,.23,length(st-.5));
        float light=field*smoothstep(.42,.72,st.y-st.x*.29);
        vec3 glow=vec3(1.,.75,.42)*light*(.30*soft.g+.32*broad.g);
        gl_FragColor=vec4(base.rgb+glow,base.a);
      }`,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
    }),
  )
  stamp.frustumCulled = false
  overlay.add(stamp)

  return function draw(desk, target, isolated = false) {
    const { camera, scene, panel, prop } = desk
    const h = target.height
    const depth = -centre.copy(prop.position).applyMatrix4(camera.matrixWorldInverse).z
    const unit = (prop.scale.x * 0.5 * camera.projectionMatrix.elements[5]) / depth
    const crop = 3.62 * unit
    // At macro distance render into the full-size foreground as usual.
    if (isolated && crop * h > side * 0.88) {
      renderer.setRenderTarget(target)
      renderer.render(desk.foreground, camera)
      return
    }
    centre.applyMatrix4(camera.projectionMatrix)
    const aspect = camera.aspect
    lens.copy(camera)
    lens.setViewOffset(aspect, 1, ((1 + centre.x) * aspect - crop) / 2, (1 - centre.y - crop) / 2, crop, crop)
    stamp.position.set(centre.x, centre.y, 0)
    stamp.scale.set((2 * crop) / aspect, 2 * crop, 1)

    renderer.setRenderTarget(detail)
    renderer.setClearColor(0, 0)
    panel.visible = false
    renderer.render(isolated ? desk.foreground : scene, lens)
    panel.visible = true
    renderer.setRenderTarget(target)
    if (!isolated) {
      renderer.setClearColor(0, 1)
      prop.visible = false
      renderer.render(scene, camera)
      prop.visible = true
    }
    renderer.autoClear = isolated
    renderer.render(overlay, flat)
    renderer.autoClear = true
  }
}
