// Light in the same display space as the canvas. Roll off the highlights
// independently so that a lit face still contains the original brushwork.
const vec3 amber=vec3(1.,.595,.205);
const vec3 candle=vec3(1.,.82,.5);
const vec3 mint=vec3(.21,1.,.655);
vec2 metric(vec2 uv){return uv*vec2(aspect,1.);}
float gate(float a,float b,float c,float d,float t){
  return smoothstep(a,b,t)*(1.-smoothstep(c,d,t));
}
vec3 illuminate(vec3 color,vec3 flux){
  return color+max(1.-color,0.)*(1.-exp(-max(flux,0.)*(1.-study)));
}
float glint(vec2 v,float size){
  vec2 q=abs(v)/size;
  return 1.8*exp(-length(q)*.86)+.74*exp(-q.x*.055-q.y*5.)
    +.51*exp(-q.y*.14-q.x*4.);
}
// Flecks suspended in the light. No time uniform: scrubbing back restores
// the same motes, even when the visitor holds the scene for a long time.
float motes(vec2 q,float p){
  float scale=min(1.,.002/pixel.y);
  return silverDust(q*33.+vec2(.6,-1.3)*p,.795,98.*scale)
    +.46*silverDust(q*65.-vec2(.66,.25)*p,.842,92.*scale);
}

// A large engraved chapter ring is projected onto the paper. Its sixty
// divisions are revealed by the moving hand, then contract onto the wrist.
vec3 dialPrint(vec3 paper,vec2 d,float r,float x,float y){
  float show=gate(.113,.252,.405,.624,phase)*(1.-study);
  if(show<=0.)return paper;
  float spread=smoothstep(.125,.541,phase);
  float radius=1.58*r+mix(.044,.42,spread)*(1.-smoothstep(.324,.635,phase));
  float len=length(d);
  float a=atan(d.y,d.x+.00001);
  float ring=len-radius;
  float theta=a*9.54929659;
  float longTick=1.-step(.45,abs(mod(theta+2.5,5.)-2.5));
  float phaseMark=abs(fract(theta+.5)-.5)*.10472*len;
  float tick=rule(phaseMark,.00078+.00074*longTick)*
    smoothstep(-.023-.029*longTick,-.019-.029*longTick,ring)*(1.-smoothstep(-.006,-.003,ring));
  float circles=.81*rule(ring,.00084)+.45*rule(ring-.009,.00035)+.35*rule(ring+.057,.00044);
  float small=.54*rule(len-radius*.73,.00051);
  float spokes=rule(abs(fract(theta*.2+.5)-.5)*.5236*len,.00032)
    *smoothstep(1.42*r,1.88*r,len)*(1.-smoothstep(-.073,-.064,ring));
  float diamond=rule(abs(ring-.024)+abs(fract(theta*.2+.5)-.5)*.5236*len,.006);
  float ink=clamp(tick+circles+small+.43*spokes+.9*diamond,0.,1.);
  float trailing=atan(y,x+.00001);
  float light=exp(-abs(trailing-.24)*1.8);
  float catching=exp(-abs(ring)*44.);
  float flare=glint(vec2(ring,trailing*radius),.007);
  float reveal=smoothstep(-.115,.035,spread*1.43-.48+.44*cos(trailing-1.18));
  float lit=show*reveal;
  float depth=smoothstep(1.24*r,1.68*r,len);
  paper*=1.-show*depth*(.225+.13*smoothstep(-.022,.065,ring));
  paper*=1.-lit*ink*.44*(1.-light);
  vec3 foil=amber*((.19+2.7*light)*ink+.76*light*catching);
  foil+=candle*(2.3*flare+catching*motes(d,spread)*(.46+light));
  return illuminate(paper,foil*lit);
}

// The highlight belongs to the actual second hand, including after the
// watch is turned with a pointer. Use the coordinates of the projected pivot.
vec3 clockSweep(vec3 paper,vec2 uv){
  float power=gate(.042,.133,.31,.427,phase);
  if(phase<=.042 || phase>=.624 || study>=1.)return paper;
  vec2 arm=metric(secondTip-focus);
  float r=max(length(arm),.01);
  vec2 a=arm/r;
  vec2 d=metric(uv-focus);
  float len=length(d);
  float x=dot(d,a), y=dot(d,vec2(-a.y,a.x));
  paper=dialPrint(paper,d,r,x,y);
  if(power<=0.)return paper;
  float wake=exp(-abs(y-.115*x)/(r*.11+.17*len))*smoothstep(0.,r,x);
  float sweep=wake*exp(-len*2.9);
  float line=exp(-abs(y)*225.)*smoothstep(0.,r,x)*exp(-len*4.);
  float angle=atan(y,x+.00001);
  float arc=smoothstep(-.06,.08,angle)*(1.-smoothstep(.09,1.82,angle));
  float rim=exp(-abs(len-1.29*r)*210.)*(wake+.86*arc);
  float spark=glint(d-arm,.009);
  return illuminate(paper,power*(amber*(.72*sweep+1.56*line+1.68*rim)
    +candle*(3.3*spark+1.6*sweep*motes(d,phase))));
}

// A wave starts at the moving glass on contact. Its bright sector points
// along the path that the sixteen marks take towards the screen bookmark.
vec3 dialLight(vec3 color){
  float tap=gate(.255,.309,.347,.436,phase);
  float tail=gate(.293,.392,.467,.665,phase);
  if(tap+tail<=0.)return color;
  vec2 q=metric(vUv-dial.xy);
  float r=max(dial.z,.008), d=length(q);
  float t=smoothstep(.3,.669,phase);
  float wave=r*(1.+4.9*t)+.145*t;
  float diff=abs(d-wave);
  float dir=max(0.,dot(q,vec2(.83,.558))/(d+.0001));
  float flash=glint(q-vec2(.72,-.06)*r,.32*r);
  float halo=exp(-d/(r*2.4));
  float veil=exp(-diff/(.012+.048*t));
  float rim=exp(-diff/(.0013+.006*t))*(.12+.88*dir);
  float dust=motes(q,t)*veil*(.28+dir);
  float reach=1.-smoothstep(.103,.234,q.y);
  // The bevel flashes at contact, then the wave grazes the knuckles.
  // Its divisions echo the sixteen marks that leave the watch on the DOM.
  float angle=atan(q.y,q.x+.00001);
  float units=abs(fract((angle-.34*t)*2.546479+.5)-.5)*d*.392699;
  float scale=rule(units,.00076)*smoothstep(-.021,-.016,d-wave)*(1.-smoothstep(-.004,.001,d-wave));
  float ridge=exp(-diff*535.)+.49*exp(-abs(d-wave*.81)*366.);
  float response=(.14+.86*smoothstep(.23,.68,lightness(color)));
  float spark=glint(q-wave*vec2(cos(.71-.3*t),sin(.71-.3*t)),.0036);
  vec3 trace=vec3(.52,1.,.87)*tail*reach*(.29+.71*dir)*
    (ridge*.84+scale*.94+veil*response*.51+spark);
  float isolate=gate(.17,.299,.357,.58,phase)*(1.-study);
  color*=1.-.22*isolate*smoothstep(.06,.37,d);
  vec3 flux=tap*(vec3(.62,1.,.79)*flash*.84+mint*(.83*halo))
    +tail*mint*(.48*halo+reach*(.19*veil+.42*rim+1.48*dust));
  return illuminate(color,flux+trace);
}
