// Rectangles are in the bottom-left coordinate system of the final stage.
uniform sampler2D planMap,glassMap;
uniform vec4 setBox, deskBox;
uniform vec2 keySun,bud;
uniform float clock31,hearing,daylight,level;
uniform vec3 soundDisk;
uniform sampler2D skyPlate;
uniform vec2 horizon;
uniform vec4 passage,playback;
uniform float voiceLevels[60];
uniform vec2 cue;
uniform float survey;

// A gilt elevation traced by the seated surveyor. The maquette is
// projected at exactly the same pitch and spring line as the first bay.
vec3 maquette(vec2 water,float amount,float span){
  float stepSize=.085*span;
  vec2 v=water/stepSize;
  float x=abs(fract(v.x)-.5);
  float y=v.y-.785;
  float circle=length(vec2(.5-x,max(y,0.)));
  float tip=2.01-4.02*amount;
  float enter=smoothstep(-.22,.22,v.x-tip)*smoothstep(.0,.13,amount);
  float edge=1.-smoothstep(1.56,1.61,abs(v.x));
  float limit=edge*gate(-1.366,-1.33,.626,.7,y);
  float arch=rule((circle-.435)*stepSize,.00056)+.76*rule((circle-.501)*stepSize,.00028);
  float joint=1.-smoothstep(.102,.12,x);
  float ledge=joint*(rule((abs(y)-.036)*stepSize,.0006)+rule((y+1.194)*stepSize,.00057));
  ledge+=rule((y+1.307)*stepSize,.00065)+rule((y-.516)*stepSize,.00066)+.58*rule((y-.62)*stepSize,.00045);
  float columns=rule((x-.06)*stepSize,.00042)*(1.-smoothstep(-.16,.0,y))+.21*rule(x*stepSize,.00032);
  float design=arch+.58*columns+ledge;
  float star=glint(water-stepSize*vec2(clamp(tip,-1.52,1.52),1.40),.0027);
  return candle*(limit*enter*(design*.94+.04)+.57*star*gate(0.,.27,.68,1.,amount));
}

