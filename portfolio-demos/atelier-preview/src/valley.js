import * as T from 'three'

// Preserve the valley painting's original colour and framing. The foreground
// cypresses, hills and sky share one horizon but sit at different depths.
export function valley(map) {
  const frame = new T.Vector2()
  const time = { value: 0 }
  const land = new T.Mesh(
    new T.PlaneGeometry(1, 1, 176, 102),
    new T.ShaderMaterial({
      uniforms: { plate: { value: map }, frame: { value: frame }, time },
      vertexShader: `
        varying vec2 v;
        uniform vec2 frame;
        uniform float time;
        void main(){
          float h=max(frame.y*1.22,frame.x*.66);
          float side=abs(uv.x-.5);
          float trees=smoothstep(.19,.27,side)*(1.-smoothstep(.38,.69,uv.y));
          float terrain=1.-smoothstep(.19,.345,uv.y);
          float z=mix(-3260.,-1590.,terrain);
          z=mix(z,-546.,max(trees,1.-smoothstep(.04,.22,uv.y)));
          vec2 xy=(uv-.5)*vec2(h*1672./941.,h)+vec2(-33.75,-.04125*frame.y);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(xy*(1.-z/2700.),z,1.);
          float sky=smoothstep(.30,.62,uv.y)*(1.-smoothstep(.24,.40,side));
          v=uv+vec2(.007*sky*sin(time*.145),0.);
        }
      `,
      fragmentShader: `
        varying vec2 v;
        uniform sampler2D plate;
        void main(){gl_FragColor=texture2D(plate,v);}
      `,
      depthWrite: false,
    }),
  )
  land.frustumCulled = false
  land.renderOrder = -3
  land.fit = (w, h) => frame.set(w, h)
  land.update = (t) => { time.value = t }
  return land
}
