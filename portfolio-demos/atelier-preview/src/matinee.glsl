// The three miniature sets share one transparent render target with
// the brass instruments. Blur only the moving layer, never the type.
uniform vec3 movement;
uniform vec4 iris;
uniform vec4 gateBox;
uniform vec2 editorRows;
uniform float codeSpeed;
uniform vec2 sweepTip;
vec4 shutter(vec2 uv,vec2 velocity) {
  if(dot(velocity,velocity)<.000001)return texture2D(foreground,uv);
  float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec4 c=vec4(0.);
  for(int j=0;j<10;j++) {
    float t=(float(j)+jitter)*.1-.5;
    c+=texture2D(foreground,uv+velocity*t)*(.15-.6*t*t);
  }
  return c;
}
vec3 overFilm(vec3 c,vec4 fg,float mixLevel){
  return c+(fg.rgb-c*fg.a)*mixLevel*(1.-study);
}

vec3 edition(vec3 old,vec3 fresh,vec2 d) {
  float p=progress;
  vec3 paper=study>0.?dissolve(old,fresh,d):vec3(0.);
  if(study>=1.)return paper;
  vec2 centre=mix(focus,vec2(.50,.565),smoothstep(0.,.39,p));
  vec2 q=metric(vUv-centre);
  float r=length(q);
  float lift=smoothstep(.00,.259,p+.11*exp(-r*4.)*smoothstep(0.,.092,p));
  float land=smoothstep(.491,.861,p);
  float spin=smoothstep(.012,.752,p);
  float flow=value(q/(1.2+spin*1.24)+vec2(.42,.217));
  float vapour=value(q*1.78+flow*.21);
  float shaft=q.x*.78-q.y*.49+.24-.395*spin;
  float dust=value(vec2(shaft*3.55,q.y*.11)+.34);
  float silk=exp(-abs(shaft)*3.4)*(.16+.95*dust);
  vec3 atmosphere=vec3(.018,.053,.072)+vec3(.143,.283,.297)*(.34+.73*flow+.42*vapour);
  atmosphere+=vec3(.94,.61,.28)*(exp(-r*2.6)*(.22+.91*flow)+.21*silk);
  vec3 col=mix(reflection(old,d),atmosphere,lift);
  col=mix(col,fresh,land);
  float show=gate(.015,.177,.552,.799,p);
  vec2 sweepDir=(vUv-centre)*.021*gate(.083,.294,.632,.831,p);
  if(show>0.) {
    vec4 fg=shutter(vUv,sweepDir);
    col=overFilm(col,fg,show);
  }
  float crest=gate(.074,.267,.424,.781,p);
  float seam=glint(q-vec2(.013,.103-.48*(p-.27)),.018);
  vec3 light=candle*(.69*silk+.72*motes(q*1.18,spin*3.8)+.234*exp(-r*3.));
  light+=amber*gate(.185,.244,.315,.521,p)*(1.73*seam+.456*exp(-r*2.1));
  return mix(illuminate(col,crest*light),paper,study);
}

