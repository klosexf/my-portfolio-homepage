import * as T from 'three'
import {
  group,
  shape,
  turned,
  ring,
  sphere,
  contact,
  tau,
  artwork,
  circle,
  compass,
  alloy,
  vertex,
  studio,
  crystal,
} from './craft.js'

function marquetry(c) {
  const grain = c.createRadialGradient(-148, -187, 0, 0, 0, 504)
  grain.addColorStop(0, '#345349')
  grain.addColorStop(0.76, '#112720')
  grain.addColorStop(1, '#080e0c')
  c.fillStyle = grain
  c.fillRect(-500, -500, 1000, 1000)
  for (const r of [265, 284, 417, 449, 477]) circle(c, r, '#d0aa69', r === 449 ? 11 : 5)
  for (let i = 0; i < 32; i++) {
    circle(c, i % 4 === 0 ? 16 : 7, '#f9d790', 0, 0, -382)
    c.rotate(tau / 32)
  }
  compass(c, 352, '#ffe7a7', '#b17a3e', 16)
  circle(c, 43, '#c89852')
  circle(c, 29, '#fff0ae')
}

function sand() {
  return new T.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader:
      studio +
      `
      void main(){
        vec3 N=normalize(norm);
        float key=clamp(.49+.56*dot(N,normalize(vec3(-.68,.66,.55))),0.,1.);
        float grainy=grain(floor(local.xy*364.+local.z*71.));
        float grit=grain(floor(local.xy*139.-local.z*44.));
        float shade=1.-smoothstep(.48,.85,abs(local.y))*.61;
        vec3 sand=mix(vec3(.33,.159,.067),vec3(.993,.785,.431),key);
        sand*=shade*(.83+.22*grainy+.126*grit);
        sand+=vec3(.92,.81,.61)*smoothstep(.965,1.,grainy)*key*.51;
        float caustic=exp(-abs(local.x+.157+.09*local.y)*40.);
        gl_FragColor=vec4(sand+vec3(.16,.16,.10)*caustic,1.);
      }`,
  })
}

function pour(container) {
  const time = { value: 0 }
  const dust = new T.ShaderMaterial({
    uniforms: { time },
    vertexShader: vertex,
    fragmentShader:
      studio +
      `
      uniform float time;
      void main(){
        float y=max(.0,-local.y);
        float row=sqrt(y+.002)*73.-time*46.;
        float dust=grain(vec2(floor(row),0.));
        float trail=1.-smoothstep(.43,.5,y);
        float edge=dot(normalize(norm),normalize(eye));
        gl_FragColor=vec4(mix(vec3(.72,.41,.166),vec3(1.,.89,.63),dust),
            trail*(.51+.49*edge)*(.54+.46*dust));
      }`,
    transparent: true,
    depthWrite: false,
  })
  const stream = turned(
    container,
    [
      [0.0039, -0.478],
      [0.0045, -0.19],
      [0.007, -0.068],
      [0.011, 0],
    ],
    dust,
    16,
  )
  stream.renderOrder = 2
  return (t) => {
    time.value = t
  }
}

