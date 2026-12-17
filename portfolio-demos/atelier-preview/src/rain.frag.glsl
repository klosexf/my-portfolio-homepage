uniform sampler2D atlas;
varying vec2 cell,st;
varying vec3 colour;
varying float softness;
void main(){
  vec2 pos=(cell+st)*vec2(1./16.,1./8.);
  vec3 letterLight=texture2D(atlas,pos,softness-.36).rgb;
  float feather=1.-smoothstep(.345,.5,max(abs(st.x-.5),abs(st.y-.5)));
  float k=dot(letterLight,vec3(.84,.41,.52))*feather;
  gl_FragColor=vec4(colour*k,0.);
}
