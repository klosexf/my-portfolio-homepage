// Silver emulsion. A developed print carries its own image beyond the
// paper. The wave is a border between exposures, never a drawn iris.
uniform vec4 printAxis;
uniform vec2 paperCorner;
uniform vec2 developmentOrigin;
uniform float developmentScale;

vec3 saltSeed(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.xxy+a.yzz)*a.zyx);
}
// Unequal grains: small glints concentrate along the lifted pigment.
float silverDust(vec2 q,float rarity,float radius){
  vec3 seed=saltSeed(floor(q));
  vec2 x=fract(q)-(.18+.64*seed.xy);
  float r=dot(x,x);
  float light=exp(-r*radius)+.27*exp(-r*radius*.15);
  return light*smoothstep(rarity,1.,seed.z);
}
float hairLight(vec2 p,float size){
  vec2 xy=abs(p)/size;
  float flare=exp(-length(xy)*2.2);
  return flare+.83*exp(-min(xy.x,xy.y)*28.-max(xy.x,xy.y)*.46);
}
// Ink relief uses the actual painted forms of the moving actor and of
// the emerging portrait. The fine stroke stays close to a device pixel.
float silverEdge(sampler2D tex,vec2 uv,vec3 col,vec2 stepSize){
  float line=fwidth(lightness(col));
  vec3 gx=texture2D(tex,uv+vec2(stepSize.x,0.)).rgb-texture2D(tex,uv-vec2(stepSize.x,0.)).rgb;
  vec3 gy=texture2D(tex,uv+vec2(0.,stepSize.y)).rgb-texture2D(tex,uv-vec2(0.,stepSize.y)).rgb;
  float ridge=length(vec2(lightness(gx),lightness(gy)));
  return 1.-exp(-max(0.,line*4.2+ridge*1.7-.042));
}

