precision highp float;
uniform sampler2D outgoing, incoming, grain;
uniform float progress, chapter, aspect, screen, span, ignition;
uniform vec2 focus, pixel;
varying vec2 vUv;

float value(vec2 q){return texture2D(grain,q).r;}
float lightness(vec3 c){return dot(c,vec3(.24,.67,.09));}

// study-pass
// exposure-pass
uniform sampler2D foreground;
uniform vec3 track;
uniform float occluder;
uniform vec2 glass[4];
uniform float phase;
uniform vec2 secondTip;
uniform vec3 dial;


vec3 plate(sampler2D field, float slot, vec2 uv){
  if(slot==8.||slot==10.){
    vec2 src=vec2(uv.x,1.-(1.-uv.y-(1.-screen)*.286)/screen);
    vec3 wall=mix(slot==8.?vec3(.024,.082,.113):vec3(.121,.034,.028),vec3(.15,.094,.063),study);
    if(src.y<0.||src.y>1.)return wall;
    vec3 pigment=studyPlate(field,texture2D(field,src).rgb,src);
    float edge=smoothstep(0.,slot==8.?.066:.132,src.y)*smoothstep(.0,.073,1.-src.y);
    return mix(pigment,mix(wall,pigment,edge),smoothstep(0.,.135,1.-screen));
  }
  if (slot==6.) {
    uv.x=(uv.x-.5)*span+.5;
    uv.y=(uv.y-(1.-screen)*.755)/screen;
    vec3 base=mix(vec3(.033,.084,.075),vec3(.17,.1,.065),study);
    if(uv.y<0.||uv.y>1.)return base;
    vec3 art=studyPlate(field,texture2D(field,uv).rgb,uv);
    float edge=smoothstep(0.,.143,uv.y)*smoothstep(0.,.094,1.-uv.y);
    return mix(art,mix(base,art,edge),smoothstep(.0,.18,1.-screen));
  }
  bool portrait = mod(slot,2.)<.5;
  float ratio=portrait?screen:1.;
  if(portrait)uv.x=(uv.x-.5)*span+.5;
  uv.y=1.-(1.-uv.y)/ratio;
  vec3 color=studyPlate(field,texture2D(field,uv).rgb,uv);
  if(portrait&&ratio<.999){
    vec3 ink=slot<.5?vec3(.039,.094,.114):slot<2.5?vec3(.062,.067,.133):vec3(.157,.098,.07);
    return mix(mix(ink,vec3(.13,.086,.055),study),color,smoothstep(.0,.164,uv.y));
  }
  return color;
}

