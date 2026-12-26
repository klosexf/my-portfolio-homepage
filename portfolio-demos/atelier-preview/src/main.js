import { portraitHeight, speaker, glassBounds } from './last-portraits.js'
import { dialMarks } from './dial-marks.js'
import { installThread } from './story.js'
import { transitionProgress, sweep, passageTravel, portraitMove } from './movement.js'
import { makeWheelStep, playheadAt } from './scroll.js'
import { installPerformances } from './performances.js'
import Lenis from 'lenis'
import { gsap } from 'gsap'
import { makeExhibition } from './atelier.js'
import { createQueue } from './loading.js'
import { reveal } from './assets.js'

const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)]
const canvas = $('#paint'),
  pictures = all('.pictures img'),
  tables = all('.tables img'),
  backdrops = pictures.flatMap((pic, i) => [pic, tables[i]]),
  scenes = all('.scene')
const last = scenes.length - 1
const thread = installThread()
$('#tour').style.setProperty('--legs', scenes.length)
// The cover is a single interval before the numbered scenes. Their
// numbers, hash links and even/odd portrait and product pairs stay unchanged.
const front = $('.front')
const frontArt = $('.front-art')
const print = $('.live-print')
let exposureStart = -Infinity
const first = -1
const scrollPosition = (index) => Math.round(((index - first) * getLimit()) / (last - first))
const hotspot = $('#hotspot'),
  enterStudio = $('.enter-studio'),
  trail = $('.trail'),
  discover = $('.discover'),
  guide = $('#guide')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const mouse = { x: 0, y: 0, turns: tables.map(() => ({ angle: 0 })) },
  target = { x: 0, y: 0 }
const clamp = gsap.utils.clamp(0, 1)
const ease = (x) => {
  x = clamp(x)
  return x * x * (3 - 2 * x)
}
const lerp = (a, b, p) => a + (b - a) * p
const canMove = () => !reduced.matches
const traveling = p => portraitMove(Math.floor(p)) || (p >= 8 && p < 9)
const wheelStep = makeWheelStep(first, last)
const travel = new Lenis({
  smoothWheel: canMove(),
  lerp: 0.29,
  autoRaf: false,
  virtualScroll(input) {
    const { event, deltaY } = input
    if (event.type !== 'wheel' || !deltaY || event.ctrlKey || blocked || !canMove()) return
    // Reverse from the visible frame, without finishing the old wheel movement.
    if ((travel.targetScroll - travel.animatedScroll) * deltaY < 0)
      travel.scrollTo(scrollY, { immediate: true })
    travel.options.lerp = traveling(progress) ? .148 : .29
    input.deltaY = wheelStep(deltaY, event.timeStamp, travel.targetScroll, travel.limit)
    // A zero delta would otherwise fall through to the browser's native scroll.
    if (!input.deltaY && event.cancelable) event.preventDefault()
  },
})
let blocked = false,
  rendering,
  focusIndex = -1,
  progress = first,
  active = -2,
  dirty = true,
  clock = 0,
  quality = 1
