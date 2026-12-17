import * as T from 'three'
import { ramp } from './pose.js'

// Draw the occluding surfaces separately. Their UVs are registered against
// the original painting so the edge meets its sleeve in the neutral pose.
const definitions = [
  {
    bounds: [858, 632, 398, 186],
    outline:
      'M1230 713 Q1150 704 1114 702 Q1072 696 1016 676 Q1007 672 996 677 Q981 682 957 683 L940 686 Q936 687 927 697 Q904 717 897 736 Q895 741 886 751 Q884 756 894 756 Q899 756 905 751 Q907 761 926 758 Q924 774 917 793 Q916 799 929 796 Q937 794 945 761 L960 756 Q956 773 949 786 Q949 791 960 789 Q968 786 977 763 Q999 748 1033 761 Q1063 772 1082 762 Q1100 769 1120 763 Q1159 762 1230 792 Z M919 732 Q932 719 947 711 L939 727 Q928 728 919 732 Z',
    depth: (x, y, z) => T.MathUtils.lerp(0.925 + 0.00005 * (y - 742), z, ramp(1040, 1164, x)),
    cover: `
      vec2 p=vec2(vMapUv.x,1.-vMapUv.y)*vec2(1672.,941.);
      if(p.x>836.&&p.x<1225.&&p.y>635.&&p.y<811.){
        float edge=782.+(p.x-854.)*.055;
        vec2 cloth=vec2(p.x+8.-(p.y-700.)*.15,640.-.85*(p.y-667.));
        // The lining of the sleeve and the trackpad are continuous across
        // the full sweep of the hand, including the gaps between fingers.
        vec3 sleeve=texture2D(map,vec2(cloth.x/1672.,1.-cloth.y/941.)).rgb;
        sleeve*=vec3(.81,.66,.51)*(1.-.46*smoothstep(659.,761.,p.y));
        vec2 pad=vec2(1065.+.36*(p.x-930.),796.+.55*(p.y-edge));
        vec3 metal=texture2D(map,vec2(pad.x/1672.,1.-pad.y/941.)).rgb;
        vec3 behind=mix(sleeve,metal*.86,smoothstep(edge-1.,edge+1.,p.y));
        // Fill the spaces between the original fingers and their baked
        // contact shadow as well as the hand. Taper before the joined cuff.
        float lining=smoothstep(846.,883.,p.x)*(1.-smoothstep(1060.,1160.,p.x))
          *smoothstep(641.,680.,p.y)*(1.-smoothstep(edge+12.,edge+21.,p.y));
        float erase=texture2D(outline,vMapUv).g*(1.-smoothstep(1100.,1164.,p.x));
        diffuseColor.rgb=mix(diffuseColor.rgb,behind,max(lining,erase));
        float gap=clamp((796.+.055*(finger.x-922.)-finger.y)/17.,0.,1.);
        vec2 offset=p-vec2(finger.x+2.+gap*4.,796.+.055*(p.x-922.));
        vec2 radius=mix(vec2(11.,2.55),vec2(16.,5.2),gap);
        vec2 q=offset/radius;
        float shadow=exp(-dot(q,q))*(.42-.33*gap);
        diffuseColor.rgb*=1.-shadow*smoothstep(edge,edge+1.,p.y);
      }`,
  },
  {
    bounds: [585, 155, 280, 410],
    outline:
      'M612 556 L637 486 Q640 452 651 432 Q648 411 661 411 L665 398 Q652 385 664 376 L673 374 L687 338 Q687 325 692 324 L727 205 Q735 183 754 187 L811 204 Q826 209 820 230 L795 298 Q827 314 820 339 Q811 360 810 380 Q820 413 802 428 Q800 443 779 460 Q765 482 739 504 Q719 520 708 539 L702 556 Z',
    depth: (x, y, z) => T.MathUtils.lerp(0.85 + (x - 740) * 0.00039, z, ramp(441, 510, y)),
    cover: `
      vec2 p=vec2(vMapUv.x,1.-vMapUv.y)*vec2(1672.,941.);
      // Re-expose the night sky behind the moving phone. Fade into the
      // surrounding sky and stop at the point where both wrist bones meet.
      float edge=476.+.53*(p.x-634.);
      float lift=smoothstep(587.,653.,p.x)*(1.-smoothstep(832.,926.,p.x))
        *smoothstep(128.,181.,p.y)*(1.-smoothstep(edge-14.,edge+16.,p.y));
      float palm=texture2D(outline,vMapUv).g*(1.-smoothstep(463.,505.,p.y));
      vec3 sky=texture2D(map,vMapUv+vec2(.159,0.)).rgb;
      float skyMask=max(lift,palm);
      diffuseColor.rgb=mix(diffuseColor.rgb,sky,skyMask);`,
  },
  {
    bounds: [808, 588, 380, 216],
    outline:
      'M908 773 Q888 755 870 728 Q860 714 848 718 Q825 728 835 709 Q843 689 864 697 Q850 680 868 666 Q877 661 885 670 Q882 656 896 652 Q906 649 922 669 Q929 646 945 657 Q972 680 990 702 Q1010 728 1005 758 Q946 744 908 773 Z M1156 642 L1144 657 L1111 703 Q1100 714 1071 700 Q1054 690 1067 679 L1083 676 L1082 664 Q1069 667 1052 692 Q1040 701 1037 689 Q1042 670 1074 637 Q1081 624 1092 630 Q1102 614 1116 619 L1129 625 Q1144 615 1156 633 Z',
    depth: (x, y, z) => z + 0.044 * (x < 1020 ? ramp(765, 693, y) : ramp(1130, 1080, x)),
    cover: `
     vec2 p=vec2(vMapUv.x,1.-vMapUv.y)*vec2(1672.,941.);
     if(p.x>810.&&p.x<1161.&&p.y>610.&&p.y<780.){
       // Undersides of both sets of keys follow the laptop perspective.
       bool leftHand=p.x<1020.;
       float reach=leftHand?1.-smoothstep(725.,762.,p.y):1.-smoothstep(1070.,1123.,p.x);
       float keys=leftHand?smoothstep(812.,836.,p.x)*smoothstep(672.,700.,p.y)*(1.-smoothstep(963.,1010.,p.x))
              :smoothstep(1019.,1038.,p.x)*smoothstep(657.,675.,p.y)*(1.-smoothstep(699.,712.,p.y));
       float m=max(keys,texture2D(outline,vMapUv).g)*reach;
       // Mirror the adjacent row instead of wrapping the UV abruptly at
       // a key boundary, which would pull a blurry mip level into the seam.
       float x=leftHand?828.-abs(mod(p.x-782.,92.)-46.):1029.-abs(mod(p.x-1001.,72.)-36.);
       vec2 key=vec2(x,p.y+(p.x-x)*.039);
       vec3 behind=texture2D(map,vec2(key.x/1672.,1.-key.y/941.)).rgb;
       if(!leftHand&&p.y<641.)behind=vec3(.087,.093,.117);
       diffuseColor.rgb=mix(diffuseColor.rgb,behind*.91,m);
     }`,
  },
]
export function separateGesture(index, tex) {
  const def = definitions[index]
  const path = new Path2D(def.outline)
  function stencil(padding) {
    const c = document.createElement('canvas')
    c.width = 1672
    c.height = 941
    const ctx = c.getContext('2d')
    // alphaMap samples green. On a transparent canvas even an almost
    // transparent white edge has a full green channel.
    if (index !== 2) ctx.fillRect(0, 0, c.width, c.height)
    ctx.fillStyle = ctx.strokeStyle = 'white'
    ctx.lineJoin = 'round'
    ctx.fill(path, index === 0 ? 'evenodd' : 'nonzero')
    ctx.lineWidth = padding
    ctx.stroke(path)
    if (index === 0 && padding < 1) {
      const join = ctx.createLinearGradient(1164, 0, 1214, 0)
      join.addColorStop(0, 'rgba(0,0,0,0)')
      join.addColorStop(1, 'black')
      ctx.fillStyle = join
      ctx.fillRect(1164, 630, 100, 190)
    }
    const map = new T.CanvasTexture(c)
    map.anisotropy = 4
    return map
  }
  const mask = stencil(5)
  const surface = new T.MeshBasicMaterial({
    map: tex,
    alphaMap: stencil(0.85),
    transparent: true,
    alphaTest: 0.03,
    depthTest: false,
    depthWrite: false,
    side: T.FrontSide,
  })
  return { ...def, mask, surface }
}

