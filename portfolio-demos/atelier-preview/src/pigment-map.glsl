// One linear RGBA data texture per painting. The colour image is never
// resampled for display. RG = tangent normal XY, B = depth, A = roughness.
uniform sampler2D painting, heightMap;
uniform int sitter;
varying vec2 vUv;
float patchAt(vec2 p, vec2 centre, vec2 r){
  vec2 d=(p-centre)/r;
  return 1.-smoothstep(.54,1.,dot(d,d));
}
float lightAt(float lod){
  return dot(textureLod(painting,vUv,lod).rgb,vec3(.25,.58,.17));
}
void main(){
  vec2 p=vec2(vUv.x,1.-vUv.y)*vec2(1672.,941.);
  float z=texture2D(heightMap,vUv).r;
  float smoothDepth=textureLod(heightMap,vUv,1.35).r;
  float detail=lightAt(1.), mid=lightAt(2.3), body=lightAt(4.35);
  // Smooth broad depth without embossing the eyes or the silhouette.
  float h=.65*smoothDepth+.105*(mid-body)+.03*(detail-body);
  vec2 slope=vec2(dFdx(h),dFdy(h));
  vec3 N=normalize(vec3(clamp(-slope*20.,vec2(-.82),vec2(.82)),1.));
  float brooch=0.,silk=0.,hair=0.,glass=0.;
  float relief=smoothstep(.018,.112,abs(detail-body));
  if(sitter==0){
    brooch=patchAt(p,vec2(1271.,584.),vec2(87.,64.))+
      patchAt(p,vec2(1530.,562.),vec2(46.,35.))+
      patchAt(p,vec2(925.,452.),vec2(37.,34.));
    hair=patchAt(p,vec2(1250.,90.),vec2(275.,133.));
    glass=patchAt(p,vec2(1260.,201.),vec2(61.,67.));
    silk=patchAt(p,vec2(956.,570.),vec2(173.,189.))+
      patchAt(p,vec2(1501.,658.),vec2(194.,110.));
  }else if(sitter==1){
    glass=patchAt(p,vec2(418.,193.),vec2(87.,41.))
      +patchAt(p,vec2(765.,244.),vec2(66.,85.));
    brooch=patchAt(p,vec2(218.,284.),vec2(21.,40.))
      +patchAt(p,vec2(107.,779.),vec2(245.,190.));
    silk=patchAt(p,vec2(436.,563.),vec2(223.,162.))+
      patchAt(p,vec2(509.,758.),vec2(177.,209.));
    hair=patchAt(p,vec2(202.,102.),vec2(159.,142.));
  }else if(sitter==2){
    float necklace=abs(p.y-452.-.0028*(p.x-1524.)*(p.x-1524.));
    brooch=patchAt(p,vec2(1312.,393.),vec2(20.,40.))+
      patchAt(p,vec2(1304.,619.),vec2(37.,31.))+
      (1.-smoothstep(7.,25.,necklace))*smoothstep(1360.,1401.,p.x)
      +patchAt(p,vec2(1398.,93.),vec2(105.,110.));
    hair=patchAt(p,vec2(1390.,181.),vec2(276.,174.));
    silk=patchAt(p,vec2(1139.,853.),vec2(255.,210.));
  }else if(sitter==3){
    glass=patchAt(p,vec2(846.,503.),vec2(42.));
    brooch=patchAt(p,vec2(521.,699.),vec2(90.,168.))+
      patchAt(p,vec2(357.,292.),vec2(21.,40.))+
      patchAt(p,vec2(1365.,323.),vec2(24.,38.))+
      patchAt(p,vec2(373.,129.),vec2(170.,81.));
    hair=patchAt(p,vec2(714.,221.),vec2(78.,139.));
    silk=patchAt(p,vec2(188.,646.),vec2(209.,225.))+
      patchAt(p,vec2(1090.,386.),vec2(132.,102.))+
      patchAt(p,vec2(1550.,723.),vec2(255.,187.));
  }else if(sitter==4){
    brooch=patchAt(p,vec2(776.,575.),vec2(55.,62.))+patchAt(p,vec2(798.,105.),vec2(133.,74.));
    silk=patchAt(p,vec2(1005.,683.),vec2(182.,221.))+patchAt(p,vec2(525.,468.),vec2(160.,121.));
    glass=patchAt(p,vec2(836.,265.),vec2(19.,39.))+patchAt(p,vec2(1482.,296.),vec2(56.,28.));
    hair=patchAt(p,vec2(770.,148.),vec2(204.,118.));
  }else{
    brooch=patchAt(p,vec2(159.,202.),vec2(133.,65.))+patchAt(p,vec2(223.,592.),vec2(102.,90.))
      +patchAt(p,vec2(1363.,460.),vec2(82.,112.))+patchAt(p,vec2(1606.,471.),vec2(66.,52.));
    silk=patchAt(p,vec2(306.,699.),vec2(177.,147.))+patchAt(p,vec2(1274.,579.),vec2(163.,151.));
    hair=patchAt(p,vec2(1533.,240.),vec2(150.,110.));
  }
  float rough=mix(.84,.48,min(1.,silk+.76*hair))-.065*relief;
  float polish=max(min(brooch,1.)*smoothstep(.22,.67,detail+.32*relief),min(1.,glass));
  rough=mix(rough,.12+.16*(1.-detail),polish);
  gl_FragColor=vec4(N.xy*.5+.5,z,rough);
}
