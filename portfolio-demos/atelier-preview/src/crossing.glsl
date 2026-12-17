// filament
// The two lenses have a common vanishing point. Surface coordinates
// follow the bank of the camera until it levels out over the water.
vec2 turnLagoon(vec2 pos, float a){
  float c=cos(a),s=sin(a);
  return mat2(c,s,-s,c)*pos;
}

vec3 onCanvas(vec2 at,vec2 q,float p){
  float h=passage.z;
  vec2 uv=vec2(at.x,1.-(1.-at.y-(1.-h)*.286)/h);
  vec3 wall=mix(vec3(.024,.082,.113),vec3(.15,.094,.063),study);
  if(uv.y<0.||uv.y>1.)return wall;
  vec3 oil=texture2D(outgoing,uv).rgb;
  // A short, shutter-length integration of the passing sleeves.
  float shutter=gate(.05,.194,.245,.355,p);
  if(shutter>.0){
    vec2 velocity=(at-horizon)*vec2(1.,1./h)*.07*shutter;
    float seed=value(at/pixel*.077);
    for (int k=0;k<6;k++){
      float u=(float(k)+seed)/6.-.5;
      oil+=texture2D(outgoing,uv+u*velocity).rgb;
    }
    oil/=7.;
  }
  oil=studyPlate(outgoing,oil,uv);
  float edge=smoothstep(0.,.066,uv.y)*smoothstep(.0,.073,1.-uv.y);
  oil=mix(oil,mix(wall,oil,edge),smoothstep(0.,.135,1.-h));
  if(p<.044)oil=mix(canal(oil,phase),oil,smoothstep(0.,.044,p));
  float fade=smoothstep(0.,.28,p);
  vec3 back=oil*(1.-.52*fade*smoothstep(.18,.82,length(q)));
  float trace=smoothstep(.0,.044,p)*(1.-smoothstep(.075,.158,p));
  return illuminate(back,maquette(q,1.,1./(.085*passage.y))*trace);
}

// Only the sky and the distant skyline are taken from the original
// painting. The moving ground plane is shaded separately.
vec3 sunset(vec2 q,float p){
  vec2 cell=vec2(1187.,575.)+q*(285.-117.*smoothstep(.206,.644,p));
  vec2 samplePoint=clamp(cell,vec2(950.,520.),vec2(1310.,895.));
  float texture0=value(q*vec2(.75,3.18));
  vec3 high=mix(vec3(.735,.326,.185),vec3(.069,.144,.224),smoothstep(.015,.462,q.y));
  vec3 seaSky=texture2D(skyPlate,samplePoint/vec2(1672.,941.)).rgb;
  float crop=smoothstep(948.,1045.,cell.x)*(1.-smoothstep(1277.,1314.,cell.x));
  crop*=smoothstep(521.,544.,cell.y);
  vec3 clouds=mix(high*(.61+.47*texture0),seaSky,crop);
  clouds*=mix(vec3(1.),vec3(.36,.536,.737),smoothstep(.02,.531,length(q*vec2(.75,1.))));
  clouds+=vec3(.073,.032,.012)*(value(q*vec2(17.,29.))-.5);
  return clouds;
}

// Gravity ripples, in perspective. The horizontal glints are reflections
// of the same solar disc that is centred in the last opening.
vec3 tide(vec2 q,float p,out vec2 ripple,out float spec){
  float depth=max(.011,-q.y);
  float reach=passage.w/depth;
  vec2 sea=vec2(q.x*reach,reach-passage.y);
  float blur=smoothstep(.031,.129,depth);
  float split=value(sea*vec2(.81,2.3)+vec2(0.,.043*clock31));
  float swash=value(sea*vec2(1.77,6.7)+vec2(.16*split,-.072*clock31));
  float fold=value(sea*vec2(3.9,11.6)+vec2(split*.096,.089*clock31));
  float wave=.58*swash+.24*split+.18*fold;
  ripple=vec2((split-.5)*.018,(wave-.5)*.157)*blur;
  vec3 seaColor=mix(vec3(.441,.223,.159),vec3(.012,.059,.105),smoothstep(.05,.39,depth+.128*abs(q.x)));
  float tanSun=q.x/(.058+.56*depth);
  float pool=exp(-tanSun*tanSun*1.3);
  float crest=swash+.44*fold+.12*split-.128*abs(tanSun);
  spec=smoothstep(.747,1.121,crest)*blur*exp(-abs(tanSun)*.37);
  seaColor+=vec3(.88,.298,.083)*pool*(.44+.38*wave);
  seaColor+=vec3(.642,.317,.193)*(.07+.34*pool)*max(0.,(wave-.35)*2.);
  seaColor+=vec3(.22,.15,.096)*exp(-abs(q.y+.106)*22.);
  return illuminate(seaColor,vec3(1.,.643,.238)*(spec*3.7+.12*pool));
}

