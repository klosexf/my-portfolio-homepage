uniform vec2 moon;
uniform vec3 globe;

// The outer staff of the score thins to the declination lines on a chart.
vec3 musicToSky(vec3 old,vec3 fresh){
  vec2 d=vUv-focus;
  float p=progress;
  // Draw the staff on the arc from the earcup to the moon. Even on a
  // phone both endpoints stay fixed when they are nearly level.
  vec2 chord=metric(moon-focus);
  float lengthToMoon=max(length(chord),.001);
  vec2 forward=chord/lengthToMoon;
  vec2 normal=vec2(forward.y,-forward.x);
  float s=dot(metric(d),forward)/lengthToMoon;
  float bend=min(.194,.38*lengthToMoon);
  float bow=bend*sin(3.141593*clamp(s,0.,1.));
  float axis=dot(metric(d),normal)-bow;
  float phaseOnArc=clamp(s,0.,1.);
  float distanceFromArc=length(vec2(axis,(s-phaseOnArc)*lengthToMoon));
  float paper=value(metric(vUv)*1.2+vec2(0.,.061*p));
  float cloud=value(metric(vUv)*3.4+paper*.17);
  float distanceFromNote=distanceFromArc+.51*phaseOnArc*lengthToMoon;
  float reach=length(metric(max(focus,1.-focus)));
  float tide=distanceFromNote/reach+.14*(paper-.5)+.064*(cloud-.5);
  float inside=1.48*smoothstep(.064,.799,p)-tide;
  float night=smoothstep(-.427,.14,inside)*smoothstep(.009,.192,p);
  float reveal=smoothstep(-.128,.171,inside)*smoothstep(.112,.304,p);
  reveal=mix(reveal,1.,smoothstep(.571,.801,p));
  float wave=gate(.0,.226,.519,.798,p);
  float sep=mix(.006,.047,smoothstep(.118,.574,p))*min(1.,aspect*1.27);
  float trace=0.;
  float ribbons=0.,sparks=0.;
  float phrase=gate(.012,.148,.39,.728,p);
  float trailAlong=abs(s)*lengthToMoon;
  float specks=motes(metric(vUv),p);
  for(int i=-2;i<=2;i++){
    float n=float(i);
    float dist=axis-n*sep*(.61+.39*sin(3.14159*phaseOnArc));
    float front=lengthToMoon*smoothstep(.012,.624,p-.013*abs(n)-.018*n);
    float trail=front-trailAlong;
    float arrival=smoothstep(-.024,.054,trail);
    float hot=exp(-abs(trail)*6.3);
    trace+=rule(dist,.00047)*arrival*(.42+.58*hot);
    ribbons+=exp(-abs(dist)*142.)*(.26+1.14*hot)*arrival;
    sparks+=glint(vec2(trail,dist),.0045);
    float wake=dist-.025*sin(13.*d.x+n+p*6.)*smoothstep(.13,.55,p);
    sparks+=specks*arrival*exp(-abs(wake)*41.)*(.31+hot);
  }
  vec2 sky=metric(vUv-moon);
  float r=length(sky);
  float astro=(1.-smoothstep(.0,.002,abs(fract(r*6.)-.5)/6.))*.52;
  float angle=atan(sky.y,sky.x+.00001)+p*.26;
  astro+=step(.988,cos(angle*140.))*(1.-smoothstep(.009,.01,abs(r-.418)));
  float skyTime=smoothstep(.31,.68,p);
  float staff=smoothstep(-.32,.087,s)*(1.-smoothstep(.78,1.12,s));
  trace=mix(trace*staff,astro*.41,skyTime);
  float hem=exp(-abs(inside)*11.);
  vec3 dusk=mix(old,old*vec3(.125,.113,.243),night*(1.-study));
  vec3 color=mix(dusk,fresh,reveal);
  // One note leaves the score and climbs along the engraved meridian to
  // the painted moon. Only the part already behind the paper can shine.
  float travel=smoothstep(.118,.642,p);
  vec2 starAt=chord*travel+normal*bend*sin(travel*3.14159);
  float lineDist=distanceFromArc;
  float wake=exp(-abs(s-travel)*6.)*smoothstep(-.018,.04,travel-s);
  float tail=exp(-lineDist*185.)+.36*exp(-lineDist*41.);
  float cue=gate(.028,.175,.606,.742,p);
  float note=glint(metric(d)-starAt,.009);
  float sunset=gate(.48,.699,.743,.934,p)*reveal;
  float moonLight=exp(-r*9.3)+.43*exp(-abs(r-.028)*136.);
  vec3 melody=candle*cue*(note*2.3+wake*(tail+specks*exp(-lineDist*18.)*3.2));
  melody+=vec3(.62,.77,1.)*sunset*(moonLight*.72+astro*.44);
  float constellations=silverDust(sky*20.,.918,119.)*smoothstep(.04,.35,vUv.x)*smoothstep(.27,.78,vUv.y);
  vec3 filaments=wave*(candle*trace*.94+vec3(.44,.52,.96)*hem*.166);
  vec3 gold=phrase*staff*(amber*(.49*ribbons+1.5*hem*specks)+candle*1.44*sparks);
  return illuminate(color,filaments+gold+melody+vec3(.83,.9,1.)*constellations*skyTime*wave*1.88);
}