let smoothTarget = null
let queue, pendingTarget = null
const notice = $('#preparing')
let noticeTimer = 0
function preparing(waiting, requested = progress) {
  if (!waiting) {
    if (!noticeTimer) return
    clearTimeout(noticeTimer)
    noticeTimer = 0
    notice.hidden = true
    return
  } else if (!noticeTimer) {
    noticeTimer = setTimeout(() => { notice.hidden = false }, 350)
  }
  if (!notice.hidden) {
    const failed = pendingTarget === null
      ? queue.hasFailure(requested)
      : queue.hasFailure(progress, pendingTarget)
    const label = failed ? '画面加载失败，点此重试' : '正在准备画面…'
    if (notice.disabled !== !failed) notice.disabled = !failed
    if (notice.textContent !== label) notice.textContent = label
  }
}
notice.onclick = () => queue.retry()
const getLimit = () => Math.max(document.documentElement.scrollHeight - innerHeight, 1)
let frameLimit = getLimit()
let frameY = scrollY
function playhead() {
  if (getLimit() !== frameLimit) resize()
  frameY = scrollY
  // Use continuous camera travel during the dive. Rounding a wheel to
  // device pixels is visible as a step when a pillar is next to the lens.
  const y=travel.isScrolling==='smooth' && traveling(progress) ? travel.animatedScroll : frameY
  return playheadAt(clamp(y / frameLimit) * (last - first) + first)
}
const { catalog, panels, takeSelection } = window.atelierNavigation
const tools = Object.values(catalog)
const runningTitle = $('.work-title')
all('.front-lower nav button').forEach((button, i) => {
  button.querySelector('i').textContent = tools[i].task
})
const performances = installPerformances(catalog, (i) => panels.showDemo(i), canMove)
const showHours = dialMarks()
// Keep vertical swipes available to the page while the props turn horizontally.
for (const [index, handle] of all('.turn').entries()) {
  const state = mouse.turns[index]
  const gate = handle.querySelector('.model-arch')
  const tau = 2 * Math.PI
  let drag = null,
    pressedGate = false,
    moved = false
  handle.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || !canMove()) return
    gsap.killTweensOf(state)
    drag = { x: e.clientX, angle: state.angle, id: e.pointerId, width: handle.offsetWidth }
    // Pointer capture routes the eventual click to the handle, even on the arch.
    pressedGate = gate?.contains(e.target)
    moved = false
    handle.setPointerCapture(e.pointerId)
  }
  handle.onpointermove = (e) => {
    if (!drag || e.pointerId !== drag.id) return
    const dx = e.clientX - drag.x
    if (Math.abs(dx) > 4) moved = true
    if (moved) state.angle = drag.angle + (dx / drag.width) * Math.PI
  }
  function turnTo(angle, duration) {
    gsap.to(state, {
      angle,
      duration,
      ease: 'power2.inOut',
      overwrite: true,
      onComplete: () => {
        state.angle = 0
      },
    })
  }
  handle.onlostpointercapture = (e) => {
    if (!drag || drag.id !== e.pointerId) return
    drag = null
    turnTo(Math.round(state.angle / tau) * tau, 0.85)
  }
  handle.onclick = (e) => {
    if ((e.detail && moved) || !canMove()) return
    if (e.detail && pressedGate) return panels.showTicket()
    turnTo((Math.floor(state.angle / tau + 0.5) + 1) * tau, 1.85)
  }
}
panels.connect(
  gsap,
  (lock) => {
    performances.block(lock)
    blocked = lock
    if (lock) {
      pendingTarget = null
      preparing(false)
      smoothTarget = null
      travel.stop()
      document.documentElement.style.overflow = 'hidden'
    } else {
      document.documentElement.style.overflow = ''
      travel.start()
      dirty = true
    }
  },
  canMove,
)
function go(index) {
  if (blocked) return
  const destination = Math.min(last, Math.max(first, index))
  if (!queue.check(progress, destination)) {
    pendingTarget = destination
    preparing(true)
    return
  }
  pendingTarget = null
  preparing(false)
  smoothTarget = destination
  const y = scrollPosition(smoothTarget)
  if (y === scrollY && !travel.isScrolling) {
    smoothTarget = null
    return
  }
  dirty = true
  const from = Math.round(progress)
  const adjacent = Math.abs(index - from) === 1 && Math.abs(scrollY - scrollPosition(from)) <= 1
  const lower = Math.min(index, from)
  const portraitDuration = adjacent && lower === 4 ? 6.35 : traveling(lower) ? 5.6 : 4.8
  travel.scrollTo(y, {
    duration:
      Math.abs(index - progress) > 1.1
        ? 2.65
        : Math.min(index, progress) < -0.001
          ? 4.8
          : Math.floor(Math.min(progress, index) + 0.001) % 2 === 0
            ? portraitDuration
            : 3.28,
    easing: adjacent
      ? (x) => index > from ? passageTravel(from, x) : 1 - passageTravel(index, 1 - x)
      : (x) => sweep(x, 0, 1, .225, .39),
    immediate: reduced.matches,
    force: true,
    onComplete: () => {
      smoothTarget = null
      dirty = true
    },
  })
}
function advance() {
  if (active === last) panels.showIndex()
  else go(active + 1)
}
for (const el of all('[data-go]')) el.onclick = () => go(+el.dataset.go)
discover.onclick = advance
hotspot.onclick = () => go(active + 1)
window.addEventListener('keydown', (e) => {
  if (blocked || e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement) return
  const cursor = pendingTarget ?? smoothTarget ?? active
  const destinations = {
    ArrowRight: cursor + 1,
    ArrowLeft: cursor - 1,
    PageDown: cursor + 1,
    PageUp: cursor - 1,
    Home: first,
    End: last,
  }
  if (e.key in destinations) {
    e.preventDefault()
    go(destinations[e.key])
  }
})
// A wheel or touch interrupt only cancels a programmed passage. There is
// no snap timer or secondary camera integrator after manual scrolling.
for (const type of ['wheel', 'touchstart', 'pointerdown']) {
  window.addEventListener(
    type,
    (event) => {
      if (event.target === notice) return
      if (pendingTarget !== null) {
        pendingTarget = null
        preparing(false)
      }
      if (smoothTarget !== null) {
        travel.scrollTo(scrollY, { immediate: true, force: true })
        smoothTarget = null
        dirty = true
      }
    },
    { passive: true, capture: true },
  )
}
window.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch' || blocked) return
  target.x = (e.clientX / innerWidth) * 2 - 1
  target.y = 1 - (e.clientY / innerHeight) * 2
})
document.addEventListener('pointerleave', () => {
  target.x = target.y = 0
})