vec3 canal(vec3 art,float action){
  vec2 d=metric(vUv-keySun);
  float pulse=gate(.0,.061,.09,.16,action)+hearing*(.19+.64*level);
  vec2 e=metric(vUv-bud)/max(.29,screen);
  float r=length(e);
  float arcs=pow(.5+.5*cos(r*232.-action*39.-hearing*clock31*5.),9.);
  // Let the warm earbud highlight answer the visor. Only actual
  // playback emits sound arcs, falling off into the shadow of the hair.
  float beam=hearing*(.21+.65*level)*arcs*exp(-r*27.)*smoothstep(.005,.021,r)
    *smoothstep(-.01,.04,e.x+.38*e.y);
  float sun=.082+.24*gate(.12,.27,.353,.42,action);
  float sketchBays=max(survey,smoothstep(.014,.17,action));
  vec2 hand=metric(vUv-cue)/max(.23,screen);
  vec2 pool=d/max(.23,screen);
  float ripples=value(pool*vec2(4.,47.)+vec2(.062,.29)*clock31);
  float shimmer=exp(-abs(pool.x+.004*cos(pool.y*127.))*45.)*gate(-.35,-.27,-.105,-.065,pool.y);
  vec3 lit=maquette(d,sketchBays,screen)+amber*sun*(.19*exp(-length(d)*7.)+glint(d,.006));
  lit+=candle*(shimmer*1.4*smoothstep(.52,.81,ripples)
      +glint(hand,.0035)*(1.-smoothstep(.127,.21,action))*(.14+.58*sketchBays+.11*cos(clock31*2.)))
      +amber*motes(pool,clock31*.094)*.24*exp(-length(pool)*3.);
  lit+=vec3(1.,.86,.64)*(.37*pulse*glint(e,.003)+.42*beam);
  // A pool of light inside the elliptical top. Only the existing
  // pigment catches the voice, with no ring floating over the mesh.
  vec2 disk=metric(vUv-soundDisk.xy)/max(.0001,soundDisk.z*aspect);
  float iris=length(disk*vec2(1.,4.85));
  float voice=hearing*(.16+.84*level);
  vec3 enamel=mix(vec3(.20,.53,.84),vec3(.83,.46,.19),.45+.27*sin(clock31*2.8+disk.x*3.));
  lit+=vec3(.082,.181,.253)*exp(-4.*iris*iris)*(.79+.20*sin(clock31*1.84));
  lit+=enamel*voice*(.64*exp(-iris*iris*1.4)+.041*exp(-length(disk)*.83));
  float early=gate(.095,.342,.465,.615,action);
  lit+=candle*glint(pool,.008)*gate(.28,.352,.392,.484,action);
  float vignette=1.-smoothstep(.0,.56,length(pool));
  vec3 pigment=art*(1.-early*(.26-.21*vignette));
  vec3 outputColor=illuminate(pigment,lit);
  return outputColor;
}
// Dry grains fall from the waist of the hourglass. Their light pools on the
// water. Broad distances are measured in screen heights, even when reversing.
vec3 sandToDusk(vec3 a,vec3 b) {
  float p=progress;
  float u=smoothstep(.0,.66,p);
  vec2 pt=mix(focus,keySun,u);
  pt.y-=.149*sin(u*3.14159);
  vec2 d=metric(vUv-pt);
  float wash=smoothstep(.075,1.,p);
  vec2 farthest=max(pt,1.-pt);
  float field=length(d*vec2(.87,1.23))/length(metric(farthest)*vec2(.87,1.23));
  float dust=value(vUv*vec2(aspect,1.)*3.+p*.086)-.5;
  float edge=1.47*wash-.20-field+.107*dust;
  float w=gate(0.,.18,.71,1.,p);
  float haze=exp(-abs(edge)*9.)*w;
  float grain=motes(metric(vUv)*.94+vec2(0.,p*p*.15),p);
  // A thin parabolic train from the brass waist to the setting sun.
  vec2 ray=metric(keySun-focus);
  vec2 pos=metric(vUv-focus);
  float x=clamp(dot(pos,ray)/max(.0001,dot(ray,ray)),0.,1.);
  for(int i=0;i<2;i++) {
    vec2 tangent=ray-vec2(0.,.468*cos(3.14159*x));
    vec2 error=pos-ray*x+vec2(0.,.149*sin(x*3.14159));
    x=clamp(x+dot(tangent,error)/max(.001,dot(tangent,tangent)),0.,1.);
  }
  vec2 residue=pos-ray*x+vec2(0.,.149*sin(3.14159*x));
  float stream=exp(-length(residue)*31.)*exp(-abs(x-u)*5.);
  float fragments=motes(vec2(x-u*.79,residue.y)*1.12,p);
  float sun=exp(-length(d)*13.)+glint(d,.005);
  vec3 color=mix(a,b,smoothstep(-.182,.187,edge));
  vec3 rays=amber*(.32*haze+.69*sun*w)+candle*grain*(.29*haze+w*exp(-length(d)*6.)*1.7);
  rays+=candle*w*stream*(.16+1.55*grain+2.9*fragments+.61*exp(-length(residue)*110.));
  return illuminate(color,rays);
}
// crossing

