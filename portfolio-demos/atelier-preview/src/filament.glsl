// Horizontal distance is a fraction of the frame, amplitude a fraction
// of its short edge. Shared by the glints and the filaments they follow.
vec4 wakeAt(float x,float p){
  float release=smoothstep(.39,.552,p-.046*abs(x));
  float tail=1.-smoothstep(.542,.693,p);
  float h=sin(8.3*x-8.8*p+1.93);
  float breath=sin(4.6*x+7.1*p);
  float fold=sin(6.5*x+6.4*p+.33)+.24*sin(9.7*x-9.4*p);
  float power=(.042+.179*release)*tail;
  float root=-.19*(1.-release)*tail;
  float curve=root+power*exp(-2.4*x*x)*(.49*h+.24*breath+.075);
  return vec4(curve,power*fold,power,breath);
}
float filament(vec4 path,float x,float p,float offset){
  return path.x+offset*(path.y+.27*path.z*cos(4.*x+offset*2.+4.*p))*(.92+.21*path.w);
}
