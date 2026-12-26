import { clipboard, todo, manuscript } from './story.js'
import { finalChapters } from './final-chapters.js'
import { installPicks } from './picks.js'
import { readDemo, reveal } from './assets.js'

// This local clock runs inside the isolated demo document. The gallery originals
// also use rAF and WAAPI, so pausing CSS alone would advance their stories.
function clock() {
  // WebKit can scroll the parent natively over a pointer-inert iframe,
  // bypassing its wheel handler. Keep this area in the wheel event region.
  // The final exhibit also contains a scrollable statistics list.
  window.addEventListener(
    'wheel',
    (event) => {
      if (!event.ctrlKey && event.deltaY && !event.target.closest?.('.stats-body')) event.preventDefault()
    },
    { passive: false },
  )
  let nextId = 0,
    elapsed = 0,
    previous = 0,
    stopped = false,
    frozen = []
  const queue = new Map()
  const nativeFrame = requestAnimationFrame.bind(window)
  const cancel = cancelAnimationFrame.bind(window)
  let frameId
  function request(fn, delay, repeat) {
    const id = ++nextId
    queue.set(id, { fn, due: elapsed + delay, repeat })
    return id
  }
  window.setTimeout = (fn, delay = 0) => request(fn, delay, 0)
  window.setInterval = (fn, delay = 1) => request(fn, delay, delay)
  window.requestAnimationFrame = (fn) => request(fn, 0, 0)
  window.clearInterval = window.clearTimeout = window.cancelAnimationFrame = (id) => queue.delete(id)
  window.sceneTime = () => elapsed
  function tick(now) {
    if (stopped) return
    if (previous) elapsed += Math.min(200, now - previous)
    previous = now
    for (const [key, job] of [...queue]) {
      if (job.due > elapsed || !queue.has(key)) continue
      if (job.repeat) job.due = elapsed + job.repeat
      else queue.delete(key)
      job.fn(elapsed)
    }
    frameId = nativeFrame(tick)
  }
  frameId = nativeFrame(tick)
  window.addEventListener('message', (e) => {
    if (
      e.source !== parent ||
      typeof e.data?.atelierPaused !== 'boolean' ||
      stopped === e.data.atelierPaused
    )
      return
    stopped = e.data.atelierPaused
    if (stopped) {
      cancel(frameId)
      frozen = document.getAnimations().filter((a) => a.playState === 'running')
      frozen.forEach((a) => a.pause())
    } else {
      frozen.forEach((a) => a.play())
      previous = 0
      frameId = nativeFrame(tick)
    }
  })
}
const base = '<script>(' + clock.toString() + ')()</script>'
// Preserve the choreography and real interface of the three existing demos.
// Keep these presentations self-contained and don't let mock typing steal focus.
function compose(html, styles) {
  return html
    .replace(/<link [^>]*fonts\.[^>]*>/g, '')
    .replaceAll('performance.now()', 'window.sceneTime()')
    .replaceAll('if (FINE) searchInput.focus({ preventScroll: true });', '')
    .replace('</head>', () => '<style>' + styles + '</style>' + base + '</head>')
}
const formatDemo = {
  timeglow: (timeglow) => compose(timeglow, '.demo-canvas .demo-desktop .demo-cursor{display:none!important}')
    .replace('data-demo data-laptop-demo', 'data-demo data-laptop-demo data-manual')
    .replace('</body>', () => '<script>(' + connectClock.toString() + ')()</script></body>'),
  repaste: (repaste) => compose(
    clipboard(repaste),
    `
    .screen{cursor:default}
    .win{opacity:.95}
    .screen.dims .win{opacity:.52}
    .screen{transition:scale .72s cubic-bezier(.21,.66,.24,1)}
    .screen.dims{scale:1.08;transform-origin:50% 0}
    .screen.dims .cl{font-size:15.5px}
    .card .cl.hl{font-size:15px}
    @media(max-width:1000px) and (max-aspect-ratio:1.3){
      .screen.dims{scale:1.46}
      .screen:not(.dims) .win{scale:1.14}
      .win-chat{transform-origin:right center}
      .win-editor{transform-origin:left center}
    }
    @media(prefers-reduced-motion:reduce){.screen{transition:none}}

  `,
  ),
  // The outer plate already animates the window in. A second fade would
  // show an empty desk until after the transition finished.
  task: (widget) => compose(
    todo(widget),
    `
    .wg-wrap{opacity:1;transform:none}
    .widget{box-shadow:0 12px 35px #55361345,inset 0 0 0 1px #9b8e7145}
    .anno,.notion-chip,#row1 .row-acts{display:none}
    #row1 .t{white-space:normal;line-height:1.5;font-size:15px}
    #row1 .cbx{border-color:#b9914c}
    #row1 .sync{opacity:1}
    .stage{scale:1.115}
    @media(max-width:900px){.stage{scale:1.18}}
  `,
  ),
}
// Keep the native Timeglow buttons, reminder and statistics fully interactive.
function connectClock() {
  const canvas = document.querySelector('.demo-canvas')
  const go = n => document.querySelector('[data-go="' + n + '"]').click()
  const report = () => parent.postMessage({ hourStep: Number(canvas.dataset.step) }, '*')
  new MutationObserver(report).observe(canvas, { attributes: true, attributeFilter: ['data-step'] })
  let touched = false
  document.addEventListener('pointerdown', () => { touched = true })
  document.addEventListener('keydown', () => { touched = true })
  window.addEventListener('message', e => {
    if (e.source !== parent || ![0,1,2,3].includes(e.data?.hourChoice)) return
    touched = true
    go(e.data.hourChoice)
  })
  // The parent owns page navigation. The statistics list keeps its own scrolling.
  window.addEventListener('wheel', e => {
    if (e.ctrlKey || !e.deltaY || e.target.closest('.stats-body')) return
    parent.postMessage({ hourWheel: e.deltaY, units: e.deltaMode }, '*')
  }, { passive: true })
  report()
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) go(1)
  else setTimeout(() => { if (!touched) go(1) }, 720)
}
const plates = [
  {
    key: 'uipicks',
    title: 'UI<em>picks</em>',
    theme: 'music',
    category: 'UI 设计资源导航',
    heading: '查找界面、组件和动效案例。',
    detail: '她把设计网站 Dribbble 加进「我的收藏」。下次找按钮灵感，直接从这里打开。',
  },
  {
    key: 'repaste',
    title: 'Re<em>paste</em>',
    theme: 'atlas',
    category: '剪贴板管理',
    heading: '找回复制记录，回车粘贴。',
    detail: '地址被「好的，收到」顶掉了。鼠标移到 Mac 刘海，搜「画廊」，就能把地址贴回笔记。',
  },
  {
    key: 'wtd',
    title: 'Widget<em>ToDo</em>',
    theme: 'garden',
    category: 'Notion 桌面小组件',
    heading: '在桌面勾选 Notion 待办。',
    detail: '试着勾掉「回复今晚的看展邀请」。用 WidgetToDo 在 Mac 上完成待办，Notion 里也会同步勾上。',
  },
  {
    key: 'timeglow',
    title: 'Time<em>glow</em>',
    theme: 'workshop',
    category: 'Mac 用时统计',
    heading: '自动统计应用和网站用时。',
    detail: '说好只看五分钟，怎么光浏览器就用了 48 分钟？点「统计」，看看时间都花在了哪儿。',
  },
  {
    key:'readless', title:'Read<em>less</em>', theme:'vellum', category:'Mac 听读助手',
    heading: '选中文字，按 ⌥R 朗读。',
    detail: '她想看日落，就让 Mac 读完这封信。点邀请函里的任意一句，从那里开始听。',
  },
  {
    key:'mindmap', title:'MindMap <em>AI</em>', theme:'damask', category:'AI 思维导图',
    heading: '把文档变成可编辑的导图。',
    detail: '文字、网页和 PDF 都能生成导图。点「查看议事录」对照原文，再试着修改一条决定。',
  },
]

