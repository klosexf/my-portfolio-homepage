import * as T from 'three'
import { group, shape, sphere, ring, turned, contact, artwork, vertex, studio, alloy, tau } from './craft.js'

// A miniature engraved atlas in longitude / latitude. Leave the blue field
// showing through the fine divisions rather than wiring the globe in gold.
function atlas(c) {
  c.scale(1000 / 360, -1000 / 180)
  c.fillStyle = '#102d49'
  c.fillRect(-180, -90, 360, 180)
  const coastlines = [
    'M-17 15 L-10 29 -4 36 9 37 13 33 20 32 25 32 33 31 37 20 44 11 52 12 49 4 41 -4 39 -11 35 -16 33 -24 26 -33 18 -35 13 -23 12 -16 10 -7 9 3 3 5 -7 5 -15 10Z',
    'M-10 36 L-8 44 -2 44 -5 49 5 50 9 55 16 55 23 60 32 61 24 65 15 59 7 58 5 61 22 71 39 68 41 65 54 68 67 70 71 66 82 73 106 76 113 70 123 72 141 71 151 69 161 70 179 66 176 60 162 59 157 51 152 61 137 55 134 44 129 41 126 35 120 39 121 30 113 22 108 21 105 10 101 15 104 2 96 14 90 22 83 16 78 7 72 17 67 24 59 25 49 30 53 24 59 22 54 16 44 12 37 26 35 36 29 37 25 39 20 39 16 44 17 40 12 43 8 44 4 42 0 38Z',
    'M-5 50 L-6 58 -3 59 1 52Z M-10 51L-10 55 -6 55 -6 52Z M-24 64L-18 67 -13 65 -21 63Z M-52 60L-60 69 -68 78 -34 83 -17 79 -27 72 -38 69Z',
    'M-167 67L-152 71 -137 69 -126 72 -110 70 -97 73 -86 69 -96 61 -84 56 -76 62 -62 56 -57 49 -68 47 -76 39 -81 31 -80 25 -87 30 -97 27 -95 19 -87 21 -81 10 -76 8 -86 10 -98 16 -107 22 -121 36 -124 49 -142 60 -165 57Z',
    'M-81 9L-72 12 -60 8 -50 1 -37 -7 -42 -20 -53 -25 -57 -36 -66 -47 -65 -55 -73 -51 -74 -25 -80 -14 -77 -5Z',
    'M113 -24L121 -16 133 -12 139 -17 143 -11 153 -25 150 -35 141 -38 133 -32 113 -35Z M95 5L102 1 106 -6 101 -4Z M109 -1L112 5 118 6 119 -3 112 -5Z M130 -3L142 -2 152 -10 137 -6Z M131 32L140 39 143 44 141 34Z M49 -12L49 -23 44 -25 44 -17Z',
  ]
  c.fillStyle = '#c99a57'
  c.strokeStyle = '#efcd82'
  c.lineWidth = 0.62
  for (const path of coastlines) {
    const shore = new Path2D(path)
    c.fill(shore)
    c.stroke(shore)
  }
  for (let i = -165; i <= 165; i += 15) {
    c.fillStyle = i % 45 ? '#cdb47c58' : '#edd6989e'
    c.fillRect(i, -90, 0.39, 180)
  }
  for (let i = -75; i <= 75; i += 15) {
    c.fillStyle = i === 0 ? '#fae4a5' : '#cdb47c86'
    c.fillRect(-180, i, 360, i === 0 ? 0.62 : 0.35)
  }
}

function globeMaterial() {
  return new T.ShaderMaterial({
    vertexShader: vertex,
    uniforms: { map: { value: artwork(1536, atlas, 768) } },
    fragmentShader:
      studio +
      `
      uniform sampler2D map;
      void main(){
        vec3 N=normalize(norm),V=normalize(eye);
        vec3 R=reflect(-V,N);
        float rim=pow(1.-max(0.,dot(N,V)),2.3);
        float light=dot(N,normalize(vec3(-.52,.50,.72)));
        vec2 jitter=vec2(sin(local.y*280.)+sin(local.z*462.),cos(local.x*690.)+sin(local.y*418.));
        vec3 chart=texture2D(map,st).rgb;
        vec3 base=mix(chart,texture2D(map,st+.00145*jitter).rgb,smoothstep(.32,.61,chart.r));
        float mottling=grain(floor(st*vec2(731.,365.)))-.5;
        vec3 col=base*(.46+.56*light+.186*mottling);
        col+=vec3(.024,.09,.19)*max(0.,light)*(1.-base.r);
        col+=base.r*vec3(.25,.19,.12)*pow(max(0.,R.z),7.);
        col+=vec3(.55,.74,1.)*rim*.38;
        col+=vec3(.97,.86,.67)*(.255*windowLight(R,.123)+.14*pow(max(0.,N.y),3.));
        gl_FragColor=vec4(col,1.);
      }`,
  })
}