// light-pass
// passages
// Keep the printed crosshatching of the original transition, with a
// narrow lit edge and the original paint still visible through the ink.
vec3 etching(vec3 color, float relief, float level){
  float lum=lightness(color);
  float line=sin((vUv.y+vUv.x*.51)*1650.+lum*28.);
  vec3 ink=vec3(.28,.215,.146)*(.18+lum*.67+line*.035);
  return mix(color,ink+vec3(.91,.78,.54)*relief,level);
}
vec3 reflection(vec3 rgb,vec2 delta){
  float d=length(delta);
  vec3 light=vec3(1.,.77,.39);
  return rgb+light*ignition*(.92*exp(-d*178.)+.54*exp(-d*27.)+.14*exp(-d*9.));
}
vec3 dissolve(vec3 old, vec3 fresh, vec2 delta){
  // Bind the pigment to the painting. Noise changes only with the scrub,
  // so pausing over the edge holds a stable frame, even in reverse.
  float wave=sin(progress*3.14159265);
  vec2 q=vUv*vec2(aspect,1.);
  vec2 drift=vec2(.024,-.017)*progress;
  float cloud=value(q*.73+drift);
  float curl=value(q*2.6+cloud*.09-drift);
  float brush=value(q*vec2(6.6,13.)+curl*.15);
  float tooth=value(vUv/pixel/256.);
  float deckle=(cloud-.5)*.19+(curl-.5)*.104+(brush-.5)*.062+(tooth-.5)*.024;
  vec2 reach=max(focus,1.-focus);
  float spread=length(delta)/length(reach*vec2(aspect,1.));
  spread=clamp(spread,0.,1.);
  // The first patch grows out of the object, without detached specks.
  float grainWeight=min(1.,wave*3.6)*smoothstep(0.,.115,spread);
  float edge=progress*1.024-.008-spread-deckle*grainWeight;
  float band=abs(edge);
  float feather=.008+.34*fwidth(edge);
  float inside=smoothstep(-feather,feather,edge);
  float a=min(1.4,fwidth(lightness(old))*6.1);
  float b=min(1.4,fwidth(lightness(fresh))*6.1);
  float sketch=smoothstep(0.,.43,wave)*(1.-smoothstep(.012,.189,band));
  vec3 from=etching(old,a,sketch*.76);
  vec3 to=etching(fresh,b,sketch*.60);
  vec3 col=mix(from,to,inside);
  vec3 ground=vec3(1.,.919,.733)*(.78+.22*tooth);
  float rim=1.-smoothstep(.001,.010,band);
  col=mix(col,ground,.85*rim*min(wave*5.,1.));
  col+=vec3(1.,.74,.40)*wave*(.31*exp(-band*42.)+.103*exp(-band*9.));

  // Raised gold leaf catches the light as the sheet turns edge-on. The
  // bevel casts a very short umber shadow back onto the portrait.
  float leaf=wave*exp(-band*28.);
  float grainSide=value(vec2(q.x+q.y*.39,q.y*.58-q.x)*6.1);
  float flakes=smoothstep(.58,.77,tooth+.2*grainSide);
  float edgeShadow=exp(-abs(edge+.032)*38.)*wave*(1.-study);
  col*=1.-vec3(.31,.41,.54)*edgeShadow;
  float caustic=exp(-abs(q.x+.56*q.y-mix(.08,aspect+.77,progress))*6.);
  float foil=exp(-band*16.)*flakes*(.23+caustic*2.9);
  float dust=motes(q+drift*2.4,progress)*exp(-band*11.);
  vec3 sheetLight=amber*(leaf*(.18+.26*curl)+foil)+candle*(.84+caustic*2.4)*dust;
  sheetLight+=candle*caustic*exp(-band*54.)*2.2;
  return reflection(illuminate(col,sheetLight*wave),delta);
}

// matinee
// library
void main(){
  if(chapter>=7.){gl_FragColor=vec4(lastChapters(),1.);return;}
  if(chapter<0.){
    if(progress>=.85){
      gl_FragColor=vec4(plate(incoming,0.,vUv),1.);
      return;
    }
    vec3 a=plate(outgoing,-1.,vUv);
    float darken=(1.-smoothstep(.02,.48,progress))*(.165+.19*exp(-10.*abs(vUv.y-.265)-4.*abs(vUv.x-.49))+.26*smoothstep(.53,.96,abs(vUv.y-.45)*2.));
    a*=1.-darken*(1.-study);
    gl_FragColor=vec4(exposePrint(a),1.);
    return;
  }
  float lift=progress;
  vec2 delta=(vUv-focus)*vec2(aspect,1.);
  if(lift<=.00001){
    vec3 paint=plate(outgoing,chapter,vUv);
    if(chapter==5.)paint=clockSweep(paint,vUv);
    if(chapter==6.)paint=dialLight(paint);
    gl_FragColor=vec4(ignition>0.?reflection(paint,delta):paint,1.);
    return;
  }
  if(lift>=.99999){gl_FragColor=vec4(plate(incoming,chapter+1.,vUv),1.);return;}
  vec3 old=plate(outgoing,chapter,vUv);
  vec3 fresh=plate(incoming,chapter+1.,vUv);
  vec3 color;
  if(chapter==0.)color=edition(old,fresh,delta);
  else if(chapter==1.)color=musicToSky(old,fresh);
  else if(chapter==2.)color=moonToBrass(old,fresh);
  else if(chapter==4.){
    vec2 pane;
    vec3 desk=throughGlass(fresh,pane);
    color=compileExposure(desk,pane);
  }
  else if(chapter==5.)color=watchToWrist(old,fresh);
  else if(chapter==6.)color=clockExposure(nightfall(old,fresh));
  else color=throughArmillary(old,fresh);
  gl_FragColor=vec4(color,1.);
}
