uniform sampler2D under,erase,armMask;
uniform float epoch,touch,sunset,tide,advance,armAngle;
uniform vec2 palm,pivot;
uniform vec3 flutter;
const vec2 board=vec2(1672.,941.);
float hatch(vec2 q){return fract(52.982*fract(dot(q,vec2(.06711,.00584))));}
vec3 lid(vec3 pigment,vec2 p,vec2 a,vec2 b,float amount,sampler2D art){
  if(amount<.001||p.x<a.x||p.x>b.x)return pigment;
  float s=(p.x-a.x)/(b.x-a.x);
  float curve=s*(1.-s)*4.;
  float chord=mix(a.y,b.y,s);
  float roof=chord-4.*curve;
  float fold=mix(roof,chord+mix(5.,9.,smoothstep(17.,40.,b.x-a.x))*curve,amount);
  if(p.y<roof-4.||p.y>fold+2.)return pigment;
  float v=clamp((p.y-roof)/13.,0.,1.);
  vec3 skin=texture2D(art,vec2(p.x/board.x,1.-(roof-8.+v*5.)/board.y)).rgb;
  skin*=1.-.19*v*v;
  float line=(1.-smoothstep(.05,2.6,abs(p.y-fold)))*(.61+.24*curve);
  return mix(pigment,mix(skin,skin*vec3(.29,.23,.22),line),
    smoothstep(roof-4.,roof,p.y)*(1.-smoothstep(fold+.2,fold+2.,p.y))*smoothstep(.0,.41,curve)*amount);
}
vec2 armEdges(vec2 p){
  vec2 q=(p-vec2(576.,330.))/512.;
  // Fade only after both layers have reached the stationary elbow.
  return textureLod(armMask,vec2(q.x,1.-q.y),0.).rg*(1.-smoothstep(1680.,1710.,p.x+p.y));
}
float armOpacity(vec2 uv){
  return armEdges((uv-vec2(0.,1.))*vec2(board.x,-board.y)).g;
}
vec3 doublet(vec3 base,vec2 p,sampler2D art){
  // Follow the vertical grain below the fist. At the knuckles use the
  // darker fold inside the braid, so the gold thread never repeats.
  vec2 cloth=p+mix(vec2(0.,36.),vec2(-30.,16.),smoothstep(710.,785.,p.x));
  vec2 crease=vec2(635.+(p.x-610.)*.55,552.+(p.y-416.)*.72);
  vec3 velvet=texture2D(art,vec2(cloth.x/board.x,1.-cloth.y/board.y)).rgb;
  vec3 fold=texture2D(art,vec2(crease.x/board.x,1.-crease.y/board.y)).rgb;
  velvet=mix(velvet,fold,(1.-smoothstep(483.,505.,p.y))*(1.-smoothstep(640.,701.,p.x)));
  float overlap=1.-smoothstep(1625.,1680.,p.x+p.y);
  float edge=armEdges(p).r;
  // The leading edge covers the tunic. Only the trailing edge reveals it.
  float trailing=max(1.-smoothstep(636.,650.,p.x),smoothstep(-10.,10.,p.y-(.61*p.x+14.)));
  base=mix(base,velvet,overlap*trailing*smoothstep(.03,.94,edge));
  // The contact shadow follows the fist instead of outlining its rest pose.
  vec2 arc=vec2(p.y-pivot.y,pivot.x-p.x);
  float shadow=armEdges(p-arc*armAngle-vec2(4.,7.)).r;
  return base*(1.-.32*overlap*shadow);
}
vec3 oil(vec3 base,vec2 uv,bool hand,bool watch,sampler2D art){
  vec2 p=(uv-vec2(0.,1.))*vec2(board.x,-board.y);
  vec2 dial=p-vec2(846.,503.);
  float r=length(dial);
  if(!hand) {
    if(!watch && p.x>576. && p.x<1088. && p.y>330. && p.y<842.)
      base=doublet(base,p,art);
    if(p.x>885.&&p.x<1400.&&p.y>420.&&p.y<805.) {
      float m=texture2D(erase,uv).g;
      base=mix(base,texture2D(under,uv).rgb,m);
      vec2 shadow=p-palm-vec2(4.,9.);
      base*=1.-.292*texture2D(erase,vec2(shadow.x/board.x,1.-shadow.y/board.y)).g;
    }
    if(p.y<290.){
      base=lid(base,p,vec2(485.,222.),vec2(533.,239.),flutter.x,art);
      base=lid(base,p,vec2(560.,264.),vec2(582.,278.),flutter.x,art);
      base=lid(base,p,vec2(776.,207.),vec2(828.,193.),flutter.y,art);
      base=lid(base,p,vec2(878.,177.),vec2(919.,160.),flutter.y,art);
      base=lid(base,p,vec2(1185.,257.),vec2(1227.,246.),flutter.z,art);
    }
    if(watch && r<29.) {
      // The lit arc finishes at eleven of sixteen graduations on the bookmark.
      float phase=fract(atan(dial.x,-dial.y)/6.283185+.135);
      float segment=smoothstep(.09,.4,fract(phase*16.))*(1.-smoothstep(.91,.99,fract(phase*16.)));
      vec3 face=vec3(.042,.06,.054)+.055*smoothstep(.1,1.,-dial.y/20.);
      vec3 mint=mix(vec3(.18,.24,.20),vec3(.47,1.,.72),1.-smoothstep(.0,.009,phase-mix(.31,.6875,advance)));
      face=mix(face,mint*mix(1.,segment,advance),1.-smoothstep(1.55,2.9,abs(r-19.9)));
      face+=vec3(.26,.48,.32)*smoothstep(.79,1.,touch)*exp(-r*r*.014);
      base=mix(base,face,1.-smoothstep(23.,27.,r));
    }
    if(abs(p.x-521.)<33.&&p.y>647.&&p.y<817.) {
      float d=p.y-720.;
      float noise=hatch(floor(p*1.2+vec2(0.,epoch*(tide*2.-1.)*126.)));
      float amount=smoothstep(0.,1.,tide);
      float x=abs(p.x-520.5);
      float width=clamp(-d*.76,0.,31.);
      float slope=smoothstep(-42.-amount*15.,-37.-amount*15.,d-.003*x*x);
      float cap=slope*(1.-smoothstep(width-1.,width+2.,x))*(1.-smoothstep(-6.,0.,d));
      base=mix(base,vec3(.84,.62,.31)*(.8+.4*noise),cap*amount*.86);
      float stream=(1.-smoothstep(.5,1.68,x))*step(0.,d)*step(d,63.);
      base+=vec3(.59,.43,.19)*stream*(.18+.82*noise);
    }
  }
  // Late light through the mullion; touching the sandglass reverses the
  // flow and carries the sunset palette back to the cooler morning.
  float stripe=p.x+.54*p.y+48.*sin(p.y*.002)-mix(1500.,190.,sunset);
  float highlight=exp(-abs(stripe)/142.);
  vec3 morning=base*vec3(.69,.88,1.09)+vec3(.016,.035,.065);
  base=mix(base,morning,tide*.91);
  base*=1.-.26*sunset*smoothstep(-270.,555.,stripe);
  base+=base*vec3(.28,.202,.095)*highlight*sin(3.14159*sunset);
  if(hand)base+=vec3(.03,.14,.115)*touch*exp(-length(p-vec2(922.,502.))*.039);
  else base+=vec3(.016,.073,.048)*touch*exp(-r*.011);
  return base;
}