// The aperture and the shafts live in their own half-resolution buffers.
// Decode only the lit composite; the old paper targets are display encoded.
uniform sampler2D shafts;
uniform vec2 sunUV;
vec3 sunlight(vec3 color,vec4 metal,float p,float cover){
  float power=gate(.145,.39,.632,.91,p)*(1.-study);
  if(power<=0.)return color;
  vec2 q=metric(vUv-sunUV);
  float r=length(q);
  vec2 ray=q/max(.001,r);
  float gap=1.-metal.a*cover;
  float visibility=texture2D(shafts,vUv).r;
  float shaft=visibility/(1.+r*r*.86);
  float fan=smoothstep(-.39,.85,dot(ray,vec2(.835,-.55)));
  float threads=value(ray*1.08+vec2(.012,p*.14));
  float slant=(.19+.81*fan)*(.40+1.20*threads);
  float haze=1.-smoothstep(.10,.69,-q.y);
  float air=shaft*(.19+1.24*slant)*(.39+.61*haze);
  float flecks=motes(metric(vUv),p)*(.009+air*2.86);
  float back=exp(-r*7.8);
  float star=glint(q,.014)+.59*exp(-abs(q.y+.052*q.x)*236.-abs(q.x)*3.6);
  float brass=cover*metal.a*smoothstep(.07,.39,metal.r-metal.b);
  float facing=.12+min(1.,length(fwidth(metal.rgb))*1.52);
  float reflectance=brass*facing*(1.5*back+.28*shaft);
  // A single source, masked by the globe. Warm in the air, nearly white
  // at the sun. Keep the sleeve and the brass dark on the unlit side.
  vec3 radiance=vec3(1.,.56,.168)*(air*.86*gap+reflectance);
  radiance+=vec3(1.,.845,.53)*gap*(star*1.68+flecks+back*shaft*.68);
  radiance*=smoothstep(-.08,.29,1.-(1.-vUv.y)/screen);
  float shadow=(.12+.21*(1.-smoothstep(.0,.38,visibility)))*gate(.182,.34,.528,.793,p);
  vec3 dye=pow(max(color,0.),vec3(2.2))*(1.-shadow*power);
  dye+=max(1.-dye,0.)*(1.-exp(-radiance*power));
  return pow(max(dye,0.),vec3(1./2.2));
}
vec3 throughArmillary(vec3 old,vec3 fresh){
  float p=progress;
  vec4 solid=texture2D(foreground,vUv);
  // Let sunlight enter through the brass before it fills the room.
  // Defocus the nearest meridian as it crosses the lens. Use one
  // premultiplied sample for both colour and occlusion, never a ghost ring.
  float blur=.008*smoothstep(.426,.766,p);
  if(blur>0.&&p<.93){
    vec2 stepUV=blur*vec2(1./aspect,1.);
    vec4 sum=solid*2.;
    for(int i=0;i<12;i++){
      float a=float(i)*2.399963;
      vec2 offset=stepUV*sqrt((float(i)+.5)/12.)*vec2(cos(a),sin(a));
      sum+=texture2D(foreground,vUv+offset);
    }
    solid=sum/14.;
  }
  if(study>0.&&solid.a>0.)
    solid.rgb=studyPlate(foreground,solid.rgb/max(.001,solid.a),vUv)*solid.a;
  vec2 delta=(vUv-focus)*vec2(aspect,1.);
  float horizon=occluder*.91-length(delta);
  float soft=.022+.203*smoothstep(.279,.572,p);
  float reveal=smoothstep(-soft,soft,horizon)*smoothstep(.211,.416,p);
  float day=mix(reveal,1.,smoothstep(.39,.626,p));
  float shade=gate(.08,.29,.43,.765,p)*(1.-study);
  old*=1.-.37*shade;
  fresh*=1.-shade*(.18+.33*smoothstep(.13,.62,length(delta)));
  vec3 base=mix(old,fresh,day);
  base+=solid.rgb-base*solid.a;
  return sunlight(base,solid,p,1.);
}
// The ink starts under the physical glass, so the sleeve and curls
// still occlude each line of writing during the initial push.
vec3 throughGlass(vec3 fresh,out vec2 pane){
  float p=progress;
  vec2 uv=(vUv-.5)/track.z+.5+track.xy;
  vec3 old=plate(outgoing,4.,uv);
  vec2 q=vUv;
  for(int i=0;i<3;i++){
    vec2 a=mix(glass[3],glass[0],q.y);
    vec2 b=mix(glass[2],glass[1],q.y);
    q.x=(vUv.x-a.x)/max(.01,b.x-a.x);
    vec2 bottomEdge=mix(glass[3],glass[2],q.x);
    vec2 topEdge=mix(glass[0],glass[1],q.x);
    q.y=(vUv.y-bottomEdge.y)/max(.01,topEdge.y-bottomEdge.y);
  }
  float edge=min(min(q.x,q.y),min(1.-q.x,1.-q.y));
  vec2 source=vec2((uv.x-.5)*span+.5,1.-(1.-uv.y)/screen);
  float glassMask=(1.-texture2D(outgoing,source).a)*smoothstep(-.004,.006,edge);
  float strobe=gate(.002,.059,.064,.14,p);
  float light=exp(-length((q-vec2(.68,.32))*vec2(1.6,1.))*6.);
  pane=q;
  old=illuminate(old,candle*strobe*(light*.49+.039*glassMask));
  return mix(old,fresh,smoothstep(.32,.72,p));
}
