// One sightline, from the painted moon to the centre of the moving armillary.
// Units here are fractions of viewport height, including the projected radius.
uniform vec2 lens;

mat2 spinMap(float angle){
  float c=cos(angle),s=sin(angle);
  return mat2(c,s,-s,c);
}

// A short glancing reflection on the rim of the phone reaches the moon.
// Keep the path in the sky between the projected points, even in portrait.
vec3 moonbeam(vec3 colour,float p){
  float awake=gate(.0,.064,.175,.275,p);
  if(awake<=0.||study>=1.)return colour;
  vec2 offset=metric(vUv-lens),axis=metric(moon-lens);
  float u=smoothstep(.042,.194,p);
  vec2 lift=vec2(.004,.034);
  vec2 source=axis*u+lift*(4.*u*(1.-u));
  float along=clamp(dot(offset,axis)/max(.0001,dot(axis,axis)),0.,1.);
  vec2 path=axis*along+lift*(4.*along*(1.-along));
  float trail=exp(-length(path-offset)*380.-abs(u-along)*6.)*smoothstep(-.1,.12,u-along);
  vec3 pulse=candle*(glint(offset-source,.0046)*1.21+.31*trail);
  pulse+=vec3(.48,.69,1.)*glint(offset,.0065)*(1.-smoothstep(.021,.15,p));
  return illuminate(colour,pulse*awake);
}

// Tilt through the hazy stars above the hills. The sky at infinity moves
// with the sightline, the nearer dust crosses it faster. No time-driven noise.
vec3 firmament(vec2 sky,float p,vec3 cloth){
  float turn=smoothstep(.054,.67,p);
  vec2 field=spinMap(-.32+.24*turn)*sky/(1.+.69*turn);
  vec2 q=field+vec2(.71,.45);
  float drift=value(q*.92);
  float cloud=value(q*2.78+drift*.156);
  float silk=value(q*vec2(4.3,9.6)+cloud*.185);
  float vein=field.y-.09*sin(5.*field.x)-.26*(drift-.5)-.135*(cloud-.5);
  float soft=exp(-abs(vein)*6.2);
  float mist=(.21+1.41*soft)*(.33*drift+.41*cloud+.26*silk);
  float billow=smoothstep(.38,.83,cloud*.53+silk*.47);
  vec3 pigment=mix(vec3(.031,.044,.103),cloth,.36);
  pigment+=vec3(.089,.124,.207)*mist+vec3(.118,.065,.029)*billow*soft;
  pigment+=.028*(value((q+drift*.002)*13.)-.5);
  float dust=silverDust(q*59.,.788,174.)*(.14+soft);
  float white=silverDust(q*26.,.812,276.);
  vec2 nearSky=field*(1.22-.45*turn);
  vec2 part=nearSky*7.6;
  vec3 mark=saltSeed(floor(part));
  vec2 at=fract(part)-.25-mark.xy*.5;
  float star=hairLight(at,.034+.037*mark.x)*smoothstep(.77,.99,mark.z);
  vec3 spark=vec3(.62,.78,1.)*(.68*dust+.61*white)+candle*(.84*star+.23*white);
  return illuminate(pigment,spark);
}

// Engraved meridians unfurl behind the globe. Vary the inclination of the
// great circles as the camera turns over to look down at the paper chart.
vec3 meridians(vec2 v,float p,float scale){
  float turn=smoothstep(.19,.74,p);
  vec2 xy=spinMap(.34-.55*turn)*v;
  float ink=0.,nodes=0.;
  for(int i=0;i<3;i++){
    float n=float(i);
    vec2 q=spinMap(n*.81+p*(n-.75)*.47)*xy;
    float radius=scale*(.79+n*.39);
    float aspectY=.41+n*.25+.12*turn;
    vec2 ellipse=q/vec2(1.,aspectY);
    float dist=length(ellipse)-radius;
    float a=atan(ellipse.y,ellipse.x+.00001);
    float cursor=-2.42+turn*5.4-.46*n;
    float tint=pow(max(0.,cos(a-cursor)),6.);
    float grad=abs(dist)*aspectY;
    float line=rule(grad,.00021);
    float knot=abs(fract((a+.54*n)*2.864789)-.5)*radius*.349066;
    float pin=length(vec2(knot,grad));
    ink+=(.13+.46*tint)*line;
    nodes+=exp(-pin*528.)*(.56+2.21*tint);
    if(i==1){
      float mark=abs(fract(a*28.64789)-.5)*radius*.034907;
      float notch=rule(mark,.00015)*smoothstep(-.012,-.009,dist)*(1.-smoothstep(-.003,0.,dist));
      ink+=.21*rule(dist+.014,.00019)+.23*notch;
    }
  }
  return amber*ink+candle*nodes;
}