// Perspective coordinates on the depicted glass. The near edge is
// taller than the far one. Preserve the oil paint at every point.
vec2 glassUv(vec2 xy){
  float h=mix(.609,1.,xy.x);
  return vec2(xy.x,xy.y-.093*(1.-xy.x))/max(.002,h);
}
vec3 diagram(vec2 uv){
  vec3 paint=texture2D(glassMap,uv).rgb;
  float tone=lightness(paint);
  return mix(paint,mix(vec3(.22,.108,.042),vec3(1.,.929,.737),1.-tone),study*(1.-smoothstep(.26,.82,progress)*step(9.5,chapter)));
}
vec3 hall(vec3 room,vec4 box){
  vec2 xy=(vUv-box.xy)/box.zw;
  vec2 st=glassUv(xy);
  vec2 d=metric(vUv-keySun);
  float action=step(9.5,chapter)*phase;
  float rake=gate(.08,.27,.52,.87,action);
  float line=abs(d.y-(.738+.052*sin(clock31*.71)+.155*rake)*d.x);
  float shaft=exp(-line*28.)+.32*exp(-abs(line-.082)*53.);
  float tint=1.-smoothstep(.19,1.,length(d));
  float transmit=tint*shaft*(.079+.25*rake)*smoothstep(.10,.52,lightness(room));
  vec2 tip=metric(vUv-cue);
  float spark=.32+.22*cos(2.*clock31)+.94*gate(.22,.315,.366,.476,action);
  float mote=motes(d,clock31*.078)*shaft*tint;
  room=illuminate(room,candle*(transmit+.5*mote+spark*glint(tip,.0029)));
  // A glancing ray crosses the gap from the finger to the first keystone.
  float measure=smoothstep(.27,.455,action);
  vec2 towards=metric(box.xy+box.zw*vec2(.19,.64)-cue);
  float cut=dot(tip,towards)/max(.00001,dot(towards,towards));
  vec2 point=tip-measure*towards;
  float beam=rule(length(tip-towards*cut),.00047)*gate(-.04,.06,.77,1.,cut)*exp(-abs(cut-measure)*3.);
  float alive=gate(.26,.347,.418,.515,action);
  room=illuminate(room,candle*alive*(glint(point,.004)+beam));
  // Use a rubbing of the *actual painted scene* for the little drawing
  // hidden in the TV. There is no separately pasted display at rest.
  float stamp=max(daylight,smoothstep(.353,.56,action));
  float border=min(min(st.x,st.y),min(1.-st.x,1.-st.y));
  float lum=lightness(room);
  float detail=smoothstep(.095,.44,fwidth(lum));
  // Survey the three bays in corrected perspective. Link each spring
  // point to its own pier and let the original stone show underneath.
  float spacing=.30;
  float column=mod(st.x-.075+.5*spacing,spacing)-.5*spacing;
  float bay=mod(st.x-.075,spacing)-.5*spacing;
  float cap=st.y-.68;
  float shaftEdge=abs(abs(column)-.019);
  float pier=(1.-smoothstep(.001,.006,shaftEdge))*gate(.079,.102,.662,.682,st.y);
  float arch=length(vec2(bay,.83*cap));
  float archEdge=min(abs(arch-.131),abs(arch-.149));
  float arcade=(1.-smoothstep(.001,.006,archEdge))*smoothstep(-.01,.006,cap);
  float capital=(1.-smoothstep(.001,.006,abs(abs(cap)-.015)))*(1.-smoothstep(.033,.04,abs(column)));
  float base=1.-smoothstep(.001,.005,abs(st.y-.071));
  float ruling=(1.-smoothstep(.001,.004,abs(column)))*.28;
  float drawing=(max(max(pier,arcade),max(capital,base))+ruling)*smoothstep(.03,.043,st.x);
  float scan=1.45*stamp-.155-st.x-.12*st.y;
  float on=smoothstep(-.074,.074,scan)*smoothstep(.0,.015,border);
  float glimmer=exp(-abs(scan)*41.)*smoothstep(.0,.03,border);
  vec3 ink=mix(vec3(.047,.108,.176),vec3(.224,.342,.42),lum);
  ink+=vec3(.79,.68,.46)*(.32*detail+.93*drawing);
  room=mix(room,ink,on*.92);
  room=illuminate(room,candle*(.42*glimmer+.14*exp(-abs(border)*80.)*on));
  vec2 shine=vec2(abs(st.x-.57-.55*sin(clock31*.68)-st.y*.23),st.y);
  vec3 soft=vec3(1.,.76,.51)*(.115*exp(-shine.x*13.)+.035*exp(-shine.x*130.));
  room=illuminate(room,soft*smoothstep(.0,.031,border)*(1.-stamp));
  float title=1.-smoothstep(.06,.61,length((vUv-vec2(.50,.19))*vec2(1.47,2.94)));
  return room*(1.-.53*title*(1.-smoothstep(.0,.17,phase)*step(9.5,chapter))*smoothstep(.72,1.,screen));
}
// Three bays on one continuous view. The gold structure is a foreground
// plane moving past the camera. The central opening overtakes the frame.
vec3 enterCouncil(vec3 from,vec3 to){
  float p=progress;
  float leave=smoothstep(.0,.239,p);
  float approach=smoothstep(.37,.959,p);
  float advance=approach*approach;
  float rise=smoothstep(.038,.445,p);
  float span=clamp(aspect*.312,.132,.657);
  float zoom=1.+advance*(2.32+1.6/aspect);
  float mid=1.-(1.-screen)*.286-.5*screen;
  vec2 centre=mix(focus,vec2(.5,mid),leave);
  vec2 point=metric(vUv-centre);
  vec2 q=point/zoom;
  float bay=clamp(floor(q.x/span+.5),-1.,1.);
  q.x-=span*bay;
  float isSide=abs(bay);
  float build=smoothstep(.05+.091*isSide,.396+.079*isSide,p);
  float radius=span*(.45-.037*isSide);
  float y=q.y+(.16-.254*rise+.058*isSide)*screen;
  float height=(.343*rise+.07)*screen;
  // Open from the foot of each column. Let the archivolt catch the sun
  // last. The distant painting itself is never resampled or shifted here.
  // The arch crown rises from the sill without a hard horizontal crop.
  float spring=mix(-height-radius,0.,build);
  vec2 upper=vec2(q.x,max(0.,y-spring));
  float frame=length(upper)-radius;
  float aperture=max(frame,-y-height);
  float dissolve=smoothstep(.49,.76,p);
  float exposed=mix(smoothstep(.0,.31,build)*(1.-smoothstep(-.006,.008,aperture)),1.,dissolve);
  float structure=gate(.045,.258,.73,.942,p);
  float gold=exp(-abs(frame)*61.);
  float pitch=clamp(1./zoom,.31,1.);
  float reveal=(1.-smoothstep(.0,.05,aperture))*structure;
  float lines=rule(frame,.0021*pitch)+.42*rule(frame-.009,.0009*pitch)+.31*rule(frame+.006,.00041*pitch);
  float theta=atan(upper.y,upper.x+.000001);
  float divisions=abs(fract(theta*9.86761+.5)-.5)*radius*.10134;
  float cuts=rule(divisions,.00081)*gate(.002,.005,.017,.021,frame)*smoothstep(.0,.012,y);
  float striae=rule(abs(frame-.008)-.004,.00035)*gate(-height,-height+.025,-.03,-.015,y);
  float cap=(rule(y-spring,.0024)+.68*rule(y-spring+.008,.001)+.52*rule(y-spring+.019,.00075))*(1.-smoothstep(.019,.028,abs(frame)));
  float base=rule(y+height,.0015)*(1.-smoothstep(.0,.012,frame));
  float lineFade=smoothstep(-height-.006,-height,y)*smoothstep(.0,.23,build);
  float tracery=structure*lineFade*(lines+cuts+cap+striae+base);
  vec3 umber=vec3(.075,.032,.012);
  float lum=lightness(from);
  vec3 ground=mix(from,umber+from*(.57+.06*lum),structure);
  vec3 color=mix(ground,to,exposed);
  float relief=exp(-abs(frame-.018)*55.)*structure*lineFade;
  color*=1.-.54*relief;
  float ray=exp(-abs(1.09*q.x-y+.028)*21.);
  float scatter=ray*.18+.21*gold+.3*motes(point*.72,p);
  vec3 foil=amber*reveal*scatter+candle*(tracery+gate(.11,.27,.45,.73,p)*.84*glint(vec2(q.x,y-spring-radius),.005)*smoothstep(.0,.1,build));
  return illuminate(color,foil);
}
// Carry one continuous, perspective-correct pane out of the room.
// Its final frame is the CSS bounding box of the working map, measured
// whenever the viewport changes. Geometry reverses exactly on scroll-up.
vec3 presentPlan(vec3 room,vec3 cloth){
  float p=progress;
  float lift=smoothstep(.145,.766,p);
  float relax=smoothstep(.32,.85,p);
  float arc=4.*lift*(1.-lift);
  vec2 start=setBox.xy+.5*setBox.zw;
  vec2 end=deskBox.xy+.5*deskBox.zw;
  vec2 pos=mix(start,end,lift)+vec2(.013,.017)*arc;
  vec2 size=mix(setBox.zw,deskBox.zw,relax);
  size=mix(size,deskBox.zw,lift*.88)*(1.+.24*arc);
  float released=smoothstep(.134,.435,p);
  // Allow the frame to clear the masthead before unfolding the text.
  size.y=mix(size.y,min(size.y,.698),released);
  pos.y-=max(.0,pos.y+size.y*.5-.889)*released;
  pos.x-=max(.0,pos.x+size.x*.5-.975)*released;
  vec2 xy=(vUv-pos)/size+.5;
  float keystone=(1.-lift)*(1.-xy.x);
  vec2 st=vec2(xy.x,xy.y-.093*keystone)/max(.002,1.-.391*keystone);
  vec2 side=(abs(st-.5)-.5)*metric(size);
  float r=.014*lift;
  float dist=length(max(side+r,0.))+min(0.,max(side.x,side.y)+r)-r;
  float aa=max(.0005,fwidth(dist)*.67);
  float face=1.-smoothstep(-aa,aa,dist);
  float silver=st.x+.19*(1.-st.y)-mix(-.18,1.41,smoothstep(.655,.916,p));
  float reflection=exp(-abs(silver)*32.)*gate(.655,.72,.87,.919,p);
  vec3 ink=mix(diagram(st),texture2D(planMap,st).rgb,1.-smoothstep(-.031,.034,silver));
  vec3 ready=illuminate(ink,vec3(.61,.77,1.)*.74*reflection);
  float reveal=smoothstep(.014,.165,p);
  float sunset=smoothstep(.098,.464,p);
  float vignette=exp(-abs(dist)*11.);
  float dark=gate(.048,.255,.35,.615,p);
  vec3 result=mix(room*(1.-.81*dark),cloth,sunset);
  result*=1.-reveal*(.4*exp(-abs(dist)*28.)+.18*vignette);
  result=mix(result,ready,face*reveal);
  float lip=gate(.04,.187,.715,.934,p);
  float frame=rule(dist,.0018)+.38*rule(dist-.006,.00057);
  float ray=glint(metric(vUv-pos-size*vec2(.5,.5)),.007);
  return illuminate(result,candle*lip*(.87*frame+.091*vignette+.58*ray));
}

vec3 lastChapters(){
  float p=progress;
  bool court=chapter>=9.;
  bool portrait=mod(chapter,2.)==0.;
  if(p>=.99999&&portrait)return plate(incoming,chapter+1.,vUv);
  if(p<=.00001&&!portrait)return plate(outgoing,chapter,vUv);
  if(chapter==8. && p>.00001)return crossLagoon();
  vec3 room=portrait?plate(outgoing,chapter,vUv):plate(incoming,chapter+1.,vUv);
  if(court){
    room=hall(room,setBox);
  }else room=canal(room,portrait?phase:0.);
  if((portrait&&p<=.00001)||(!portrait&&p>=.99999))return room;
  if(!portrait){
    vec3 old=plate(outgoing,chapter,vUv);
    return court?enterCouncil(old,room):sandToDusk(old,room);
  }
  vec3 desk=plate(incoming,chapter+1.,vUv);
  return presentPlan(room,desk);
}
