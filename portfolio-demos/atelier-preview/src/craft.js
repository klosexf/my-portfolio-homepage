import * as T from 'three'

// Model units put the pieces on the same workbench regardless of display resolution.
const tau = Math.PI * 2
const group = (parent) => {
  const g = new T.Group()
  parent.add(g)
  return g
}
function shape(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}
function ring(parent, r, thick, mat, x = 0, y = 0, z = 0) {
  return shape(parent, new T.TorusGeometry(r, thick, 12, 96), mat, x, y, z)
}
function disc(parent, r, h, mat, x = 0, y = 0, z = 0) {
  const m = shape(parent, new T.CylinderGeometry(r, r, h, 80), mat, x, y, z)
  m.rotation.x = Math.PI / 2
  return m
}
function sphere(parent, r, mat, x = 0, y = 0, z = 0) {
  return shape(parent, new T.SphereGeometry(r, 32, 20), mat, x, y, z)
}
function cable(parent, pts, r, mat) {
  const path = new T.CatmullRomCurve3(pts.map((a) => new T.Vector3(...a)))
  return shape(parent, new T.TubeGeometry(path, 64, r, 12, false), mat)
}
function texture(draw) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const c = canvas.getContext('2d')
  c.translate(256, 256)
  draw(c)
  const tex = new T.CanvasTexture(canvas)
  tex.anisotropy = 4
  return tex
}
function contact(parent, x, y, w, h, depth = 0.6, cool = false) {
  const map = texture((c) => {
    const grad = c.createRadialGradient(0, 0, 1, 0, 0, 256)
    grad.addColorStop(0, cool ? '#020204' : '#160700')
    grad.addColorStop(0.49, cool ? '#040409ae' : '#1d0b00ae')
    grad.addColorStop(0.8, cool ? '#08090d38' : '#24100038')
    grad.addColorStop(1, cool ? '#0b0c1000' : '#1c130000')
    c.fillStyle = grad
    c.fillRect(-256, -256, 512, 512)
  })
  const shadow = new T.MeshBasicMaterial({ map, transparent: true, opacity: depth, depthWrite: false })
  shape(parent, new T.PlaneGeometry(w, h), shadow, x, y, -0.59)
}

export { group, shape, disc, ring, sphere, cable, contact, tau }

// Turned profiles are specified from the lower end of the spindle up.
export function turned(parent, path, material, sides = 96) {
  return shape(
    parent,
    new T.LatheGeometry(
      path.map(([r, y]) => new T.Vector2(r, y)),
      sides,
    ),
    material,
  )
}

export function artwork(size, draw, height = size) {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = height
  const c = canvas.getContext('2d')
  c.scale(size / 1000, height / 1000)
  c.translate(500, 500)
  draw(c)
  const tex = new T.CanvasTexture(canvas)
  tex.anisotropy = 4
  return tex
}
export function circle(c, r, color, width = 0, x = 0, y = 0) {
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  if (width) {
    c.lineWidth = width
    c.strokeStyle = color
    c.stroke()
  } else {
    c.fillStyle = color
    c.fill()
  }
}
export function compass(c, radius, gold, shadow, points = 8) {
  for (let i = 0; i < points; i++) {
    const len = radius * (i % 2 ? 0.63 : 1)
    for (const side of [-1, 1]) {
      c.fillStyle = side < 0 ? gold : shadow
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(-len * 0.19, len * 0.089 * side)
      c.lineTo(-len, 0)
      c.fill()
    }
    c.rotate(tau / points)
  }
}

export const vertex = `
  varying vec3 norm, eye, local, axis;
  varying vec2 st;
  void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    norm=normalMatrix*normal;
    eye=-p.xyz;
    st=uv;
    local=position;
    axis=mat3(modelViewMatrix)*position/length(modelViewMatrix[0].xyz);
    gl_Position=projectionMatrix*p;
  }`

// The studio is shared by the turned parts, the dial crystal and both
// flasks. Different surface finishes see different widths of the same
// window. Keep the window dividers dark even on a highly polished surface.
export const studio = `
  varying vec3 norm, eye, local, axis;
  varying vec2 st;
  float band(float t,float w,float b){return 1.-smoothstep(w,w+b,abs(t));}
  float windowLight(vec3 r,float b){
    float x=r.x+.46+.21*r.y;
    float y=r.y-.34-.21*r.x;
    float edge=band(x,.138,b)*band(y,.488,b)*smoothstep(.08,.45,r.z);
    float pane=1.-.85*band(x,.009,b*.52)-.73*band(y+.09,.019,b*.64);
    return edge*max(.12,pane);
  }
  float grain(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
`