export function sandglass(parent) {
  const model = group(parent)
  contact(parent, 0.109, -0.15, 1.58, 2.42, 0.62, true)
  contact(parent, 0.09, -0.855, 1.29, 0.56, 0.94, true)
  const gold = alloy(0xe7ba73, 0.136),
    bronze = alloy(0x99603c, 0.27),
    dark = alloy(0x17241e, 0.34)
  const pattern = new T.MeshBasicMaterial({ map: artwork(768, marquetry) })
  const reeds = alloy(0xdeab6a, 0.26, 84)
  const pad = [
    [0, 0.744],
    [0.431, 0.744],
    [0.477, 0.755],
    [0.503, 0.78],
    [0.499, 0.812],
    [0.467, 0.821],
    [0.463, 0.882],
    [0.493, 0.891],
    [0.492, 0.907],
    [0.446, 0.936],
    [0.002, 0.936],
  ]
  for (const sign of [-1, 1]) {
    const cap = group(model)
    cap.rotation.x = sign > 0 ? 0 : Math.PI
    turned(cap, pad, dark, 128)
    turned(
      cap,
      [
        [0.49, 0.791],
        [0.505, 0.796],
        [0.505, 0.822],
        [0.46, 0.825],
      ],
      reeds,
      210,
    )
    for (const [radius, width, y, finish] of [
      [0.492, 0.012, 0.781, gold],
      [0.47, 0.012, 0.831, gold],
      [0.467, 0.008, 0.878, bronze],
      [0.489, 0.014, 0.901, gold],
      [0.431, 0.019, 0.932, gold],
      [0.373, 0.009, 0.937, bronze],
      [0.185, 0.019, 0.74, bronze],
      [0.159, 0.013, 0.719, gold],
    ]) {
      ring(cap, radius, width, finish, 0, y).rotation.x = tau / 4
    }
    shape(cap, new T.CircleGeometry(0.412, 100), pattern, 0, 0.938).rotation.x = -tau / 4
    for (const r of [0.248, 0.354, 0.439]) ring(cap, r, 0.0065, gold, 0, 0.744).rotation.x = tau / 4
    turned(
      cap,
      [
        [0.15, 0.708],
        [0.193, 0.728],
        [0.21, 0.751],
      ],
      dark,
    )
  }
  // Three chased posts, one behind the glass. The bases meet the inner
  // flange, and the stepped collars sit on the same axis as the fluting.
  const fluting = alloy(0xe4b671, 0.21, 11)
  for (let j = 0; j < 3; j++) {
    const a = (tau * (j + 0.5)) / 3
    const post = group(model)
    post.position.set(0.432 * Math.sin(a), 0, 0.432 * Math.cos(a))
    turned(
      post,
      [
        [0.042, -0.605],
        [0.025, -0.22],
        [0.027, 0.22],
        [0.042, 0.605],
      ],
      fluting,
      32,
    )
    for (const sign of [-1, 1]) {
      const end = group(post)
      end.rotation.x = sign === 1 ? 0 : Math.PI
      turned(
        end,
        [
          [0.022, 0.473],
          [0.032, 0.522],
          [0.046, 0.532],
          [0.046, 0.544],
          [0.034, 0.555],
          [0.037, 0.576],
          [0.059, 0.618],
          [0.056, 0.643],
          [0.041, 0.661],
          [0.04, 0.68],
          [0.064, 0.701],
          [0.064, 0.752],
        ],
        gold,
        36,
      )
      for (const y of [0.69, 0.56]) ring(end, 0.044, 0.009, bronze, 0, y).rotation.x = tau / 4
      sphere(end, 0.06, bronze, 0, 0.632).scale.y = 0.73
    }
  }
  // A single continuous neck avoids a doubled glass rim. The fill follows
  // the inside radius of the crystal up to the concave sand surface.
  const cup = [
    [0.029, 0],
    [0.041, 0.052],
    [0.08, 0.115],
    [0.215, 0.243],
    [0.312, 0.352],
    [0.34, 0.461],
    [0.328, 0.566],
    [0.269, 0.647],
    [0.149, 0.717],
    [0.146, 0.747],
  ]
  const curve = new T.SplineCurve([
    ...cup
      .slice(1)
      .reverse()
      .map(([r, y]) => new T.Vector2(r, -y)),
    ...cup.map(([r, y]) => new T.Vector2(r, y)),
  ])
  const glass = shape(model, new T.LatheGeometry(curve.getPoints(92), 96), crystal())
  glass.renderOrder = 4
  const powder = sand()
  turned(
    model,
    [
      [0.01, 0],
      [0.024, 0.039],
      [0.047, 0.089],
      [0.08, 0.126],
      [0.213, 0.254],
      [0.28, 0.334],
      [0.304, 0.388],
      [0.299, 0.399],
      [0.207, 0.383],
      [0.081, 0.364],
      [0.03, 0.344],
      [0, 0.33],
    ],
    powder,
  )
  turned(
    model,
    [
      [0.139, -0.746],
      [0.145, -0.712],
      [0.213, -0.677],
      [0.268, -0.629],
      [0.287, -0.602],
      [0.23, -0.577],
      [0.114, -0.506],
      [0.024, -0.444],
      [0, -0.437],
    ],
    powder,
  )
  const falling = pour(model)
  return (t, turn, mouse) => {
    model.rotation.set(0.184 + mouse.y * 0.086, 0.055 + turn * 0.82 + mouse.x * 0.241, -0.115 + 0.08 * turn)
    falling(t)
  }
}