const glassSwitch = $('.glass-switch')
glassSwitch.onclick = () => {
  if (!canMove() || !rendering) return
  const reverse = glassSwitch.getAttribute('aria-pressed') !== 'true'
  glassSwitch.setAttribute('aria-pressed', String(reverse))
  glassSwitch.title = reverse ? '回到黄昏' : '让画中的时光倒流'
  glassSwitch.setAttribute('aria-label',glassSwitch.title)
  gsap.to(mouse, { dawn: reverse ? 1 : 0, duration: 1.85, overwrite: 'auto', ease: 'power2.inOut' })
}
mouse.dawn = 0
const painting = { mix: 0, x: 0.8, y: 0.96 }
print.onclick = () => {
  if (!canMove() || blocked || print.hidden || clock - exposureStart < 1.65) return
  exposureStart = clock
  dirty = true
}
function mark(index) {
  if (active === index) return
  active = index
  document.body.dataset.scene = index
  document.body.classList.toggle('light', index === 4)
  document.body.classList.toggle('exhibit', index % 2 === 1)
  document.body.classList.toggle('ivory', index === 1 || index === 5 || index === 9)
  runningTitle.hidden = index === first
  if (index === first) return
  const item = tools[Math.floor(index / 2)]
  runningTitle.querySelector('b').textContent = item.name
  runningTitle.querySelector('span').textContent = item.task
  const atEnd = index === last
  discover.classList.toggle('collection', atEnd)
  const hasPrimary = [2, 4, 8].includes(index)
  const action = atEnd ? '回看六款工具' : index % 2 ? '下一款 · ' + tools[(index + 1) / 2].name : item.next
  guide.textContent = hasPrimary ? '下滑看演示' : action
  discover.setAttribute('aria-label', atEnd ? '打开快速体验，回看六款工具' : action)
  if (index % 2 === 0) {
    const hint = ['走进 UIpicks', '观看 Repaste 演示', '观看 WidgetToDo 演示', '观看 Timeglow 演示','观看 Readless 演示','观看 MindMap AI 演示'][index / 2]
    hotspot.setAttribute('aria-label', hint)
    hotspot.querySelector('span').textContent = hint
  }
}
function layout(p) {
  const play = reduced.matches ? Math.round(p) : p
  thread(play)
  const opening = play < 0
  const effective = Math.max(0, play)
  const intro = 1 + play
  const studio = opening ? sweep(intro, 0.794, 0.995) : 1
  if (opening || front.style.visibility !== 'hidden') {
    const opacity = 1 - sweep(intro, 0.046, 0.208)
    front.style.visibility = opacity > 0 ? 'visible' : 'hidden'
    front.style.opacity = opacity
    front.style.setProperty('--drift', String(sweep(intro, 0, 0.42)))
    front.inert = opacity < 0.36
  }
  document.body.classList.toggle('at-cover', opening && studio < 0.65)
  frontArt.style.opacity = opening ? 1 - sweep(intro, 0.42, 0.82) : 0
  const slot = Math.min(last - 1, Math.floor(effective))
  const f = effective - slot
  const leaf = transitionProgress(slot, f)
  const paperIn = slot % 2 === 0
  const composited = rendering && !reduced.matches
  const next = leaf >= 0.5
  mark(opening && intro < 0.78 ? first : slot + Number(next))
  performances.update(effective, paperIn ? leaf : 1 - leaf)
  const proximity = Math.abs(effective - active)
  // Let the travelling lens pass under the masthead without lettering
  // colliding with the enlarged document. Keyboard focus stays available.
  const crossing=traveling(slot) && composited
  $('.mast').style.setProperty('--mast-ink',crossing ? 1-sweep(leaf,.047,.189)+sweep(leaf,.887,.978) : 1)
  const topPage = leaf > (slot === 8 ? 0.836 : paperIn ? 0.72 : 0.64) ? slot + 1 : slot
  const bottomPage = leaf > (paperIn ? 0.53 : 0.44) ? slot + 1 : slot
  document.body.classList.toggle('paper-top', [1,5,9].includes(topPage))
  document.body.classList.toggle('paper-bottom', [1,5,9].includes(bottomPage))
  for (let i = 0; i < scenes.length; i++) {
    const scene = scenes[i],
      distance = effective - i,
      exhibit = i % 2 === 1
    const present = i === slot || i === slot + 1
    const shift = i === slot + 1 ? 1 - leaf : -leaf
    if (i === 7 && (!composited || slot !== 6)) { scene.querySelector('.caption').style.opacity = ''; scene.querySelector('.deck').style.opacity = '' }
    let vis = 0
    if (present && exhibit) {
      if (!composited) vis = 1 - ease((Math.abs(distance) - 0.13) / 0.37)
      // The dark player materialises at the scale of the sunlit water.
      else if (slot === 8) vis = sweep(leaf, .684, .784)
      else if (slot===10) vis=sweep(leaf,.63,.97)
      else if (slot === 5) vis = 1 - sweep(leaf, 0, 0.245)
      else if (slot === 6) vis = sweep(leaf, .651, .831)
      else if (slot === 4) vis = sweep(leaf, .778, .87)
      else if (slot === 2) vis = sweep(leaf, .693, .91)
      else if (slot === 3) vis = 1 - sweep(leaf, .012, .258)
      else if (slot === 0) vis = sweep(leaf, .669, .824)
      else vis = 1 - sweep(leaf, .0, .209)
    } else if (present) {
      vis = i === slot ? 1 - ease((distance - 0.045) / 0.258) : sweep(leaf, 0.47, 0.965, 0.29, 0.43)
    }
    if (slot === 3 && i === 4 && composited) vis = sweep(leaf, 0.74, 0.996)
    if (present && i === 6 && composited) vis = slot === 5 ? sweep(leaf, 0.655, 0.99) : 1 - sweep(distance, 0.01, 0.212)
    if (present && (i===8||i===10) && composited) vis=i===slot ? 1-sweep(f,.013,.25) : sweep(leaf,.62,.97)
    if (opening) vis = i === 0 ? studio : 0
    if (vis <= 0) {
      if (!scene.inert) scene.inert = true
      scene.style.visibility = 'hidden'
      continue
    }
    scene.inert = vis < 0.7 || (exhibit && Math.abs(shift) > 0.09)
    scene.style.visibility = 'visible'
    scene.style.opacity = vis
    if (exhibit) {
      const demo = scene.querySelector('.specimen')
      if(!composited&&i===11)scene.querySelector('.live').style.opacity=1
      if (i === 1) {
        // Allow the print to land on its own. The rest of the browser
        // develops around it only once the back is near its final bounds.
        const landing = slot === 0 && composited
        demo.style.opacity = landing ? sweep(f, .803, .885) : 1
        scene.querySelector('.caption').style.opacity =
          landing ? sweep(f, .81, .921) : 1
        if (landing) {
          scene.style.transform = demo.style.transform = 'none'
          continue
        }
      }
      if (i === 3) {
        const landing = slot === 2 && composited
        scene.querySelector('.caption').style.opacity = landing ? sweep(leaf, .737, .965) : 1
        scene.querySelector('.deck').style.opacity = landing ? sweep(leaf, .81, .984) : 1
        if (landing) {
          // The camera is still backing away as the Mac comes into focus.
          // Let the type settle in its own place after the globe clears it.
          const depth = 1 - sweep(leaf, .615, .953, .34, .59)
          scene.style.transform = 'none'
          demo.style.transform = depth
            ? 'translate3d(0,' + (1.45 * depth) + 'vh,0) scale(' + (1 + .125 * depth) + ')'
            : 'none'
          continue
        }
      }
      if(i===9){
        const landing = slot===8 && composited
        const title = scene.querySelector('.caption')
        title.style.opacity=landing?sweep(leaf,.844,.985):1
        title.style.translate=landing ? '0 '+(3.5*(1-sweep(leaf,.789,.99)))+'vh' : ''
        scene.querySelector('.deck').style.opacity=landing?sweep(leaf,.842,.984):1
        if(!landing)demo.style.transformOrigin=''
      }
      if ((i===9||i===11) && composited && i===slot+1) {
        scene.style.transform='none'
        demo.style.transform='none'
        if(i===11) scene.querySelector('.live').style.opacity=leaf>=.933?1:0
        continue
      }
      if (i === 11) scene.querySelector('.live').style.opacity=''
      if (i === 7 && composited && slot===6) {
        scene.style.transform = 'none'
        const remaining = 1 - sweep(leaf, .317, .849)
        demo.style.transform = remaining ? 'scale('+(1-.065*remaining)+')' : 'none'
        demo.style.transformOrigin = '100% 50%'
        scene.querySelector('.caption').style.opacity = sweep(leaf, .779, .965)
        scene.querySelector('.deck').style.opacity = sweep(leaf, 0.71, 0.99)
        continue
      }
      if (i === 5) {
        const portal = composited && slot === 4
        scene.querySelector('.caption').style.opacity = portal ? sweep(leaf, .8, .96) : 1
        scene.querySelector('.deck').style.opacity = portal ? sweep(leaf, .77, .965) : 1
        if (portal) {
          scene.style.transform = 'none'
          const depth = 1 - sweep(leaf, .492, .934, .32, .57)
          demo.style.transform = depth ? 'scale(' + (1 - .189 * depth) + ')' : 'none'
          continue
        }
      }
      if (composited) {
        // The outgoing surface stays registered with the light originating
        // on the 3D prop. Only the demo eases back into the desk.
        scene.style.transform = 'none'
        const retreat = sweep(leaf, 0, 0.63)
        demo.style.transform =
          retreat === 0
            ? 'none'
            : 'perspective(1550px) rotateX(' + retreat * 4 + 'deg) scale(' + (1 - 0.072 * retreat) + ')'
        continue
      }
      const offset = shift * 0.22
      scene.style.transform = offset === 0 ? 'none' : 'translate3d(0,' + offset * 100 + '%,0)'
      demo.style.transform =
        offset === 0
          ? 'none'
          : 'translate3d(0,' + offset * 5 + 'vh,0) scale(' + (1 - 0.056 * Math.abs(offset)) + ')'
    } else {
      const offset = opening
        ? 4 * (1 - studio)
        : i === slot
          ? -distance * 19
          : (1 - leaf) * (composited ? 6 : 22)
      if(i===6 || i===8 || i===10) {
        scene.style.transform = 'none'
        scene.querySelector('.copy').style.translate = '0 ' + offset + 'vh'
      } else scene.style.transform = 'translate3d(0,' + offset + 'vh,0)'
    }
  }
  // A portrait can already be fully on screen a little before or after its
  // bookmark. Follow its interactive caption, but never show a cue in a blend.
  const portraitReady = !opening && active % 2 === 0 && !scenes[active].inert && (leaf === 0 || leaf === 1)
  const onPage = smoothTarget === null && (Number.isInteger(play) || portraitReady)
  enterStudio.hidden = !onPage || !opening
  trail.hidden = !onPage || opening
  performances.placePrint(play)
  if (!rendering || reduced.matches) {
    const z = Math.floor(effective)
    const mix = ease((effective - z - 0.15) / 0.7)
    // Desks are stacked as a group above portraits in the non-WebGL view.
    backdrops.forEach((pic, i) => {
      const weight = i === z ? 1 - mix : i === z + 1 ? mix : 0
      pic.style.opacity = i % 2 === 0 && weight > 0 ? 1 : weight
    })
  }
  hotspot.hidden = opening || active % 2 === 1 || !rendering || proximity > 0.18 || !canMove()
  hotspot.style.opacity = 1 - ease((proximity - 0.06) / 0.12)
  if (focusIndex !== active) {
    focusIndex = active
    dirty = true
  }
}
// The flat exhibition uses the original unprojected artwork. Match its
// object-fit crop for the listening and TV interactions without WebGL.
function fitStills() {
  const w=innerWidth,h=innerHeight
  for(const i of [8,10]){
    const H=h*portraitHeight(i,w/h),y=(h-H)*.286
    const [x0,y0,x1,y1]=glassBounds
    const s=Math.max(w/1672,H/941)
    const image=pictures[i/2]
    const pos=i===8?.81:.5
    image.style.objectPosition=pos*100+'% 50%'
    image.style.setProperty('--portrait-y',y+'px')
    image.style.setProperty('--portrait-h',H+'px')
    if(i===8){
      const sound=$('.speaker-touch')
      sound.style.setProperty('--still-x',(w-1672*s)*pos+speaker[0]*s+'px')
      sound.style.setProperty('--still-y',y+(H-941*s)/2+(speaker[1]+speaker[2])*s+'px')
      sound.style.setProperty('--still-w',3.15*speaker[2]*s+'px')
    }
    const spot=scenes[i].querySelector(i===8?'.seal-touch':'.television')
    spot.style.setProperty('--still-x',(w-1672*s)*pos+(i===8?499:(x0+x1)/2)*s+'px')
    spot.style.setProperty('--still-y',y+(H-941*s)/2+(i===8?615:(y0+y1)/2)*s+'px')
    spot.style.setProperty('--still-w',(x1-x0)*s+'px')
    spot.style.setProperty('--still-h',(y1-y0)*s+'px')
  }
}
fitStills()
function resize() {
  fitStills()
  quality = 1
  frames = totalTime = 0
  travel.resize()
  // Each chapter is measured in viewport heights. Opening the preview pane
  // can resize it just after a deep link, before the first WebGL frame.
  const limit = getLimit()
  if (frameLimit !== limit) {
    const fraction = clamp(frameY / frameLimit)
    const step = Math.round(fraction * (last - first))
    const atRest = Math.abs(frameY - step * frameLimit / (last - first)) <= 1
    const destination = smoothTarget
    frameLimit = limit
    frameY = atRest ? scrollPosition(first + step) : Math.round(fraction * limit)
    travel.scrollTo(frameY, { immediate: true, force: true })
    if (destination !== null && !blocked) go(destination)
  }
  rendering?.fit(quality)
  dirty = true
}
window.addEventListener('resize', resize)
reduced.addEventListener('change', () => {
  travel.options.smoothWheel = canMove()
  if (reduced.matches) {
    for (const img of backdrops)
      if (img.dataset.src && !img.getAttribute('src')) img.src = img.dataset.src
  }
  performances.refresh()
  dirty = true
})
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  rendering = null
  for (const img of backdrops) if (img.dataset.src) img.src = img.dataset.src
  document.body.classList.remove('rendering')
  dirty = true
})
canvas.addEventListener('webglcontextrestored', loadArt)
function loadArt() {
  queue?.dispose()
  const opening = makeExhibition(canvas, backdrops, performances.ending).catch(error => {
    console.warn('Static exhibition active', error)
    return null
  })
  const stream = createQueue(last, async i => {
    const art = opening.then(async renderer => {
      if (queue !== stream) return
      if (renderer) await renderer.prepare(i)
      if (!renderer || reduced.matches) await reveal(backdrops[i])
    })
    await Promise.all([art, performances.prepare(i)])
  }, () => { dirty = true })
  queue = stream
  stream.check(0)
  opening.then(renderer => {
    if (queue !== stream) return
    rendering = renderer
    dirty = true
  })
}
const start = performance.now()
let lastTime = 0,
  frames = 0,
  totalTime = 0
