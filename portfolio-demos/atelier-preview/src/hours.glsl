// The dial turns once above the desk. The light moves through the gilding
// in the portrait while the centre remains hidden by the approaching watch.
vec3 watchToWrist(vec3 before,vec3 after){
  float p=progress;
  vec2 q=metric(vUv-dial.xy);
  float dist=length(q);
  float extent=length(metric(max(dial.xy,1.-dial.xy)));
  vec2 d=metric(vUv-focus);
  float r=max(.006,dial.z);
  float rim=length(d)-r;
  vec4 watch=texture2D(foreground,vUv);
  if(study>0.&&watch.a>0.)
    watch.rgb=studyPlate(foreground,watch.rgb/max(watch.a,.001),vUv)*watch.a;

  // First evening falls on the parchment, then the faces take the light.
  // Sample pigment and gold thread, not a row of fixed vertical panels.
  float grain=value(metric(vUv)*1.93+vec2(.04*p,0.))-.5;
  float gilt=smoothstep(.12,.81,lightness(after));
  float contour=dist/extent+.109*grain+.166*gilt;
  float dusk=smoothstep(.021,.442,p);
  float into=1.-smoothstep(.137,.812,p);
  float show=smoothstep(-.205,.209,contour-1.24*into+.139)*smoothstep(.148,.372,p);
  float over=1.-smoothstep(.432,.65,p);
  float under=1.-smoothstep(1.03*r,3.01*r,dist);
  show*=1.-over*under;
  show=mix(show,1.,smoothstep(.626,.774,p));
  float penumbra=exp(-length(d)*7.)*gate(.082,.331,.432,.69,p);
  vec3 evening=mix(before,before*vec3(.291,.202,.159),dusk*(1.-study));
  vec3 room=after*(1.-(1.-study)*(.40*into+.46*penumbra));
  vec3 pigment=mix(evening,room,show);
  float rays=exp(-abs(contour-1.24*into+.139)*5.1);
  float gold=gate(.172,.38,.538,.732,p)*rays;
  pigment=illuminate(pigment,amber*gold*(.18+.49*gilt+.62*motes(q,p)));

  // Allow a glint to take the ivory dial into the dark watch glass only
  // after both pivots meet. The rest of the scene stays in focus.
  float seated=smoothstep(.65,.792,p);
  vec3 color=pigment+(watch.rgb-pigment*watch.a)*(1.-seated);
  color=clockSweep(color,vUv);
  float catchLight=gate(.592,.688,.71,.836,p);
  float point=glint(d-r*vec2(.61,.72),.49*r);
  float halo=exp(-length(d)/(2.21*r));
  float edge=exp(-abs(rim)*4./r);
  vec3 match=mix(candle,vec3(.52,1.,.84),smoothstep(.67,.82,p));
  return illuminate(color,match*catchLight*(.63*halo+.52*edge+1.09*point));
}

// The last glow leaves the hand with the graduated marks. Darkness gathers
// in the room first, preserving the watch, then settles into green velvet.
vec3 nightfall(vec3 before,vec3 after){
  float p=progress;
  before=dialLight(before);
  vec2 q=metric(vUv-dial.xy);
  float r=length(q);
  float reach=max(.4,length(metric(max(dial.xy,1.-dial.xy))));
  float den=value(q*1.31+vec2(.09*p,-.086*p));
  float stain=value(q*3.41+.18*den);
  float edge=r/reach+.115*(den-.5)+.054*(stain-.5);
  float dark=smoothstep(.0,.36,p+.14*edge)*smoothstep(.0,.11,p);
  float hide=smoothstep(.154,.636,p+.29*edge)*smoothstep(.035,.231,p);
  float clear=smoothstep(.152,.792,p+.139*edge);
  vec3 velvet=vec3(.018,.046,.04)*(.86+.32*den);
  vec3 dim=before*mix(vec3(1.),vec3(.197,.28,.284),dark);
  vec3 room=mix(dim,velvet,hide);
  vec3 c=mix(room,after,clear);
  c=mix(c,mix(before,after,smoothstep(.11,.653,p+.14*edge)),study);
  // Light slips across the texture like a reflection in watch glass.
  float beam=q.y-.53*q.x+.53*q.x*q.x;
  float halfWidth=.035+.146*smoothstep(.04,.46,p);
  float f=beam/halfWidth;
  float gleam=exp(-f*f)*exp(-r*3.5);
  float tip=.031+1.03*smoothstep(.02,.649,p);
  float soft=exp(-abs(r-tip)*9.)*(.39+.61*den);
  float tail=exp(-r*6.);
  float sparkle=motes(q,p)*soft;
  vec3 light=mint*(.15*soft+.38*tail+.26*gleam)*(.45+.81*stain);
  light+=vec3(.64,1.,.85)*sparkle*(1.48*gleam+.88);
  return illuminate(c,light*gate(.0,.166,.238,.586,p));
}