// The portraits and all three buffers use display RGB. The sum of incoming
// light is rolled off here before it reaches the same display-space composite.
export function alloy(hex = 0xe9b975, rough = 0.16, reeds = 0) {
  return new T.ShaderMaterial({
    vertexShader: vertex,
    uniforms: {
      tint: { value: new T.Color(hex).convertLinearToSRGB() },
      rough: { value: rough },
      reeds: { value: reeds },
    },
    fragmentShader:
      studio +
      `
    uniform vec3 tint;
    uniform float rough, reeds;
    void main(){
      vec3 N=normalize(norm), V=normalize(eye);
      float tooth=0.;
      if(reeds>0.){
        float wave=st.x*reeds;
        float filterWidth=1.-smoothstep(.18,.54,fwidth(wave));
        float a=wave*6.283185;
        tooth=(.5-.5*cos(a))*filterWidth;
        vec3 tangent=cross(N,dFdx(eye)*dFdy(st.x)-dFdy(eye)*dFdx(st.x));
        N=normalize(N+.16*filterWidth*sin(a)*tangent/max(length(tangent),.00000000001));
      }
      vec3 R=reflect(-V,N);
      float rim=pow(1.-clamp(dot(N,V),0.,1.),4.);
      float lift=dot(N,normalize(vec3(-.61,.8,.58)));
      float base=.056+.147*max(0.,lift)+.063*N.y;
      float tilt=R.y-.19*R.x+.055*sin(R.x*4.);
      float ceiling=smoothstep(.22,.77,tilt)*(.46+.38*smoothstep(.11,.83,R.z));
      float cove=band(tilt+.47,.119,.07+rough*.64)*.49;
      float left=windowLight(R,.012+.35*rough);
      float soft=pow(max(0.,dot(R,normalize(vec3(-.45,.59,.73)))),5.);
      float right=band(R.x-.79+.17*R.y,.048,.031+rough*.28)*smoothstep(-.62,.17,R.y);
      float wire=band(tilt-.028,.012,.012+rough*.19)*(.3+.7*smoothstep(.1,.85,R.x));
      float table=.32*smoothstep(.48,1.,-R.y);
      float hot=left*2.3+right*1.24+wire*.92;
      float amber=max(.02,base)+.49*cove+.67*ceiling+table+soft*.17;
      float aperture=dot(axis.xy,vec2(-.62,.785));
      float pool=exp(-19.*abs(axis.x+.73*axis.y+.12))*smoothstep(.18,.65,aperture);
      float gleam=smoothstep(.69,.98,aperture);
      vec3 colour=tint*amber*vec3(1.32,1.14,.86)*(1.-.24*tooth)+vec3(.045,.021,.017);
      vec3 polish=mix(tint,vec3(1.,.865,.605),.34);
      colour+=polish*(.28*rim+.79*soft+.22*ceiling+hot)*(1.-.44*rough);
      colour+=vec3(.14,.19,.29)*right+vec3(.35,.32,.26)*left;
      colour+=vec3(1.,.85,.61)*(.85*pool+.54*gleam)*(.58+.42*lift)*tint.r;
      colour=.67*min(vec3(1.),colour)+.33*(1.-exp(-colour*1.6));
      float hairline=sin(dot(local,vec3(86.,701.,104.)))*.008;
      colour+=(.021*(grain(floor(local.xy*390.))-.5)+hairline)*rough;
      gl_FragColor=vec4(colour,1.);
    }`,
  })
}

export function crystal(clock = false) {
  return new T.ShaderMaterial({
    vertexShader: vertex,
    transparent: true,
    depthWrite: false,
    defines: clock ? { DIAL: 1 } : {},
    fragmentShader:
      studio +
      `
    void main(){
      vec3 N=normalize(norm),V=normalize(eye);
      vec3 R=reflect(-V,N);
      float fres=pow(1.-abs(dot(N,V)),2.45);
      float panes=windowLight(R,.024);
      float thin=band(R.x-.71+.23*R.y,.016,.036)*smoothstep(-.88,.24,R.y);
      float edge=band(R.x+.91+.09*R.y,.051,.096);
      vec3 ice=vec3(.79,.93,1.);
      #ifdef DIAL
        float ridge=smoothstep(.74,.80,length(local.xy));
        float alpha=.24*panes+.13*thin+.26*fres+.11*ridge;
        gl_FragColor=vec4(ice,alpha);
      #else
        float lip=exp(-abs(abs(local.y)-.47)*9.);
        float reflected=band(R.y+.30-.175*R.x,.014,.079)*smoothstep(.0,.72,-R.x);
        vec3 rgb=mix(vec3(.71,.76,.72),ice,.38+.62*panes);
        rgb+=vec3(.25,.15,.045)*(reflected+fres);
        float weight=.029+fres*.98+.64*panes+.84*thin+.38*edge+.26*reflected+.12*lip*fres;
        gl_FragColor=vec4(rgb,min(.94,weight));
      #endif
    }`,
  })
}
