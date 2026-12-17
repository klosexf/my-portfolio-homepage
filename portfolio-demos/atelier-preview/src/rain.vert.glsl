attribute vec4 lineData,letter;
uniform vec2 glass[4];
uniform float progress,aspect,flowTime;
uniform vec4 gateBox,iris;
varying vec2 cell,st;
varying vec3 colour;
varying float softness;

mat2 roll(float a){
  return mat2(cos(a),sin(a),-sin(a),cos(a));
}
void main(){
  float p=progress;
  float first=1.-step(1.2,lineData.y);
  float last=step(5.235,lineData.y);
  float lift=smoothstep(.125,.56,p);
  float z=lineData.y-4.68*lift;
  float pitch=lineData.z;
  float seed=lineData.w;
  float indexX=letter.x;
  float speed=letter.y;
  float grain=letter.z;
  float point=letter.w;
  float entry=smoothstep(.107,.269,p);
  float bank=smoothstep(.22,.365,p)*(1.-smoothstep(.37,.565,p));
  float time=flowTime*4.25+(p*68.+17.*lift);
  // The row advances to the right. A brighter cursor moves ahead of
  // the type, so stopping the dolly still leaves a legible line of light.
  float travel=(flowTime*1.09+p*17.+4.*lift)*speed;
  float lane=mod(indexX+48.+travel,96.)-48.;
  // The distant rows need stable azimuths when their ends form the ring.
  lane=mix(lane,indexX+1.75*sin(seed*9.+time*.073),last);
  float cycle=24.+floor(seed*28.);
  float head=seed*cycle+time*speed;
  float age=mod(head-indexX,cycle);
  float streak=(1.-smoothstep(3.,cycle*.81,age))*(.27+.73*exp(-age*.109));
  float spark=exp(-abs(age-1.25)*1.19);
  float ink=(.34+.66*point)*(.51+.52*speed)*(.7+.3*cos(grain*287.+time*.17));
  float strength=streak*ink*1.03+spark*1.96+.009*grain;
  float rear=smoothstep(1.17,2.83,z);
  strength*=1.-.42*rear;
  float fade=smoothstep(.106,.41,z)*(1.-smoothstep(1.85,3.71,z));
  float interleave=step(1.10,lineData.y);
  fade*=mix(smoothstep(.119,.297,p),mix(1.,smoothstep(.096,.187,p),interleave),first);
  float rows=1.-smoothstep(.47,.64,p);
  vec2 place=vec2((lane+seed)*pitch*.761,lineData.x);
  place+=entry*vec2(.042*sin(lift*5.9),.018*cos(lift*6.4));
  float angle=gateBox.w+.069*bank-.021*sin(7.*p)*entry;
  // Push between the rows. Let their very ends bow gently around the
  // lens, while leaving the reading axis through the centre unobstructed.
  float part=smoothstep(.207,.47,p);
  float depth=max(z,.095);
  float slope=place.x/depth;
  float bend=part*sign(lineData.x);
  place.y+=bend*(.036*(1.-smoothstep(.59,1.86,z))+.056*place.x*slope);
  float zoom=gateBox.z;
  float scale=pitch*zoom/depth*(1.-.07*entry);
  vec2 center=gateBox.xy+roll(angle)*place*zoom/depth;
  angle+=bend*clamp(slope,-1.5,1.5)*.105;
  if(first>.5 && entry<1.){
    // Use the same four live corners as the editor, including perspective.
    float u=.5+(lane+seed)*(18.66/1056.);
    vec2 top=mix(glass[0],glass[1],u);
    vec2 bottom=mix(glass[3],glass[2],u);
    vec2 onGlass=(mix(bottom,top,.5+lineData.x)-.5)*vec2(aspect,1.);
    center=mix(onGlass,center,entry);
    scale=mix((top.y-bottom.y)*.05,scale,entry);
  }
  // Cool slate in the distance, warm red lake in shadow and candlelit
  // strokes at the focus plane. Reserve the brightest ivory for the heads.
  vec3 bronze=mix(vec3(.85,.368,.147),vec3(1.,.736,.4),seed);
  vec3 light=mix(bronze,vec3(.426,.597,.827),rear);
  light=mix(light,vec3(1.,.904,.704),min(1.,spark*1.19)*(1.-.73*rear));
  colour=light*strength*fade*mix(1.,rows,1.-last);
  softness=(1.-smoothstep(.14,.665,z))*3.92+smoothstep(1.96,3.5,z)*.73;
  if(last>.5){
    // A pitched circle, close to edge on at first. It straightens as
    // the disparate strokes of the strands arrive on their own orbits.
    float gather=smoothstep(.425+.071*seed,.614+.036*point,p);
    float oldAngle=atan(center.y,center.x+.000001);
    float orbit=oldAngle+1.87*gather+.14*(seed-.5)*gather;
    float sweepAngle=orbit+(p-.645)*3.38*gather;
    float scatter=.034+pow(abs(indexX)/48.,1.87)*.51;
    float spread=(grain-.5)*scatter;
    float r=iris.z*(1.+spread+.43*(1.-gather));
    float a=sin(sweepAngle),b=cos(sweepAngle);
    float yaw=-.98*(1.-gather);
    float h=(point-.5)*scatter*.39;
    float d=1.+r*(b*sin(yaw)+h)*.93;
    vec2 dest=vec2(b*cos(yaw),a+.14*(1.-gather)*b)*r/d;
    // Keep azimuth continuous as the letters lift out of the moving
    // rows. Opposite sides never cross through the middle of the shot.
    center=mix(roll(sweepAngle-oldAngle)*center,dest,gather)+iris.xy;
    float attenuation=1.-smoothstep(.65,.762+.05*grain,p);
    float glimmer=.53+.47*cos(orbit*3.+p*32.);
    float total=(.035+.38*pow(grain,3.)+.275*glimmer)*(.43+.57*point);
    vec3 ring=mix(vec3(.979,.411,.172),vec3(1.,.685,.266),smoothstep(.54,.678,p+.026*b));
    ring+=vec3(.69,.54,.4)*spark;
    colour=mix(colour,ring*total*attenuation,smoothstep(.23,.943,gather));
    colour*=.92-.33*sin(3.14159*gather);
    angle+=gather*(1.38+seed*.55);
    scale=mix(scale,iris.z*(.018+.044*grain+.015*spark)/d,sqrt(gather));
    softness=mix(softness,.18+abs(spread)*4.,gather);
  }
  if(z<=.104 || max(max(colour.r,colour.g),colour.b)<.003 || abs(center.x)>.5*aspect+scale || abs(center.y)>.5+scale){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  float change=floor(time*(.046+.06*point)+grain*11.);
  float glyph=floor(128.*fract(grain*13.77+change*.61803));
  cell=vec2(mod(glyph,16.),floor(glyph/16.));
  st=vec2(uv.x,1.-uv.y);
  vec2 edge=roll(angle)*(position.xy*scale*1.39);
  gl_Position=vec4((center+edge)*vec2(2./aspect,2.),0.,1.);
}
