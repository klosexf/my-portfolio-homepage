// A travelling key light on the original skinned surface. All layers use
// the same plate coordinates. No extra parallax: the bones already own it.
uniform sampler2D paintResponse;
uniform vec4 keyPose;
uniform vec2 keyMotion;
varying vec3 paintPoint;
vec3 rakeLight(vec3 ink,vec2 uv){
  if(keyPose.w<.001)return ink;
  vec4 data=texture2D(paintResponse,uv);
  vec2 xy=data.rg*2.-1.;
  vec3 geom=normalize(cross(dFdx(paintPoint),dFdy(paintPoint)));
  vec3 n=normalize(vec3(xy+.26*geom.xy,sqrt(max(.01,1.-dot(xy,xy)))));
  vec3 key=normalize(vec3(1.15*keyPose.x,.48+.85*keyPose.y,.90));
  float rough=max(data.a,min(.61,.41*length(fwidth(n))));
  float jewel=1.-smoothstep(.305,.40,rough);
  float satin=1.-smoothstep(.5,.77,rough);
  float face=smoothstep(.12,.47,data.b);
  float occlusion=0.;
  vec2 stride=key.xy*vec2(.006,.0106);
  for(int i=1;i<=5;i++){
    float d=float(i);
    float ahead=texture2D(paintResponse,uv+d*stride).b;
    occlusion=max(occlusion,(ahead-data.b-.023*d)/(.105+.033*d));
  }
  float open=1.-.79*clamp(occlusion,0.,1.);
  float lum=dot(ink,vec3(.25,.58,.17));
  float side=dot(n,key);
  float reach=uv.x+.246*(1.-uv.y)-keyPose.z;
  float stripe=exp(-reach*reach/(.004+.024*rough));
  float soft=exp(-abs(reach)*3.6);
  float window=soft*.55+stripe*.84+.35*exp(-abs(reach+.153)*62.);
  float lit=clamp(side*.82+.18,0.,1.)*open;
  float halfway=max(dot(n,normalize(key+vec3(0.,0.,1.))),0.);
  float spec=pow(halfway,mix(127.,7.,rough*rough))*(1.-rough);
  float thread=pow(max(dot(reflect(vec3(0.,0.,-1.),n),key),0.),7.);
  float glint=spec*(.56+1.52*jewel)+thread*(.18+.5*jewel);
  float textureLight=smoothstep(.13,.58,lum);
  float highlight=(.086+.30*satin+.36*jewel)*window*lit*textureLight;
  highlight+=open*glint*(.135+window)*(.21+.76*textureLight);
  // Relight in linear space, with a signed shadow on the opposite cheek.
  vec3 dye=pow(max(ink,0.),vec3(2.2));
  vec3 tint=mix(vec3(1.,.545,.211),vec3(.39,.66,1.),keyMotion.y);
  float amount=keyPose.w*(.048+.952*face);
  // No glossy halo on the editor or the OLED watch face.
  if(keyMotion.x==2.){
    float screen=(1.-smoothstep(.204,.23,abs(uv.y-.47)))*(1.-smoothstep(.124,.16,abs(uv.x-.572)));
    amount*=1.-.9*screen;
  }
  if(keyMotion.x==3.)
    amount*=smoothstep(.023,.041,length((uv-vec2(.506,.465))*vec2(1.777,1.)));
  float shadow=.44*(1.-soft)+.37*(1.-lit);
  vec3 reflected=tint*(dye*window*(.25+.69*lit)+highlight*.56);
  reflected+=vec3(1.,.885,.655)*glint*open*window*.38*textureLight;
  dye*=1.-amount*shadow;
  dye+=amount*reflected*max(1.-dye,0.)/(1.+.88*reflected);
  return pow(max(dye,0.),vec3(1./2.2));
}
