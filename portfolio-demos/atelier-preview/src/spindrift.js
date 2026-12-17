import * as T from 'three'
import curve from './filament.glsl'

// Two populations. Dust passes the lens in world space, and the
// reflected highlights spool along the same curves as the sound.
export function spindrift(stage, u, random) {
  const count = 2450
  const seeds = new Float32Array(count * 3)
  for (let i = 0; i < seeds.length; i++) seeds[i] = random()
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(seeds, 3))
  const material = new T.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      uniform float aspect,progress,clock31,study;
      uniform vec2 horizon,pixel;
      uniform vec4 passage,playback;
      varying vec3 light;
      varying float ring;
      ${curve}
      void main(){
        float p=progress;
        float unit=min(aspect,1.);
        vec2 pt;
        float a=position.x,b=position.y,c=position.z;
        float d=fract(93.439*b+17.036*a);
        float lum;
        float radius;
        vec2 centre=horizon;
        if(c<.31){
          float depth=passage.y+5.9*b-1.9;
          float visible=smoothstep(.12,.26,p)*(1.-smoothstep(.393,.541,p));
          float dist=max(.099,depth);
          pt=vec2((a-.5)*2.42,.08+c*3.69-passage.w+.023*sin(clock31+.36*b))/dist;
          float focus=1.-smoothstep(.24,1.43,dist);
          lum=(.22+.53*d)*visible*smoothstep(.08,.35,depth)*(1.-.64*focus);
          radius=(.0016+d*d*.005+.026*focus)*unit;
          ring=focus;
        }else{
          float x=(a-.5)*1.22;
          float offset=b*2.-1.;
          float sweep=smoothstep(.35,.583,p);
          float fly=smoothstep(.361,.513,p-.076*abs(x)-.032*d);
          float end=1.-smoothstep(.567,.719,p+.033*d);
          x*=.026+.974*fly;
          x+=.175*offset*sin(sweep*3.14159)*(1.-fly);
          vec4 path=wakeAt(x,p);
          float drift=.3*pow(1.-fly,1.9)+.013+.077*d*d*d;
          float y=filament(path,x,p,offset);
          y+=drift*end*sin(114.73*c+5.8*fly+clock31*.34);
          pt=vec2(x*aspect,unit*y);
          float fall=smoothstep(.514,.737,p);
          centre=mix(horizon,playback.xy,fall);
          lum=fly*end*(.165+.69*d*d);
          radius=unit*(.0015+.0062*pow(c,9.)+.002*d);
          ring=.0;
        }
        float bank=passage.x;
        pt=mat2(cos(bank),-sin(bank),sin(bank),cos(bank))*pt;
        vec2 uv=centre+pt/vec2(aspect,1.);
        gl_Position=vec4(uv*2.-1.,.0,1.);
        gl_PointSize=max(1.,radius/pixel.y);
        float spark=.62+.38*cos(52.*a+42.*p+1.41*clock31);
        light=vec3(1.,.657+.233*d,.24+.34*d)*lum*spark*(1.-study);
      }`,
    fragmentShader: `
      varying vec3 light;
      varying float ring;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        float bokeh=(.34+.46*smoothstep(.46,.93,r))*(1.-smoothstep(.83,1.,r));
        float spot=exp(-6.9*r*r)+.18*exp(-2.3*r*r);
        gl_FragColor=vec4(light,mix(spot,bokeh,ring));
      }`,
  })
  const glints = new T.Points(geometry, material)
  glints.renderOrder = 4
  glints.frustumCulled = false
  glints.visible = false
  stage.add(glints)
  return glints
}