// Sample a short exposure about the vanishing point, preserving the
// centre of the frame. Warm paper light travels outward from the iris.
vec3 compileExposure(vec3 scene,vec2 pane){
  float p=progress;
  if(p<=.007||p>=.879||study>=1.)return scene;
  vec2 uv=(vUv-.5)/track.z+.5+track.xy;
  vec2 surface=vec2((uv.x-.5)*span+.5,1.-(1.-uv.y)/screen);
  float mask=1.-texture2D(outgoing,surface).a;
  vec2 q=metric(vUv)-vec2(.5*aspect,.5);
  vec2 d=q-iris.xy;
  float r=length(d);
  // Pick up at the lit cursor and let the rows illuminate in writing
  // order. Index each row in the moving display, never in screen pixels.
  float atLine=(1.-pane.y)*editorRows.x-editorRows.y;
  float row=floor(atLine+.5);
  float delay=.039*abs(row-9.)/9.+.015*saltSeed(vec2(row,8.)).x;
  float start=p-delay-.067*pane.x;
  float under=mask*smoothstep(-.012,.051,start);
  float nib=gate(.009,.049,.113,.169,p)*exp(-abs(start-.018)*121.);
  float trace=exp(-abs(atLine-row)*7.)*nib*mask;
  float enter=mix(under,1.,smoothstep(.165,.274,p));
  float fade=smoothstep(.635,.739,p-.07*min(1.,r));
  float insideRain=enter*(1.-fade);
  float vign=1.-.62*smoothstep(.2,1.15,length(vUv-.5)*1.47);
  float running=gate(.146,.256,.468,.552,p);
  vec2 centre=.5+gateBox.xy/vec2(aspect,1.);
  float whip=gate(.373,.469,.514,.589,p);
  vec2 radial=vUv-centre;
  // Widen the exposure near the edges on the fast pass. Keep the
  // vanishing point clear and release the streaks before the ring closes.
  float rushSpeed=codeSpeed*gate(.214,.32,.433,.54,p);
  vec2 drift=radial*running*(.018+.073*rushSpeed)
             +vec2(-radial.y/aspect,radial.x*aspect)*.021*whip;
  vec3 glyphs=texture2D(foreground,vUv).rgb;
  float exposure=min(.82,.39*running+.31*rushSpeed+.49*whip);
  if(exposure>0.)glyphs=mix(glyphs,shutter(vUv,drift).rgb,exposure);
  vec2 h=vec2(pixel.x*4.17,0.);
  vec2 v=vec2(0.,pixel.y*1.66);
  vec3 haze=(texture2D(foreground,vUv+h).rgb+texture2D(foreground,vUv-h).rgb+
     texture2D(foreground,vUv+v).rgb+texture2D(foreground,vUv-v).rgb)*.25;
  float fog=value(q*.81+vec2(0.,p*.049));
  float grain=value(vUv/pixel/190.)-.5;
  float shaft=value(q*vec2(.42,4.5)+vec2(-.19*p,.09));
  float bloom=.27+fog*.69+.13*shaft;
  vec3 slate=vec3(.041,.061,.099);
  vec3 ground=mix(vec3(.092,.045,.031),slate,smoothstep(-.36,.31,q.y));
  ground+=vec3(.135,.061,.026)*bloom*shaft*exp(-1.8*length(q));
  ground+=vec3(.059,.043,.038)*bloom*exp(-abs(q.y+.14)*2.8);
  float tunnel=exp(-abs(q.y)*8.7-abs(q.x)*2.28);
  ground+=vec3(.449,.258,.111)*(.19+.86*fog)*running*tunnel;
  vec3 field=mix(scene,ground*vign+.014*grain,insideRain*(1.-study));
  float line=abs(r-iris.z);
  float crest=gate(.505,.61,.671,.779,p);
  float engraved=gate(.584,.666,.787,.857,p);
  float white=gate(.577,.661,.671,.743,p);
  float warmth=smoothstep(.541,.699,p);
  vec3 hue=mix(vec3(.965,.409,.148),vec3(1.,.649,.243),warmth);
  float a=atan(d.y,d.x+.00001);
  float lobe=.53+.47*cos(a*3.+p*31.);
  float flare=exp(-line*29.)+.356*exp(-line*6.);
  float rush=gate(.357,.532,.595,.7,p);
  float mist=motes(q*1.5,p)*rush;
  vec3 flux=(glyphs*1.64+haze*.235)*vign*insideRain;
  flux+=candle*(trace*.77+nib*mask*.088);
  // Spill the amber light onto the brass bezel, surviving curls
  // and the raised knuckles just before they leave the frame.
  if(p<.285){
    vec2 spanToLight=vec2(.026,.023)/track.z;
    float reflected=1.-.25*(texture2D(outgoing,surface+spanToLight).a+
      texture2D(outgoing,surface-spanToLight).a+
      texture2D(outgoing,surface+vec2(spanToLight.x,-spanToLight.y)).a+
      texture2D(outgoing,surface+vec2(-spanToLight.x,spanToLight.y)).a);
    flux+=vec3(.94,.443,.126)*reflected*(1.-mask)*gate(.02,.106,.171,.284,p)*.44;
  }
  flux+=hue*(mist*.45+crest*(.233+.61*lobe)*flare);
  flux+=candle*white*(.11+.32*exp(-abs(d.y)*18.))*exp(-r*1.88);
  float arc=glint(d-iris.z*vec2(cos(21.*p),sin(21.*p)),.014);
  flux+=candle*arc*crest*.78;
  float width=max(pixel.y*.53,.0023*(1.-iris.w)+iris.z*.047*iris.w*iris.w);
  float settle=smoothstep(.689,.762,p);
  float rim=1.-smoothstep(width,width+pixel.y*1.31,line);
  field=illuminate(field,flux+rim*engraved*candle*2.9*(1.-iris.w));
  return mix(field,vec3(.675,.421,.134),rim*settle*engraved*(1.-study));
}

// The front bezel overtakes the lens, then the outer train separates.
// The luminous hour indices continue in the DOM to the real bookmark.
vec3 clockExposure(vec3 room){
  float p=progress;
  if(p<.007||p>.934||study>=1.)return room;
  vec2 q=metric(vUv-movement.xy);
  float d=length(q),r=max(.01,movement.z);

  float fly=gate(.386,.526,.614,.739,p);
  float live=gate(.012,.102,.52,.734,p);
  float close=gate(.091,.381,.502,.747,p);
  vec2 shutterDir=(vUv-movement.xy)*.043*fly;
  vec4 fg=shutter(vUv,shutterDir);
  // Damp bright subpixel bevels in the stationary part of the macro.
  vec2 s=.81*pixel;
  vec4 soft=texture2D(foreground,vUv+s)+texture2D(foreground,vUv-s)
           +texture2D(foreground,vUv+vec2(-s.x,s.y))+texture2D(foreground,vUv+vec2(s.x,-s.y));
  fg=mix(fg,soft*.25,.45*(1.-fly));
  float halo=abs(d-r);
  float rimAura=exp(-halo*12.);
  float angle=atan(q.y,q.x+.000001);
  float glimmer=value(q*1.59+.26*p);
  float ray=value(vec2(angle*1.5915494+.67*p,d*.37));
  vec3 jade=vec3(.006,.036,.031)+vec3(.009,.13,.099)*glimmer;
  room=mix(room,jade*(.66+ray*1.6),close*.89*(1.-study));
  room=overFilm(room,fg,live);
  vec2 pin=metric(sweepTip-movement.xy);
  vec2 hand=pin/max(.0001,length(pin));
  float point=glint(q-pin,.011)*(1.-smoothstep(.49,.665,p));
  float trace=pow(max(0.,dot(hand,q/max(.0001,d))),7.);
  float heat=.26*rimAura+.46*motes(q,p)*rimAura+.57*exp(-halo*59.);
  float sheet=q.x-q.y*.49-1.78*p+.61;
  float hot=exp(-abs(sheet)*8.)*fg.a;
  vec3 flux=mint*(heat*(.44+.84*trace)+1.81*point+.036*exp(-d*3.))*live;
  flux+=candle*close*(hot*(.29+.88*fg.g)+.27*fg.g*exp(-d*3.));
  flux+=mint*fly*((.121+.265*ray)*exp(-d*1.8)+1.11*motes(q/(.6+p),3.*p)*glimmer);
  return illuminate(room,flux);
}
