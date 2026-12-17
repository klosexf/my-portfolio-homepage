import { sweep } from './movement.js'

// Only the code and the desktop task share a string. The three exhibits
// stay independent, even when entered directly from a chapter link.
export const manuscript = '回复今晚的看展邀请'
const address = '水边画廊，第三道拱门'
const recent = '好的，收到。'
export function clipboard(html) {
  // Retain the Mac demo's search, selection, keyboard and paste actions.
  return html
    .replace('release-notes.md', '今晚看展.md')
    .replace('# V0.2 发布清单', '# 今晚的画展')
    .replace('- DMG 挂到 README 顶部', '时间 · 晚上六点')
    .replace('- 更新截图与徽章', '地址')
    .replace('钉钉 · 运维群', '钉钉 · 看展小组')
    .replace('张工 10:24', '小张 16:24')
    .replaceAll('部署脚本已推送到 staging，等 CI 跑完通知我', recent)
    .replace('部署脚本已推送到 staging 等 ci 跑完通知我', recent)
    .replace('19 字', recent.length + ' 字')
    .replaceAll('把鼠标滑到刘海，试一试。', address)
    .replace('把鼠标滑到刘海 试一试', address)
    .replace('11 字', address.length + ' 字')
    .replace(
      "const cards = $$('#clipList .card');",
      () => `const clips=$('#clipList')
 clips.insertBefore(clips.querySelector('[data-src="备忘录"]'),clips.children[1])
 const cards = $$('#clipList .card');`,
    )
    .replace(
      /    await sleep\(750\);[\s\S]*?\/\* ③ 面板从刘海落下 \*\//,
      `    placeCursor(487,13)
    camGlint()`,
    )
    .replace("await typeSearch('github', g)", "await typeSearch('画廊', g)")
    .replace(
      /    \/\* ⑤ 清空搜索 \*\/[\s\S]*?    selectCard\(visibleCards\(\)\[0\]\);/,
      `    selectCard(visibleCards()[0]);`,
    )
    .replace('useCard(cards[0]);', 'useCard(cards[1]);')
    .replace('pasteEditor(cards[0].dataset.paste)', 'pasteEditor(cards[1].dataset.paste)')
    .replace('await sleep(1600)', 'await sleep(1160)')
    .replace('64, 262, 820', '64, 262, 560')
    .replace('116, 316, 780', '116, 316, 450')
    .replace('await sleep(1150)', 'await sleep(1800)')
    .replace("cards[0].classList.add('sel');", "cards[1].classList.add('sel');")
}

export function taskExample(html) {
  return html
    .replaceAll('写产品周报', manuscript)
    .replace('商业变现', '生活')
    .replace('25 分钟', '5 分钟')
}

export function todo(html) {
  return taskExample(html)
    .replace('已同步</span>', '待回复</span>')
    .replace(
      /  if \(!reduceMotion\)\{\s*play\(\);[\s\S]*?  \/\* ---------- 鼠标视差[\s\S]*?\n\}\)\(\);/,
      `
 stage.classList.add('in')
 let done=false
 let pendingRow=0
 function positionRow(){
   cancelAnimationFrame(pendingRow)
   const b=row1.getBoundingClientRect()
   // A newly inserted frame can report an empty row before the first layout.
   if (!b.width || !b.height) {
     pendingRow=requestAnimationFrame(positionRow)
     return
   }
   const c=cb1.getBoundingClientRect()
   parent.postMessage({atelierTask:[b.left/innerWidth,b.top/innerHeight,b.width/innerWidth,b.height/innerHeight],
     taskInk:[(c.left+c.width/2)/innerWidth,(c.top+c.height/2)/innerHeight,c.width/2/innerWidth]},'*')
 }
 function showDone(){
   row1.classList.toggle('done',done)
   row1.querySelector('.sync').textContent=done?'已完成':'待回复'
   ftTx.textContent=done?'看展邀请 · 已完成':'回完消息，勾掉第一条待办。'
   positionRow()
 }
 window.addEventListener('message',e=>{
   if(e.source!==parent||typeof e.data?.atelierDone!=='boolean')return
   // The parent acknowledges row measurements with the current state.
   // Re-measure only on a change, otherwise the two frames echo forever.
   if (e.data.atelierDone===done) return
   done=e.data.atelierDone
   showDone()
 })
 showDone()
 new ResizeObserver(positionRow).observe(document.body)
 window.addEventListener('resize',positionRow)
})();`,
    )
}

export function installThread() {
  const layer = document.createElement('div')
  layer.className = 'thread received'
  layer.ariaHidden = 'true'
  layer.innerHTML =
    '<div class="cue"><i></i><small></small></div><div class="verse">今晚的画展，地址再发我一下？</div>'
  document.querySelector('#tour').append(layer)
  const cue = layer.querySelector('small')
  return function thread(p) {
    const f = p - 2
    const opacity = sweep(f, 0.193, 0.287) * (1 - sweep(f, 0.423, 0.512))
    layer.hidden = opacity <= 0
    if (layer.hidden) return
    const label = f < 0.365 ? '朋友发来消息' : '朋友发来消息　 /　 已读'
    if (cue.textContent !== label) cue.textContent = label
    const mobile = innerWidth <= innerHeight
    const y = (mobile ? 72 : 49) + 2 * (1 - opacity)
    layer.style.opacity = opacity
    layer.style.transform =
      'translate3d(' + (mobile ? 50 : 73) + 'vw,' + y + 'vh,0) translate(-50%,-50%)'
  }
}