vec3 lunarFace(vec2 q,float radius){
  float z=sqrt(max(0.,1.-dot(q,q)));
  float light=dot(vec3(q,z),normalize(vec3(-.79,.49,.32)));
  float sea=value(q*.124+.035*z+vec2(.6,.38));
  float detail=smoothstep(12.,49.,radius/pixel.y);
  float dust=value(q*.34+sea*.043);
  float crater=.5+.68*(sea-.5)+.3*(dust-.5)+.23*detail*(value(q*.73+dust*.016)-.5);
  float stain=smoothstep(.38,.69,crater);
  vec3 night=vec3(.074,.103,.171)+vec3(.073,.061,.073)*crater;
  vec3 day=mix(vec3(.54,.385,.286),vec3(1.,.919,.766),.28+.72*stain);
  return mix(night,day,smoothstep(-.184,.62,light))+.085*(1.-z);
}

// Project a shell of stardust onto a logarithmic spiral. Near the limb
// it is still a pinprick. As the camera approaches, the shutter opens.
vec3 starFlight(vec2 q,float p,float size){
  float r=max(.0002,length(q));
  float angle=atan(q.y,q.x+.000001);
  float ramp=smoothstep(.116,.682,p);
  vec2 st=vec2(angle*.15915494-.11*ramp+.039*log(r),log(r)-3.26*ramp);
  float sparks=0.;
  for(int i=0;i<2;i++){
    float n=float(i);
    vec2 scale=vec2(171.+108.*n,4.2+1.7*n);
    vec2 grid=scale*(st+vec2(.014*n,-1.85*n*ramp));
    vec2 cell=floor(grid);
    vec3 k=saltSeed(vec2(mod(cell.x,scale.x),cell.y));
    vec2 f=fract(grid)-.5-(k.xy-.5)*vec2(.76,.28);
    float spread=.043+.28*gate(.14,.26,.392,.59,p)*r;
    float aa=clamp(.135*pixel.y*scale.x/r,.014,.143);
    float streak=exp(-abs(f.x)/aa-abs(f.y)/spread);
    sparks+=smoothstep(.74,.98,k.z)*streak*(.49+1.91*k.z);
  }
  float halo=abs(r-size);
  vec2 dir=q/r;
  float theta=2.99-1.48*ramp;
  vec2 sun=vec2(cos(theta),sin(theta));
  float grazing=pow(max(0.,dot(dir,sun)),9.);
  float ray=value(dir*1.37+.36*ramp);
  float flare=glint(q-sun*size,.018);
  vec3 solar=candle*(3.9*flare+grazing*(1.6*exp(-halo*34.)+exp(-halo*6.)*(.17+1.83*ray*ray)));
  solar+=vec3(.39,.64,1.)*exp(-halo*15.)*(.42+.65*ray);
  float shade=smoothstep(.81,1.05,r/size);
  return solar*gate(.127,.319,.406,.591,p)+mix(vec3(.55,.74,1.),candle,r)*sparks*shade*smoothstep(.992,1.013,r/size)*gate(.132,.294,.456,.732,p);
}