export function installPerformances(catalog, open, canMove) {
  const panels = [...document.querySelectorAll('.plate')]
  let current = -1,
    frame,
    paused = false,
    blocked = false,
    exposed = false,
    manual = false
  const playerSources = {}
  async function prepare(scene) {
    if (scene === 1) {
      const photos = document.querySelectorAll('.picks-viewport picture, .flying-print picture')
      await Promise.all([...photos].map(async picture => {
        const source = picture.querySelector('source')
        source.srcset = source.dataset.srcset
        await reveal(picture.querySelector('img'))
      }))
    }
    if (scene === 8 || scene === 9) ending.prepareAudio()
    const key = { 3: 'repaste', 5: 'task', 7: 'timeglow' }[scene]
    if (!key || playerSources[key]) return
    playerSources[key] = formatDemo[key](await readDemo(key))
  }
  const buttons = []
  const steps = []
  window.addEventListener('message', e => {
    if (current !== 3 || e.source !== frame?.contentWindow) return
    if (Number.isInteger(e.data?.hourStep)) {
      steps.forEach((b, i) => b.setAttribute('aria-pressed', String(i === e.data.hourStep)))
    }
    if (Number.isFinite(e.data?.hourWheel) && !blocked && exposed) {
      const wheel = new WheelEvent('wheel', {deltaY:e.data.hourWheel,deltaMode:e.data.units, bubbles:true, cancelable:true})
      if (document.body.dispatchEvent(wheel)) window.scrollBy(0, e.data.hourWheel)
    }
  })
  let picks
  let done = false,
    task,
    resetTask
  function syncTask() {
    resetTask.disabled = !done
    task.setAttribute('aria-checked', String(done))
    frame?.contentWindow?.postMessage({ atelierDone: done }, '*')
  }
  window.addEventListener('message', (e) => {
    if (current !== 2 || e.source !== frame?.contentWindow) return
    const bounds = e.data?.atelierTask
    if (!Array.isArray(bounds) || bounds.length !== 4 || !bounds.every(Number.isFinite)) return
    const [left, top, width, height] = bounds.map((x) => x * 100 + '%')
    Object.assign(task.style, { left, top, width, height })
    const ink = e.data.taskInk
    if (Array.isArray(ink) && ink.length === 3 && ink.every(v => Number.isFinite(v) && v >= 0 && v <= 1))
      task.ink = ink
    task.hidden = false
    syncTask()
  })
  function sync() {
    if (!frame) return
    frame.contentWindow?.postMessage(
      { atelierPaused: !exposed || blocked || paused || document.hidden },
      '*',
    )
    const control = buttons[current]
    if (!control) return
    control.dataset.paused = String(paused)
    const label = paused ? '继续播放' : '暂停演示'
    control.setAttribute('aria-label', label)
    control.title = label
  }
  function remove() {
    frame?.remove()
    frame = null
    current = -1
  }
  function show(i, user = false) {
    let source = playerSources[i === 2 ? 'task' : plates[i].key]
    if (!source) return
    remove()
    current = i
    manual = user
    paused = false
    const info = plates[i]
    frame = document.createElement('iframe')
    frame.title = catalog[info.key].name + ' 操作动画'
    frame.tabIndex = i === 3 ? 0 : -1
    frame.setAttribute('sandbox', 'allow-scripts')
    frame.setAttribute('scrolling', 'no')
    task.hidden = true
    if (user && !canMove())
      source = source.replace(
        /(?:window\.)?matchMedia\(["']\(prefers-reduced-motion: reduce\)["']\).matches/g,
        'false',
      )
    frame.srcdoc = source
    frame.onload = sync
    panels[i].querySelector('.live').append(frame)
    sync()
    panels[i].classList.toggle('static-playback', !canMove() && !manual)
  }
  for (const [i, info] of plates.entries()) {
    const panel = panels[i],
      item = catalog[info.key]
    const isPicks = info.key === 'uipicks'
    const href = new URL(
      item.href,
      new URL('../../', document.documentElement.dataset.source || document.baseURI),
    )
    panel.classList.add(info.theme)
    panel.innerHTML = `
      <button class="turn" aria-label="转动${['红色耳机', '黄铜浑仪', '怀表', '沙漏','火漆印章','拱廊模型'][i]}，可左右拖动" title="拖动旋转，或轻点转一圈"></button>
      <div class="caption">
        <div class="tag"><b></b>作品 0${i + 1} <span>/</span> ${info.category}</div>
        <h2 id="work-${i}">${info.title}</h2>
        <p class="maxim">${info.heading}</p>
        <p class="notes">${info.detail}</p>
        ${isPicks ? '' : `<a class="visit" href="${href}" target="_blank" rel="noopener">产品详情<svg><use href="#up-right"/></svg></a>`}
      </div>
      <div class="specimen">
        <div class="live" inert></div>
        <div class="deck" role="group" aria-label="${item.name} 演示控制">
          ${i < 2 ? '<button class="playback circle" aria-label="暂停演示"><svg><use href="#pause"/></svg><svg><use href="#play"/></svg></button>' : ''}
          ${i === 5 ? '<button class="view-letter">查看议事录</button>' : ''}
          ${i !== 3 ? '<button class="restart" title="重新演示" aria-label="重新演示"><svg><use href="#redo"/></svg></button>' : ''}
          <span></span>
          ${isPicks
            ? `<a class="enlarge" href="${href}" target="_blank" rel="noopener" aria-label="体验官网（在新标签页打开 UIpicks）">体验官网<svg><use href="#up-right"/></svg></a>`
            : `<button class="enlarge" aria-label="观看 ${item.name} 完整演示">完整演示<svg aria-hidden="true"><use href="#play"/></svg></button>`}
        </div>
      </div>`
    if (!isPicks)
      panel.querySelector('.enlarge').onclick = () => open(Object.keys(catalog).indexOf(info.key))
    if (i === 2) {
      task = document.createElement('button')
      task.className = 'story-task'
      task.setAttribute('role', 'checkbox')
      task.setAttribute('aria-label', manuscript)
      task.hidden = true
      task.onclick = () => {
        done = !done
        syncTask()
        document.dispatchEvent(new Event('ateliercheck'))
      }
      panel.querySelector('.live').removeAttribute('inert')
      panel.querySelector('.live').append(task)
      resetTask = panel.querySelector('.restart')
      resetTask.title = '重置待办'
      resetTask.setAttribute('aria-label', resetTask.title)
      resetTask.disabled = true
      resetTask.onclick = () => {
        done = false
        syncTask()
      }
      continue
    }
    if (i === 3) {
      const screen = panel.querySelector('.live')
      screen.inert = false
      const bar = panel.querySelector('.deck')
      const strip = document.createElement('div')
      strip.className = 'hour-steps'
      for (const [n, label] of ['书签', '概览', '提醒', '统计'].entries()) {
        const button = document.createElement('button')
        button.textContent = label
        button.setAttribute('aria-pressed', 'false')
        button.onclick = () => frame?.contentWindow?.postMessage({hourChoice:n}, '*')
        steps.push(button)
        strip.append(button)
      }
      bar.prepend(strip)
      continue
    }
    if (i>=4) {
      panel.querySelector('.live').inert=false
      if (info.key === 'mindmap') {
        const model = panel.querySelector('.turn')
        model.innerHTML = '<span class="model-arch" aria-hidden="true"><svg><use href="#spark"/></svg></span>'
        model.title = '轻点星光走进第三道门，拖动可旋转拱廊'
      }
      continue
    }
    if (isPicks) {
      picks = installPicks(panel, canMove, href)
      continue
    }
    buttons[i] = panel.querySelector('.playback')
    buttons[i].onclick = () => {
      paused = !paused
      sync()
    }
    panel.querySelector('.restart').onclick = () => show(i, true)
  }
  document.addEventListener('visibilitychange', sync)
  const ending=finalChapters(canMove)
  return {
    ending,
    prepare,
    placePrint(p) {
      picks.placePrint(p)
    },
    update(p, coverage) {
      // Prepare the plate below the fold. Wait for the window to be
      // legible before starting the demo, even on very slow scrolls.
      ending.page(p,coverage)
      const ready = coverage >= 0.85
      if (ready !== exposed) {
        exposed = ready
        sync()
      }
      const i = Math.min(plates.length - 1, Math.floor(p / 2))
      const distance = Math.abs(p - (2 * i + 1))
      if (i > 0 && i<4 && distance < (p < 2 * i + 1 ? 0.735 : 0.965) && current !== i) show(i)
      else if (current !== -1 && Math.abs(p - (2 * current + 1)) > 0.985) remove()
    },
    block(value) {
      blocked = value
      picks.block(value)
      ending.block(value)
      sync()
    },
    refresh() {
      if (current !== -1) show(current)
      picks.refresh()
    },
  }
}