vec3 exposePrint(vec3 ink){
  float p=progress;
  if(p<=.351||(study>=.9999&&p<.552))return ink;
  vec3 manuscript=ink;
  vec2 aspectScale=vec2(aspect,1.);
  vec2 pos=(vUv-printAxis.xy)*aspectScale;
  vec2 upper=(vUv-paperCorner)*aspectScale;
  float unit=clamp(printAxis.z,.032,.117);
  float contact=smoothstep(.356,.389,p)*(1.-smoothstep(.391,.459,p));
  float dark=smoothstep(.474,.61,p);
  float turn=smoothstep(.486,.704,p);
  float recede=smoothstep(.594,.815,p);
  vec3 ivory=vec3(1.,.957,.861);
  vec3 honey=vec3(1.,.786,.52);
  vec3 cold=vec3(.73,.85,.96);
  vec3 night=vec3(.016,.034,.048);
  float stock=1.-texture2D(outgoing,vUv).a;

  float tooth=value(vUv/pixel/236.);
  float fine=fract(dot(saltSeed(floor(vUv/pixel)),vec3(9.7,5.1,3.7)));
  // From the gripping finger out along two diagonals, like developer
  // spreading across absorbent paper. Only the emulsion rotates.
  vec2 q=pos-(paperCorner-printAxis.xy)*aspectScale*(1.-smoothstep(.478,.59,p));
  float d=length(q);
  float phi=turn*1.05-d*1.12;
  vec2 flow=mat2(cos(phi),-sin(phi),sin(phi),cos(phi))*q;
  float bloom=value(flow*.63+vec2(.23,.17));
  float pool=value(.16*bloom+flow*2.25);
  float fibre=value(vec2(5.7,9.1)*q+.062*pool);
  float mottling=(bloom-.5)*.27+(pool-.5)*.131+(fibre-.5)*.081+(tooth-.5)*.042;
  // A pair of unequal, swept brush marks opens along the path of
  // the swallow. Long bristles lead, then the wet edges run together.
  vec2 wing=mat2(.94,.342,-.342,.94)*q;
  float arch=wing.y+.045*sin(wing.x*6.)+.08*wing.x;
  vec2 brush=vec2(wing.x,arch);
  float nap=value(brush*vec2(2.7,14.)+.087*pool);
  float sail=length(brush*vec2(.69,1.29));
  float cut=mix(sail,d,.16+.83*smoothstep(.56,.72,p));
  float distanceToPrint=cut+(.72*mottling+.04*(nap-.5))*smoothstep(.017,.171,d);
  float reach=mix(.74,1.18,smoothstep(.56,2.1,aspect));
  float wave=reach*smoothstep(.487,.749,p);
  float edge=wave-distanceToPrint;
  float aa=clamp(fwidth(edge),.001,.013);
  float lift=smoothstep(-.024-aa,.044+aa,edge)*smoothstep(.482,.53,p);
  float steps=smoothstep(.485,.538,p)*(1.-smoothstep(.595,.731,p));
  float seam=exp(-abs(edge)*52.);
  float scattered=exp(-abs(edge)*11.);
  float silver=silverEdge(outgoing,vUv,ink,pixel*1.02);
  float luminosity=lightness(ink);
  float skin=smoothstep(.025,.15,ink.r-ink.g)*(1.-smoothstep(.71,.86,ink.g));
  float steel=1.-.74*skin;
  vec3 dry=mix(ink,vec3(luminosity)*vec3(1.,1.01,1.09),.51*steel);
  vec3 sketch=night+dry*(.38+.27*skin)+ivory*silver*(.55+.44*tooth)*steel;
  vec3 scene=mix(ink,sketch,dark);
  // Restrained spill across the fingers, followed by one travelling
  // pinpoint on the paper corner. Preserve the face inside the print.
  vec2 glint=upper/unit;
  float tilt=printAxis.w;
  vec2 glintAxis=mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*glint;
  float spark=hairLight(glintAxis,.264);
  float glow=exp(-length(glint)*1.68);
  scene+=contact*(ivory*(spark*1.91+glow*.59)+honey*glow*(.24+silver));
  vec2 grains=mix(pos,flow,.33)/(1.+turn*.19);
  float mist=silverDust(grains*167.,.39,27.)+.46*silverDust(grains*336.,.71,16.);
  float flake=silverDust(grains*69.,.856,68.);
  float drifts=smoothstep(.34,.81,pool*.65+bloom*.35);
  float stars=mist*(.19+.77*drifts)+1.56*flake;
  // Sparse four-point diffraction highlights in a separate, slower layer.
  vec2 st=pos*(9.9-3.1*turn)+vec2(.35,.46);
  vec3 star=saltSeed(floor(st));
  vec2 flarePos=fract(st)-.27-.46*star.xy;
  float size=mix(.036,.083,star.y);
  float point=hairLight(flarePos,size)*smoothstep(.655,.941,star.z);
  point*=1.-smoothstep(.11,.27,length(flarePos));
  float bright=silverDust((pos+.068*flow)*54.,.86,69.);
  float current=smoothstep(.25,.8,pool+.24*bloom-.22*tooth);
  vec3 ground=night+vec3(.03,.07,.086)*drifts;
  ground+=cold*(.026*tooth+stars*(.18+.54*drifts));
  ground+=ivory*(.089*current*drifts+1.35*bright*(.17+current)+point*2.08);
  float erase=max(lift,smoothstep(.646,.728,p));
  // Preserve a trace of the reaching hands across the fading margin.
  // The reflected edge recedes with the arc, ahead of the new portrait.
  float trace=smoothstep(.0,.048,edge)*(1.-smoothstep(.05,.214,edge));
  trace*=skin*(1.-stock)*(1.-smoothstep(.574,.678,p));
  scene=mix(scene,ground,erase*(1.-.44*trace));
  scene+=trace*silver*ivory*.76;
  // The silver edge is fragmented by the pigment. It is conditional on
  // local light, so sky, velvet and white silk react differently.
  float flakes=steps*(1.08*seam+.35*scattered);
  float brittle=smoothstep(.43,.82,.43*tooth+.57*fine);
  float ribs=pow(max(0.,1.-abs(edge)/(.003+aa*1.4)),2.);
  scene+=ivory*steps*(ribs*(.13+.49*brittle+silver*.7)+.24*scattered*silver);
  float gilt=smoothstep(-.25,.37,wing.x+.48*(nap-.5));
  vec3 metal=mix(cold,mix(ivory,honey,.71),gilt);
  scene+=metal*flakes*(.112+.61*brittle*seam+1.62*stars+silver*.8+point);
  // Threads of warm ink break up along the brush, not a second outline.
  float thread=pow(smoothstep(.46,.94,nap),3.);
  scene+=honey*steps*thread*exp(-abs(edge-.026)*21.)*(.31+.62*fine);
  // Draw the unexposed instant print above the developing sky.
  vec3 printColor=ink*(1.-.07*dark);
  printColor+=contact*ivory*(.83*spark+.28*glow);
  float hold=1.-smoothstep(.564,.597,p+.079*mottling);
  float atHand=exp(-length(glint)*1.24)*smoothstep(.486,.531,p);
  scene=mix(scene,ink,atHand*hold*(1.-stock));
  scene=mix(scene,printColor,stock*hold);
  if(p>.552){
    vec2 dest=vUv;
    dest.y=1.-(1.-dest.y)/screen;
    vec2 uv=dest/developmentScale+developmentOrigin;
    vec2 safe=clamp(uv,pixel*.5,1.-pixel*.5);
    vec3 fresh=texture2D(incoming,safe).rgb;
    float inkLine=silverEdge(incoming,safe,fresh,pixel*1.15);
    if(screen<.999)fresh=mix(vec3(.039,.094,.114),fresh,smoothstep(.0,.164,uv.y));
    vec2 border=min(uv,1.-uv);
    float room=min(border.x,border.y);
    float develop=smoothstep(.555,.754,p);
    float tint=1.-smoothstep(.612,.802,p);
    float local=mix(length(pos*vec2(.96,1.06)),sail,.46*(1.-smoothstep(.61,.73,p)));
    float reveal=develop*.98*reach-local+.089-.94*mottling;
    float full=smoothstep(.766,.835,p);
    float gate=smoothstep(-.031,.057,reveal)*smoothstep(.011,.165,room+.63*mottling);
    float imageMask=mix(gate,1.,full)*smoothstep(.555,.581,p);
    // In the sketch view the paper opens directly into the drawing.
    // Finish the projection at the same crop as the normal painting.
    if(study>0.){
      vec3 detail=studyPlate(incoming,texture2D(incoming,safe).rgb,safe);
      if(screen<.999)detail=mix(mix(vec3(.039,.094,.114),vec3(.13,.086,.055),study),detail,smoothstep(.0,.164,uv.y));
      float feather=smoothstep(-.076,.051,reveal+.04)*smoothstep(.0,.081,room);
      manuscript=mix(ink,detail,mix(feather,1.,full)*smoothstep(.56,.631,p));
    }
    float tone=lightness(fresh);
    float red=smoothstep(.158,.47,fresh.r-fresh.g)*smoothstep(.06,.21,fresh.r-fresh.b);
    vec3 proof=night+.43*mix(vec3(tone)*cold,fresh,.32)+ivory*inkLine*.93;
    float developed=smoothstep(.005,.265,reveal+.041*(pool-.5));
    // Use only the developing image here. Sampling the old print's
    // skin mask would leave a rectangular seam over the new image.
    float warm=smoothstep(.03,.18,fresh.r-fresh.g);
    float silvering=tint*(1.-.91*developed)*(1.-.61*red)*(1.-.71*warm);
    vec3 formed=mix(fresh,proof,silvering);
    float rim=exp(-abs(reveal)*27.)*tint;
    formed+=ivory*rim*(.92*stars+.63*inkLine*brittle);
    float fringe=exp(-abs(reveal)*17.)*smoothstep(.571,.66,p)*(1.-smoothstep(.668,.769,p));
    scene+=ivory*fringe*(.27*tooth+stars+.2*inkLine*smoothstep(.0,.03,room));
    scene=mix(scene,formed,imageMask);
  }
  // A gentle shoulder on speculars only. Never wash the whole frame.
  vec3 hot=max(scene-.84,vec3(0.));
  vec3 mapped=min(scene,vec3(.84))+.16*(1.-exp(-hot/.16));
  return mix(manuscript,mix(scene,mapped,max(contact,dark)*(1.-recede)),1.-study);
}
