// Copperpoint mode, drawn in the same coordinate system as the moving camera.
uniform float study;
uniform vec2 nib;
float crosshatch(float at, float width){
  float d=abs(fract(at)-.5);
  float aa=clamp(fwidth(at)*.62,.026,.28);
  return 1.-smoothstep(width-aa,width+aa,d);
}
float rule(float d,float w){return 1.-smoothstep(w,w+pixel.y*1.3,abs(d));}
vec3 studyPlate(sampler2D image,vec3 rgb,vec2 uv){
  if(study<=.00001)return rgb;
  vec2 q=uv*vec2(aspect,1.);
  vec2 local=(uv-nib)*vec2(aspect,1.);
  float radius=length(local);
  float paper=value(q*2.9);
  float salt=value(uv/pixel/200.);
  float irregular=value(q*.68);
  float front=mix(-.19,length(vec2(aspect,1.))+.22,study)-radius+.185*(irregular-.5)+.08*(paper-.5);
  if(front<-.07)return rgb;
  vec2 dx=vec2(pixel.x*1.3,0.);
  vec2 dy=vec2(0.,pixel.y*1.3);
  float a=lightness(texture2D(image,uv+dx).rgb)-lightness(texture2D(image,uv-dx).rgb);
  float b=lightness(texture2D(image,uv+dy).rgb)-lightness(texture2D(image,uv-dy).rgb);
  float ink=smoothstep(.02,.41,length(vec2(a,b)));
  float shadow=1.-smoothstep(.035,.815,lightness(rgb));
  vec2 line=q*(min(158.,.18/pixel.y))+paper*.51+.155*salt;
  float pen=crosshatch(line.x+.6*line.y,.098)*shadow;
  pen+=crosshatch(.59*line.x-line.y,.066)*shadow*shadow;
  float weight=clamp(.6*ink+shadow*.32+pen*.29,.0,1.);
  vec3 leaf=vec3(1.,.932,.777)+(salt-.5)*.073+(paper-.5)*.122+(irregular-.5)*.084;
  vec3 sepia=mix(leaf,vec3(.25,.117,.061),weight);
  vec2 xy=(uv-focus)*vec2(aspect,1.);
  float dist=length(xy),ang=atan(xy.y,xy.x);
  float tick=rule(dist-.32,.00032)+rule(dist-.329,.0002)+rule(dist-.575,.0002);
  tick+=rule(xy.x,.0001)+rule(xy.y,.0001)+rule(xy.x+xy.y,.0002);
  tick+=step(abs(dist-.32),.017)*step(.97,cos(ang*72.));
  sepia*=1.-.26*min(tick,1.);
  return mix(rgb,sepia,smoothstep(-.028,.028,front))+vec3(1.,.59,.21)*.7*exp(-abs(front)*75.);
}
