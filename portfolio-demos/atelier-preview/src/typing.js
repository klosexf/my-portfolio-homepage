import { manuscript } from './story.js'
import * as T from 'three'
import { ramp, keys } from './pose.js'

// Share the editor's baselines with the first rows leaving the glass.
export const editorGrid = { height: 680, baseline: 53, lineHeight: 46.5, midline: 11 }
const lines = [
  'import SwiftUI',
  '',
  'struct Today: View {',
  '  @State var done = false',
  '  let task = "' + manuscript + '"',
  '  var body: some View {',
  '    Button {',
  '      done.toggle()',
  '    } label: {',
  '      Text(done ? "✓" : task)',
  '    }',
  '  }',
  '}',
]

// Perspective-correct text on the laptop's own glass. Keep the reflections
// from the painted right edge, where the loose curls cross the bezel.
export function makeEditor() {
  const sheet = document.createElement('canvas')
  sheet.width = 1056
  sheet.height = editorGrid.height
  const g = sheet.getContext('2d')
  const texture = new T.CanvasTexture(sheet)
  texture.anisotropy = 4
  const tokens =
    /("[^"]*"|@State|\b(?:SwiftUI|Today|View|Text|Button|var|struct|some|false|import|label|toggle)\b)/g
  function tint(word) {
    if (word[0] === '"') return '#f6d397'
    if (/^(SwiftUI|View|Today|Button|Text|toggle)$/.test(word)) return '#b7c7dc'
    if (/^(var|struct|some|false|import|label|@State)$/.test(word)) return '#eeb270'
    return '#f2d9ad'
  }
  const caret = new T.Vector2()
  const nib = new T.Vector2()
  let previous = -1
  function set(p) {
    let n = 0
    for (const { down, end } of keys) {
      if (p <= down) break
      n += Math.round((end - n) * ramp(down, down + 0.023, p))
    }
    if (p >= keys[keys.length - 1].down) n = 40
    if (n === previous) return
    previous = n
    g.fillStyle = '#20232d'
    g.fillRect(0, 0, sheet.width, sheet.height)
    const glow = g.createLinearGradient(0, 0, 920, 550)
    glow.addColorStop(0, '#66524038')
    glow.addColorStop(0.45, '#13162078')
    glow.addColorStop(1, '#55422d26')
    g.fillStyle = glow
    g.fillRect(0, 0, 1056, 680)
    g.fillStyle = '#e7c99224'
    g.fillRect(0, 448, 1056, 47)
    g.font = '31px Menlo,monospace'
    lines.forEach((line, i) => {
      let x = 91,
        y = editorGrid.baseline + i * editorGrid.lineHeight
      g.fillStyle = '#858692'
      g.fillText(String(i + 1).padStart(2), 19, y)
      const text = i === 9 ? line.slice(0, n) : line
      for (const token of text.split(tokens)) {
        g.fillStyle = tint(token)
        g.fillText(token, x, y)
        x += g.measureText(token).width
      }
      if (i === 9) {
        g.fillStyle = '#ffe689'
        g.fillRect(x + 3, y - 28, 4, 34)
        // Inverse of displayShader's projection, in the painting's coordinates.
        const c = (x + 5) / sheet.width,
          r = (y - editorGrid.midline) / sheet.height
        nib.set(c, r)
        caret.set(714 + 21 * r + c * (490 + 6 * r), 351 - 4 * c + r * (299 - 12 * c))
      }
    })
    if (p >= keys[keys.length - 1].down) {
      g.fillStyle = '#efc987'
      g.font = '26px Menlo,monospace'
      g.fillText('✓  WidgetToDo   /   Running', 533, 642)
    }
    texture.needsUpdate = true
  }
  set(0)
  return { texture, set, caret, nib }
}
export const displayShader = `
  vec2 pt=vec2(vMapUv.x,1.-vMapUv.y)*vec2(1672.,941.);
  float exposedGlass=0.;
  float r=(pt.y-351.+(pt.x-714.)*.008)/299.;
  float c=(pt.x-714.-21.*r)/(490.+6.*r);
  r=(pt.y-351.+4.*c)/(299.-12.*c);
  if(c>=0.&&c<1.&&r>=0.&&r<1.){
    // Warm curls, the red cuff and the knuckles are in front of the
    // display. Take their silhouette from the original painting, before
    // introducing amber type, reflections or the copperpoint treatment.
    float curls=smoothstep(.837,.874,c)*(1.-smoothstep(.435,.523,r));
    float cuff=smoothstep(.649,.704,c)*smoothstep(.68,.737,r);
    float warm=smoothstep(.065,.235,diffuseColor.r-diffuseColor.b);
    exposedGlass=1.-max(curls,cuff)*warm;
    float shade=smoothstep(.0,.015,min(c,r))*(1.-smoothstep(.77,.965,c));
    shade*=(1.-smoothstep(.958,1.,r))*(1.-smoothstep(1.39,1.52,c*.84+r));
    vec3 text=texture2D(glass,vec2(c,1.-r)).rgb;
    // The final keystroke catches the light where the ink will spread.
    if(stroke>0. && stroke<1.){
      vec2 nib=(vec2(c,r)-nibUV)*vec2(1.61,1.);
      float row=exp(-abs(nib.y)*36.);
      float light=exp(-length(nib)*13.)+.26*row*exp(-abs(nib.x)*3.);
      float ink=smoothstep(.35,.71,text.r);
      vec3 key=vec3(1.,.57,.164)*sin(stroke*3.14159);
      text+=(1.-text)*key*(.94*light+.54*ink*row);
    }
    float grain=fract(sin(dot(floor(pt),vec2(53.9,17.8)))*749.75);
    diffuseColor.rgb=mix(diffuseColor.rgb,text+(grain-.5)*.027,shade*exposedGlass);
  }
`