function tick(now) {
  requestAnimationFrame(tick)
  travel.raf(now)
  if (blocked || document.hidden) return
  if (pendingTarget !== null && queue.check(progress, pendingTarget)) go(pendingTarget)
  const requested = playhead()
  const available = queue.check(requested)
  preparing(pendingTarget !== null || (!available && requested !== first), requested)
  // Restoring a lost WebGL context also invalidates the last visible panel.
  if (!available && !queue.check(progress)) return
  const p = available ? requested : progress
  if (available) queue.anticipate(p)
  const changed = progress !== p
  // At rest, keep the breathing and the wrists alive at 30 fps.
  if (!dirty && !changed && (!rendering || reduced.matches || now - lastTime < 31)) return
  const elapsed = now - lastTime
  lastTime = now
  const dt = Math.min(0.05, elapsed / 1000)
  if (changed || dirty) {
    progress = p
    layout(p)
  }
  dirty = false
  performances.ending.tick(progress,dt)
  if (rendering && (canMove() || Math.round(progress) < 0)) {
    // Resizing clears the canvas. Always paint at the new resolution
    // in this same frame, including when the scroll position is held.
    if (now - start > 2000 && elapsed < 200) {
      totalTime += elapsed
      frames++
      if (frames >= 52) {
        if (totalTime / frames > 46 && quality > 0.73) {
          quality *= 0.82
          rendering.fit(quality)
          dirty = true
        }
        frames = totalTime = 0
      }
    }
    clock += Math.min(0.09, elapsed / 1000)
    const rate = 1 - Math.exp(-dt * 4.2)
    mouse.x = lerp(mouse.x, target.x, rate)
    mouse.y = lerp(mouse.y, target.y, rate)
    if (progress > -0.82 || !canMove()) exposureStart = -Infinity
    const exposure = (clock - exposureStart) / 1.65
    mouse.shutter = exposure < 1 ? exposure : 0
    const crest = canMove()
      ? rendering.render(progress, clock, mouse, painting)
      : rendering.render(-1, 0, { x: 0, y: 0 }, painting)
    showHours(progress, crest.watch, painting.mix)
    print.hidden = !canMove() || progress > -0.93 || front.inert
    if (!print.hidden) {
      const { x, y, z, w } = crest.print
      const width = Math.max(44, innerHeight * z * 2.24)
      print.style.width = width + 'px'
      print.style.height = width * 1.24 + 'px'
      print.style.transform = 'translate(-50%,-42%) rotate(' + -w + 'rad)'
      print.style.left = 100 * x + '%'
      print.style.top = 100 * (1 - y) + '%'
    }
    if (progress > 5 && progress < 6.57) {
      const a = crest.glass
      if (a) {
        glassSwitch.style.left = a.x * 100 + '%'
        glassSwitch.style.top = a.y * 100 + '%'
        glassSwitch.style.width = a.z * 100 + '%'
      }
    }
    hotspot.hidden =
      progress < 0 || active % 2 === 1 || crest.hidden || Math.abs(progress - active) > 0.18
    if (!hotspot.hidden) {
      hotspot.style.left = 100 * crest.x + '%'
      hotspot.style.top = 100 - 100 * crest.y + '%'
    }
    document.body.classList.add('rendering')
  } else {
    showHours(0)
    print.hidden = true
    document.body.classList.remove('rendering')
  }
}
// Shared previews can open directly on a painting without changing scrolling history.
function showLinkedScene() {
  if (location.hash.toLowerCase() === '#readless-full') {
    panels.showDemo(Object.keys(catalog).indexOf('readless'))
    return
  }
  const liveSite = location.hash.toLowerCase() === '#uipicks-live'
  const chapter = [
    '#cover',
    '#studio',
    '#uipicks',
    '#repaste',
    '#repaste-demo',
    '#widgettodo',
    '#widgettodo-demo',
    '#timeglow',
    '#timeglow-demo',
    '#readless',
    '#readless-demo',
    '#mindmap',
    '#mindmap-demo',
  ].indexOf(liveSite ? '#uipicks' : location.hash.toLowerCase())
  if (chapter < 0) return
  if ($('#drawer').open && !liveSite) $('#drawer').close()
  pendingTarget = null
  smoothTarget = null
  frameLimit = getLimit()
  frameY = scrollPosition(chapter + first)
  travel.scrollTo(frameY, { immediate: true, force: true })
  if (liveSite) panels.showDemo(Object.keys(catalog).indexOf('uipicks'))
  dirty = true
}
window.addEventListener('hashchange', showLinkedScene)
const pending = takeSelection()
if (!$('#drawer').open && pending === null) showLinkedScene()
loadArt()
layout(first)
requestAnimationFrame(tick)
if (pending !== null) go(pending)
else if (canMove() && scrollY < 10 && !blocked) {
  const intro = gsap.timeline({ delay: 0.06, defaults: { ease: 'power3.out' } })
  intro
    .from('.mast', { opacity: 0, duration: 0.8, clearProps: 'opacity' }, 0)
    .from(
      '.front-frame h2, .front-lower p, .front-lower nav button, .enter-studio',
      { opacity: 0, y: 32, stagger: 0.092, duration: 1.12, clearProps: 'transform,opacity' },
      0.05,
    )
    .from('.sun', { rotate: -95, duration: 1.55, clearProps: 'transform' }, 0)
}