// The lash follows the curved lid across the eye. Paint it in the skinned
// surface's coordinates, so its two corners stay attached while the head turns.
export function eyelids(index) {
  const reader = index === 0
  return `
   if(incident>.001){
     vec2 eye=(p-vec2(${reader ? '1098.,218.' : '363.,172.'}))/vec2(20.,7.);
     float mask=1.-smoothstep(.12,1.,dot(eye,eye));
     vec2 gaze=vec2(${reader ? '1.8,2.' : '3.,-1.'});
     vec3 iris=texture2D(map,vMapUv+gaze*vec2(-1.,1.)/vec2(1672.,941.)*incident).rgb;
     diffuseColor.rgb=mix(diffuseColor.rgb,iris,mask);
   }
   if(closure>0.001){
     float a=(p.x-${reader ? '1078.' : '337.'})/${reader ? '44.' : '53.'};
     if(a>.0&&a<1.){
       float arch=4.*a*(1.-a);
       float chord=${reader ? '224.-17.8*a' : '171.+6.*a'};
       float up=chord-${reader ? '1.8' : '11.5'}*arch;
       float down=chord+${reader ? '11.6' : '6.8'}*arch;
       float seam=mix(up,down,closure);
       if(p.y>up-7.&&p.y<seam+3.){
         float fade=smoothstep(.02,.14,a)*(1.-smoothstep(.86,.99,a));
         float fold=smoothstep(up-7.,up-1.,p.y)*(1.-smoothstep(seam+1.,seam+3.,p.y));
         float skinY=up-5.-max(0.,seam-p.y)*.36;
         vec3 tone=texture2D(map,vec2(vMapUv.x,1.-skinY/941.)).rgb;
         float rim=(1.-smoothstep(.7,2.8,abs(seam-p.y)))*arch;
         vec3 closed=mix(tone*vec3(.98,.89,.78),vec3(.116,.054,.032),rim);
         diffuseColor.rgb=mix(diffuseColor.rgb,closed,fade*fold*smoothstep(0.,.32,closure));
       }
     }
   }
 `
}