vec4 portico(vec2 q,vec2 ripple,float p,float water) {
  vec2 uv=vUv+turnLagoon(ripple,-passage.x)*water/vec2(aspect,1.);
  vec4 frame=texture2D(foreground,uv);
  // Each bay moves fastest as it leaves the edge of the film gate.
  float rush=.21+.79*gate(.089,.254,.562,.652,p);
  vec2 delta=(uv-horizon)*rush*(.019+.017*smoothstep(.41,.812,length(q)));
  float offset=.39*value(vUv/pixel*.069)+.305;
  for(int i=0;i<8;i++){
    frame+=texture2D(foreground,uv+delta*((float(i)+offset)*.125-.5));
  }
  frame/=9.;
  frame*=1.-water*.28*value(q*vec2(7.,101.))*(1.-frame.a);
  return frame;
}

vec3 downTheCanal(float p,vec2 q){
  float r=length(q);
  float distanceFade=smoothstep(.136,.331,p);
  float water=1.-smoothstep(-.149,-.082,q.y+.011*value(q*8.));
  float spec=0.;
  vec2 ripple=vec2(0.);
  vec3 landscape=vec3(0.);
  if(p<.336)landscape=onCanvas(vUv,q,p);
  vec3 col=landscape;
  if(p>.126){
    vec3 sky=sunset(q,p);
    vec3 sea=tide(q,p,ripple,spec);
    vec3 vista=mix(sky,sea,water);
    // The quarter-light keeps the portrait legible until the nearest
    // pillars have passed its figures, especially on narrow screens.
    float open=smoothstep(.14,.287,p+.028*water-.026*min(r,1.));
    col=mix(landscape,vista,open);
  }
  vec4 piers=portico(q,ripple,p,water*distanceFade);
  piers*=1.-smoothstep(.497,.636,p);
  float specular=spec*distanceFade*water;
  col=col*(1.-piers.a)+piers.rgb;
  float strike=gate(.0,.176,.213,.326,p);
  float exitLight=gate(.341,.502,.514,.652,p);
  float sun=exp(-r*(12.-7.8*distanceFade));
  float beam=exp(-abs(q.y)*138.)*exp(-abs(q.x)*2.48);
  float arc=atan(q.y,q.x+.00001);
  float shafts=value(vec2(.302+.32*cos(arc),.53+.42*sin(arc)));
  float mist=.75*sun+.31*sun*shafts+.18*exp(-abs(q.y+.018)*17.);
  float crown=gate(.037,.21,.491,.601,p);
  float horizonGlow=exp(-abs(q.y)*27.)*exp(-r*2.);
  vec3 flux=vec3(1.,.435,.125)*((strike+.16*crown+exitLight)*mist+(.4*strike+exitLight)*horizonGlow);
  flux+=candle*((.38*strike+exitLight)*beam+sun*sun*(.85*strike+2.4*exitLight)+.22*specular);
  flux+=candle*.24*crown*glint(q,.014);
  float vig=smoothstep(.176,.97,r);
  col*=1.-(.21*strike+.32*distanceFade)*vig;
  float arcLight=exp(-abs(q.y-.161*q.x)*7.);
  flux+=vec3(1.,.523,.19)*strike*(.32*arcLight+.39*exp(-r*1.9));
  return illuminate(col,flux);
}

