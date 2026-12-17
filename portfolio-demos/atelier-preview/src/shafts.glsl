varying vec2 vUv;
uniform vec2 sunUV;
uniform float progress,aspect,screen;
uniform sampler2D incoming,foreground,skyOpen;
void main(){
#ifdef APERTURE
  vec2 uv=vec2(vUv.x,1.-(1.-vUv.y)/screen);
  vec3 colour=texture2D(incoming,uv).rgb;
  vec3 linearLight=pow(max(colour,0.),vec3(2.2));
  float lum=dot(linearLight,vec3(.213,.715,.072));
  // Restrict the daylight source to the opening above the horizon. Its
  // luma varies through the foliage. Exclude the warm stone arch on the right.
  float sky=smoothstep(.47,.79,uv.y)*(1.-smoothstep(.50,.66,uv.x));
  float day=sky*smoothstep(.11,.64,lum);
  float reveal=smoothstep(.29,.596,progress);
  float metal=texture2D(foreground,vUv).a;
  float r=length((vUv-sunUV)*vec2(aspect,1.));
  float source=.74*exp(-r*r*52.)+.26*exp(-r*r*4.);
  float energy=mix(.88,day,reveal)*source;
  gl_FragColor=vec4(energy*(1.-metal),0.,0.,1.);
#else
  vec2 dv=vUv-sunUV;
  vec2 stepUV=dv/32.;
  // The jitter stays fixed on the screen, including when scrubbing backwards.
  float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec2 at=vUv-stepUV*noise;
  float weight=1.,sum=0.,normalizer=0.;
  for(int i=0;i<32;i++){
    vec2 bounds=min(at,1.-at);
    float valid=step(0.,min(bounds.x,bounds.y));
    sum+=textureLod(skyOpen,at,0.).r*weight*valid;
    normalizer+=weight;
    weight*=.972;
    at-=stepUV;
  }
  gl_FragColor=vec4(sum/normalizer,0.,0.,1.);
#endif
}