function graduation(c) {
  c.fillStyle = '#d5a867'
  c.fillRect(-500, -500, 1000, 1000)
  for (let i = 0; i < 144; i++) {
    c.fillStyle = '#422414'
    const major = i % 6 === 0
    c.fillRect(major ? -3.7 : -1.9, -496, major ? 7.4 : 3.8, major ? 27 : i % 3 ? 12 : 19)
    c.rotate(tau / 144)
  }
}
// The graduations are flush with a real chamfered band. Mipmapping the
// ink keeps divisions from becoming shimmering single-pixel line segments.
function graduatedHoop(g, gold, aged, inner) {
  const frame = turned(
    g,
    [
      [0.836, -0.029],
      [0.894, -0.042],
      [0.934, -0.04],
      [0.95, -0.027],
      [0.95, 0.019],
      [0.939, 0.039],
      [0.924, 0.042],
      [0.837, 0.042],
      [0.824, 0.031],
      [0.824, -0.021],
      [0.836, -0.029],
    ],
    aged,
    176,
  )
  frame.rotation.x = tau / 4
  ring(g, 0.942, 0.016, gold, 0, 0, 0.029)
  ring(g, 0.83, 0.012, gold, 0, 0, 0.034)
  ring(g, 0.858, 0.009, inner, 0, 0, 0.042)
  ring(g, 0.944, 0.012, gold, 0, 0, -0.026)
  const mat = new T.ShaderMaterial({
    uniforms: { dial: { value: artwork(1536, graduation) } },
    vertexShader: vertex,
    fragmentShader:
      studio +
      `
      uniform sampler2D dial;
      void main(){
        vec3 R=reflect(-normalize(eye),normalize(norm));
        float a=dot(normalize(local.xy),vec2(-.61,.792));
        float shine=.64+.33*a+.25*cos(7.1*a+R.x*4.);
        vec3 face=texture2D(dial,st).rgb;
        float sun=exp(-abs(axis.x+.51*axis.y+.115)*12.)*smoothstep(.33,.69,axis.y);
        gl_FragColor=vec4(face*shine+vec3(1.,.88,.61)*(.96*sun+.5*windowLight(R,.08)),1.);
      }`,
  })
  const ticks = new T.RingGeometry(0.862, 0.925, 192)
  // RingGeometry normalizes UVs to the outside diameter of the band.
  shape(g, ticks, mat, 0, 0, 0.043)
  shape(g, ticks, mat, 0, 0, -0.043).rotation.y = Math.PI
}

export function sphereArmillary(parent) {
  const model = group(parent)
  contact(parent, 0.138, -0.206, 2.76, 2.61, 0.72, true)
  contact(parent, 0.036, -0.06, 2.1, 2.1, 0.38, true)
  const bronze = alloy(0xb37c49, 0.23),
    gold = alloy(0xf4cd88, 0.115),
    ink = alloy(0x19283b, 0.22)
  const outer = group(model)
  graduatedHoop(outer, gold, bronze, ink)
  const ecliptic = group(model)
  ring(ecliptic, 0.756, 0.03, bronze)
  ring(ecliptic, 0.763, 0.011, gold, 0, 0, 0.026)
  ring(ecliptic, 0.763, 0.011, gold, 0, 0, -0.026)
  const meridian = group(model)
  ring(meridian, 0.687, 0.024, gold)
  ring(meridian, 0.651, 0.008, bronze)
  const clockwork = group(model)
  ring(clockwork, 0.486, 0.01, gold)
  sphere(clockwork, 0.061, gold, 0.486)
  sphere(clockwork, 0.037, bronze, -0.486)
  const earth = shape(model, new T.SphereGeometry(0.28, 96, 56), globeMaterial())
  earth.name = 'dissolveOrigin'
  shape(model, new T.CylinderGeometry(0.016, 0.016, 1.882, 24), bronze)
  for (const sign of [-1, 1]) {
    const pin = group(model)
    pin.rotation.z = sign === 1 ? 0 : Math.PI
    turned(
      pin,
      [
        [0.026, 0.895],
        [0.049, 0.904],
        [0.048, 0.942],
        [0.068, 0.95],
        [0.069, 0.971],
        [0.049, 0.979],
        [0.041, 0.993],
        [0.052, 1.009],
        [0.048, 1.034],
        [0.025, 1.049],
        [0.001, 1.052],
      ],
      gold,
      48,
    )
    ring(pin, 0.047, 0.009, ink, 0, 0.943).rotation.x = tau / 4
    for (const h of [0.286, 0.298, 0.672, 0.753]) {
      const hub = shape(pin, new T.CylinderGeometry(0.043, 0.055, 0.022, 28), h === 0.298 ? bronze : gold)
      hub.position.y = h
    }
  }
  return (t, turn, mouse, _, passage) => {
    const lock = T.MathUtils.smoothstep(Math.abs(passage), 0.01, 0.25)
    model.rotation.set(0.18 + mouse.y * 0.205, 0.105 + mouse.x * 0.221, -0.384 + turn * 1.65)
    const motion = (phase, arc, omega) =>
      (1 - lock) * Math.sin(t * omega) * arc + phase * (passage < 0 ? 0.43 * passage : passage)
    // Gimbal axes share the polar axle. Each ring has its own edge width
    // and phase. The map turns slowly under the stationary brass poles.
    const banking = Math.max(0,-passage)
    earth.rotation.y = -2.36 + motion(0.71, 0.29, 0.14) - 2.36*banking
    outer.rotation.y = motion(0.37, 0.202, 0.38) + 1.17*banking
    meridian.rotation.y = 0.701 + motion(3.9, 0.43, 0.34) - 1.42*banking
    ecliptic.rotation.set(1.09, motion(-0.46, 0.22, 0.48), 0.32)
    clockwork.rotation.set(0.61, -0.73, motion(-4.2, 0.73, 0.53))
  }
}