vec3 moonToBrass(vec3 old,vec3 desk){
  float p=progress;
  if(p>=.945)return desk;
  vec2 q=metric(vUv-globe.xy);
  float r=length(q),size=max(globe.z,.0001);
  float uncover=smoothstep(.533,.806,p);
  vec3 colour=desk;
  if(p<.807){
    vec2 axis=metric(vUv-moon);
    float cloud=value(axis*.79+vec2(.52,.36));
    float horizon=axis.y-.025*sin(6.*axis.x)+.082*(cloud-.5);
    float above=max(smoothstep(-.165,.03,horizon),smoothstep(-.045,.036,axis.y));
    above*=smoothstep(.0,.108,p);
    float arrival=smoothstep(.13,.349,p+.044*(cloud-.5));
    vec2 skyAxis=mix(axis,q,smoothstep(.15,.426,p));
    float rush=smoothstep(.091,.591,p);
    vec3 night=firmament(spinMap(-rush*.49)*skyAxis/(1.+rush*1.16),p,desk);
    night=mix(night,desk,study);
    float merge=above+arrival*(1.-above);
    // The departing figure falls out of the light before the desk is visible.
    old*=1.-vec3(.51,.46,.36)*arrival*(1.-study);
    colour=mix(mix(old,night,merge),desk,uncover);
    colour=moonbeam(colour,p);
    float celestial=gate(.213,.405,.53,.765,p);
    if(celestial>0.){
      float width=min(aspect*.465,.392)*(.57+.66*smoothstep(.186,.576,p));
      vec3 map=meridians(q,p,width);
      colour=illuminate(colour,map*celestial);
    }
    float rim=r-size;
    float moonlight=gate(.049,.212,.421,.602,p);
    float halo=exp(-abs(rim)*19.)*(.27+1.05*smoothstep(.105,.32,p));
    vec3 soft=vec3(.44,.59,1.)*halo*.43+candle*.17*exp(-abs(rim)*73.);
    colour=illuminate(colour,soft*moonlight);
    float moonCoverage=(1.-smoothstep(-pixel.y,pixel.y,rim))*smoothstep(.018,.169,p);
    if(moonCoverage>0.&&p<.56){
      vec3 face=lunarFace(q/size,size);
      float eclipse=smoothstep(.205,.349,p);
      vec3 penumbra=vec3(.042,.06,.12)+face*.129;
      face=mix(face,penumbra,eclipse*(1.-smoothstep(.88,.995,r/size)));
      colour=mix(colour,face,moonCoverage*(1.-study));
    }
  }
  if(p>.125&&p<.732)colour=illuminate(colour,starFlight(q,p,size));
  if(p<.195)return colour;
  vec4 brass=texture2D(foreground,vUv);
  // The metal catches the same cool sky while aloft, then warms as it lands.
  float shade=(1.-smoothstep(.539,.827,p))*(1.-study);
  brass.rgb=mix(brass.rgb,brass.rgb*vec3(.83,.90,1.)+vec3(.022,.039,.076)*brass.a,shade);
  if(study>0.&&brass.a>0.)
    brass.rgb=studyPlate(foreground,brass.rgb/max(brass.a,.001),vUv)*brass.a;
  // A raking key crosses the little sphere as its meridians pick up gold.
  // Keep solid geometry in front of the sky. The shadow is premultiplied.
  float side=dot(q,vec2(.859,-.512))/size;
  float reveal=smoothstep(.308,.534,p);
  float phaseEdge=3.45*reveal-1.715-side;
  float core=smoothstep(-.48,.49,phaseEdge);
  float rings=smoothstep(.277,.489,p-.075*clamp(side,-1.,1.));
  float coverage=mix(core,rings,smoothstep(.966,1.02,r/size));
  colour=mix(colour,brass.rgb+colour*(1.-brass.a),coverage);
  float catchLight=gate(.24,.358,.467,.562,p);
  float edge=exp(-abs(r-size)*243.);
  float hot=exp(-abs(phaseEdge)*1.6);
  float foil=exp(-abs(phaseEdge)*2.96)*brass.a;
  vec3 glimmer=candle*(.94*edge+.37*hot*exp(-r*8.)+1.7*foil);
  float flare=gate(.362,.478,.566,.799,p);
  vec2 spot=vec2(-cos(p*7.-2.82),sin(p*7.-2.82))*size;
  vec3 gilding=candle*(glint(q-spot,.012)*1.15 + brass.a*(.38*brass.g+.25)*exp(-abs(q.x-.38*q.y-1.98*p+1.09)*11.));
  return illuminate(colour,catchLight*glimmer+gilding*flare);
}