// Glints on the water lift into a fan of filaments, carried by one
// travelling crest. As the camera withdraws they resolve into the exact
// amplitude samples and pixel positions measured in the live player.
vec3 resonance(vec3 col, float p){
  float pulse=gate(.319,.518,.616,.803,p);
  float fall=smoothstep(.514,.737,p);
  float unit=min(aspect,1.);
  vec2 head=mix(horizon,playback.xy,fall);
  vec2 q=metric(vUv-head);
  q=turnLagoon(q,passage.x*(1.-fall));
  float x=q.x/aspect;
  float y=q.y/unit;
  float loose=1.-fall;
  float reach=smoothstep(.382,.547,p);
  vec4 path=wakeAt(x,p);
  float mainCurve=path.x;
  float energy=0.,haze=0.;
  float narrow=max(.0006,pixel.y/unit);
  float plume=1.-smoothstep(-.02,.18,abs(x)-.59*reach);
  // Sparse silk-like threads with a tight core rather than a solid band.
  for(int n=0;n<13;n++){
    float i=float(n)/12.;
    float z=2.*i-1.;
    float h=abs(y-filament(path,x,p,z));
    float m=.24+.76*pow(1.-abs(z),2.);
    energy+=(1.-smoothstep(0.,narrow*(1.11+m),h))*m;
    haze+=m*exp(-h*102.);
  }
  float body=pulse*plume*(1.-smoothstep(.57,.677,p));
  float sweepLine=exp(-abs(abs(x)-.47*reach)*9.);
  vec3 light=vec3(1.,.466,.095)*(.41*haze+.27*energy);
  light+=vec3(1.,.856,.538)*(.61*energy+.075*haze)*(.73+.96*sweepLine);
  float sunStrike=exp(-abs(x)*8.3)*exp(-abs(y+.02)*9.)*gate(.428,.488,.515,.601,p);
  float skim=exp(-abs(y-mainCurve)*12.)*sweepLine;
  col=illuminate(col,light*body+vec3(1.,.42,.09)*(.59*skim*body+.42*sunStrike));

  float span=mix(aspect*.765,playback.z*aspect,fall);
  float pitch=span/59.;
  float num=q.x/pitch+29.5;
  float i=clamp(floor(num+.5),0.,59.);
  float volume=voiceLevels[int(i)];
  float dist=abs(i-29.5)/29.5;
  float beat=exp(-abs(dist-1.42*smoothstep(.468,.655,p))*5.);
  float show=smoothstep(.491,.636,p-.032*dist);
  float height=mix(unit*(.016+volume*.218)*(.85-.69*dist+.65*beat),playback.w*volume,fall);
  float yc=q.y-(mainCurve+.32*loose*loose*path.y)*unit;
  float width=mix(max(pixel.y*.68,.00087),.24*pitch,fall);
  float d=length(vec2(q.x-(i-29.5)*pitch,max(0.,abs(yc)-max(.0,height*.5*show-width))));
  float ink=1.-smoothstep(width*.48,width+.97*pixel.y,d);
  vec3 gleam=vec3(1.,.57,.18)*(.42*exp(-d*118.)+.79*ink);
  col=illuminate(col,gleam*show*(1.-fall));
  return mix(col,vec3(.68,.788,.933),ink*show*fall*.84);
}

vec3 crossLagoon(){
  float p=progress;
  if(p>.872)return plate(incoming,9.,vUv);
  vec2 q=turnLagoon(metric(vUv-horizon),passage.x);
  vec3 color=vec3(.083,.121,.19);
  if(p<.649){
    vec3 canalView=downTheCanal(p,q);
    float away=length(q*vec2(.74,1.63));
    float night=smoothstep(.459,.63,p+min(.114,away*.15));
    color=mix(canalView,color,night);
  }
  if(p>.734)color=mix(color,plate(incoming,9.,vUv),smoothstep(.734,.867,p));
  if(p>.31 && p<.787)color=resonance(color,p);
  return color;
}
