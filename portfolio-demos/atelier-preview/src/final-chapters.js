import { gsap } from 'gsap'
import { assetURL } from './assets.js'
import levels from './letter-levels.json'
import { plan, subject, topics, leaves, centres } from './plan.js'
import { sweep, transitionProgress } from './movement.js'

const $ = (q) => document.querySelector(q)
const lines = [
  '今晚六点，来水边画廊看画吧。',
  '沿着河岸，走到第三道拱门。',
  '还记得那张红耳机女孩的照片吗？',
  '进门时，给他们看那张照片就好。',
]
const starts = [0, 3.3015, 6.3296, 9.2841]
const duration = 12.574875
const timecode = (t) => '0:' + String(Math.floor(t)).padStart(2, '0')
function button(el, title) {
  el.title = title
  el.setAttribute('aria-label', title)
}
function reading(canMove) {
  const page = $('.vellum .live')
  const seal = $('.seal-touch')
  const speaker = $('.speaker-touch')
  // The 30 Hz amplitude envelope comes from the same recording as the voice.
  const energy = Array.from({ length: 60 }, (_, i) => {
    const lo = Math.floor((i * levels.length) / 60),
      hi = Math.floor(((i + 1) * levels.length) / 60)
    return levels.slice(lo, hi).reduce((sum, amp) => sum + amp * amp, 0) / (hi - lo)
  })
  // Integrate each syllable instead of giving a brief transient the
  // same emphasis as a vowel that filled the whole interval.
  const peak = Math.max(1, ...energy)
  const meter = energy.map((power) => 9 + Math.round(80 * Math.pow(power / peak, 1.35)))
  page.innerHTML = `<div class="doc-head"><i></i><i></i><i></i><span>看展邀请函.pdf</span><kbd>⌥ R</kbd></div>
 <div class="letter-body"><h3>日落前，来看画吧</h3>
 ${lines.map((v, i) => '<button data-line="' + i + '"><span>' + v + '</span></button>').join('')}</div>
 <div class="read-bar"><button class="listen"><svg><use href="#play"/></svg></button>
 <div class="song"><strong>Readless</strong><div class="bars" aria-hidden="true">${Array.from({ length: 60 }, (_, i) => '<i style="height:' + meter[i] + '%"></i>').join('')}</div></div>
 <span class="stamp-time"></span><button class="speed" aria-label="切换朗读速度">1×</button></div>`
  const audio = new Audio()
  function prepareAudio() {
    if (audio.src) return
    audio.preload = 'auto'
    audio.src = window.atelierFiles?.letter || assetURL('letter')
  }
  const play = page.querySelector('.listen'),
    rate = page.querySelector('.speed')
  const sentences = [...page.querySelectorAll('[data-line]')]
  const restart = $('.vellum .restart')
  let where = 0,
    owner = '',
    quiet = 0,
    preview = true,
    muted = false
  function render() {
    const running = !audio.paused
    const seconds = owner === 'document' ? audio.currentTime : quiet
    const active = starts.filter((v) => v <= seconds).length - 1
    sentences.forEach((s, i) => s.setAttribute('aria-pressed', String(i === active)))
    page.style.setProperty('--elapsed', (seconds / duration) * 100 + '%')
    page.querySelector('.stamp-time').textContent =
      timecode(seconds) + ' / ' + timecode(duration)
    const on = running && owner === 'document'
    if (play.dataset.on !== String(on)) {
      play.dataset.on = String(on)
      play.querySelector('use').setAttribute('href', on ? '#pause' : '#play')
      const resumable = seconds > 0 && owner === 'document' && !audio.ended && seconds < duration
      button(play, on ? '暂停朗读' : resumable ? '继续朗读' : '朗读看展邀请函')
    }
    const heard = running && owner === 'seal'
    seal.setAttribute('aria-pressed', String(heard))
    speaker.setAttribute('aria-pressed', String(heard))
    button(speaker, heard ? '暂停听信' : '点音箱听信')
    button(seal, heard ? '暂停听信' : '轻触火漆，听看展邀请')
  }
  function pause() {
    audio.pause()
    render()
  }
  function listen(from, at) {
    if (muted) return
    prepareAudio()
    if (owner === from && !audio.paused && at == null) {
      pause()
      return
    }
    if (from !== owner || audio.ended || at != null) audio.currentTime = at ?? 0
    owner = from
    if (owner === 'document') preview = false
    audio.play().catch(() => {
      if (owner === 'document') button(play, '朗读失败，点击重试')
    })
  }
  for (const name of ['timeupdate', 'ended', 'play', 'pause']) audio.addEventListener(name, render)
  render()
  speaker.onclick = seal.onclick = () => listen('seal')
  play.onclick = () => listen('document')
  restart.onclick = () => listen('document', 0)
  button(restart, '从头朗读')
  sentences.forEach((el, i) => {
    button(el, '从这里朗读 · ' + lines[i])
    el.onclick = () => listen('document', starts[i])
  })
  rate.onclick = () => {
    audio.playbackRate = audio.playbackRate >= 1.5 ? 1 : audio.playbackRate + 0.25
    rate.textContent = audio.playbackRate + '×'
  }
  window.addEventListener('keydown', (e) => {
    if (e.altKey && e.code === 'KeyR' && !e.repeat && !muted && Math.abs(where - 9) < 0.13) {
      e.preventDefault()
      listen('document')
    }
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
  })
  return {
    prepareAudio,
    meter: Float32Array.from(meter, (height) => height / 100),
    get listening() {
      return !audio.paused && owner === 'seal'
    },
    get level() {
      if (audio.paused || owner !== 'seal') return 0
      const t = audio.currentTime * 30,
        i = Math.floor(t)
      return ((levels[i] || 0) * (1 + i - t) + (levels[i + 1] || 0) * (t - i)) / 255
    },
    block(v) {
      muted = v
      if (v) pause()
    },
    page(p) {
      where = p
      if (!audio.paused && (owner === 'seal' ? p < 7.81 || p > 8.19 : p < 8.86 || p > 9.09)) pause()
      if (owner === 'seal' && (p > 8.4 || p < 7.4)) {
        owner = ''
        quiet = 0
        audio.currentTime = 0
        preview = true
        render()
      }
    },
    tick(dt) {
      if (preview && canMove() && Math.abs(where - 9) < 0.11 && !muted) {
        const last = Math.floor(quiet * 8)
        quiet = (quiet + dt) % duration
        if (Math.floor(quiet * 8) !== last) render()
      }
    },
  }
}

export function finalChapters(canMove) {
  const reader = reading(canMove)
  const live = $('.damask .live')
  const tv = $('.television')

  // Guests hear the invitation in Readless. The court sees the minutes
  // from the same evening, including the reason for the third entrance.
  live.innerHTML = `<canvas aria-label="${subject}思维导图"></canvas>
    <div class="plan-arches">
      <button class="third-arch" aria-label="走进第三道拱门" aria-haspopup="dialog" aria-controls="admission">
        <svg aria-hidden="true"><use href="#spark"/></svg>
        <span class="arch-hint" aria-hidden="true">走进第三道门</span>
      </button>
    </div>
    <div class="plan-source" hidden>
      <h3>${subject}<small>宫廷议事录</small></h3>
      <dl>
        <dt>卫队长</dt><dd>陛下，水边画廊今晚六点开门。没请柬的人都排到河边了，再挤下去恐怕要出事。</dd>
        <dt>财政大臣</dt><dd>若是免了门票，增派卫兵、添置灯火的钱从哪儿出？</dd>
        <dt>国王</dt><dd>开门吧。让全城人免费看画，费用从王室金库拨。前两道门迎接市民，受邀者走第三道门。</dd>
      </dl>
    </div>`
  const canvas = live.querySelector('canvas')
  const sketch = plan(canvas)
  const glass = document.createElement('canvas')
  const night = plan(glass, sketch.data)
  const view = live.querySelector('.plan-source')
  const stage = $('.damask .view-letter')
  const restore = $('.damask .restart')
  const arches = live.querySelector('.plan-arches')
  let hintTimer
  // A tap on either public entrance points to the guest entrance.
  arches.addEventListener('pointerdown', (event) => {
    if (event.target !== arches) return
    clearTimeout(hintTimer)
    arches.classList.add('pointing')
    hintTimer = setTimeout(() => arches.classList.remove('pointing'), 3000)
  })
  const state = { day: 0, build: 1, survey: 0 }
  const survey = $('.survey')
  const open = [true, true, true]
  let chapter = -1,
    editor = null
  function draw(p = chapter) {
    const early = Math.min(1, Math.max(0, p - 10))
    const t = transitionProgress(10, early)
    const product = t > 0.91
    // Slowly separate the elevation from the glass, then let the
    // three arches draw the three branches of the document.
    if (t > 0) night.paint(sweep(t, 0.18, 0.7), 0, [true, true, true])
    sketch.paint(product ? state.build : 1, 1, open)
  }
  function tween(key, to, duration) {
    gsap.to(state, {
      [key]: to,
      duration: canMove() ? duration : 0,
      ease: 'power2.inOut',
      overwrite: 'auto',
      onUpdate: () => draw(),
    })
  }
  function television(isDay) {
    tv.setAttribute('aria-pressed', String(isDay))
    button(tv, isDay ? '回到画廊晨景' : '查看画廊入口线稿')
    tween('day', Number(isDay), 1.32)
  }
  tv.onclick = () => {
    television(tv.getAttribute('aria-pressed') !== 'true')
    document.dispatchEvent(new Event('ateliercheck'))
  }
  function preview(el, key, amount) {
    const over = () => {
      if (el.getAttribute('aria-pressed') === 'false' && canMove()) tween(key, amount, 0.68)
    }
    const out = () => {
      if (el.getAttribute('aria-pressed') === 'false') tween(key, 0, 0.48)
    }
    el.onpointerenter = (e) => {
      if (e.pointerType === 'mouse') over()
    }
    el.onpointerleave = el.onblur = out
    el.onfocus = () => {
      if (el.matches(':focus-visible')) over()
    }
  }
  preview(tv, 'day', 0.38)
  preview(survey, 'survey', 0.87)
  function sketchBays(on) {
    survey.setAttribute('aria-pressed', String(on))
    tween('survey', Number(on), 0.74)
  }
  survey.onclick = () => sketchBays(survey.getAttribute('aria-pressed') !== 'true')
  const pairs = topics.map((topic, i) => {
    const items = ['branch', 'leaf'].map((kind) => {
      const b = document.createElement('button')
      b.className = kind
      b.style.left = centres[i] / 14 + '%'
      live.append(b)
      return b
    })
    const [root, leaf] = items
    button(root, topic + '分支')
    root.onclick = () => {
      open[i] = !open[i]
      refresh()
    }
    leaf.onclick = () => {
      if (editor) return
      editor = document.createElement('input')
      editor.className = 'rename'
      editor.setAttribute('aria-label', '编辑' + topic + '节点')
      editor.maxLength = 10
      editor.value = sketch.data[i]
      editor.style.left = leaf.style.left
      live.append(editor)
      editor.focus({ preventScroll: true })
      editor.select()
      editor.onkeydown = (e) => {
        if (e.isComposing) return
        if (e.key === 'Escape') editor.value = sketch.data[i]
        if (e.key === 'Enter' || e.key === 'Escape') {
          e.preventDefault()
          editor.blur()
          leaf.focus({ preventScroll: true })
        }
      }
      editor.onblur = () => {
        sketch.data[i] = editor.value.trim() || sketch.data[i]
        editor.remove()
        editor = null
        refresh()
      }
    }
    return items
  })
  function refresh() {
    restore.hidden = !view.hidden
    restore.disabled = open.every(Boolean) && leaves.every((text, i) => sketch.data[i] === text)
    arches.hidden = !view.hidden
    stage.textContent = view.hidden ? '查看议事录' : '返回导图'
    button(stage, stage.textContent)
    pairs.forEach(([root, leaf], i) => {
      root.hidden = !view.hidden
      root.setAttribute('aria-expanded', String(open[i]))
      leaf.hidden = !view.hidden || !open[i]
      button(leaf, '编辑' + topics[i] + ' · ' + sketch.data[i])
    })
    draw()
  }
  stage.onclick = () => {
    view.hidden = !view.hidden
    refresh()
  }
  restore.onclick = () => {
    view.hidden = true
    open.fill(true)
    sketch.data.splice(0, 3, ...leaves)
    state.build = 0
    refresh()
    tween('build', 1, 1.35)
  }
  restore.append('重置示例')
  button(restore, '重置示例')
  refresh()
  return {
    canvas,
    sketch,
    glass,
    night,
    prepareAudio: reader.prepareAudio,
    meter: reader.meter,
    get listening() {
      return reader.listening
    },
    get level() {
      return reader.level
    },
    get survey() {
      return state.survey
    },
    get daylight() {
      return state.day * (1 - sweep(chapter - 10, 0.04, 0.278))
    },
    page(p) {
      reader.page(p)
      if (Math.abs(chapter - 8) < 0.4 && Math.abs(p - 8) >= 0.4) sketchBays(false)
      if (chapter > 10.86 && p <= 10.86) {
        editor?.blur()
        view.hidden = true
        refresh()
      }
      if (
        chapter >= 9.4 &&
        chapter < 10.5 &&
        (p >= 10.5 || p < 9.4) &&
        tv.getAttribute('aria-pressed') === 'true'
      )
        television(false)
      chapter = p
      if (p >= 9) draw(p)
    },
    tick(p, dt) {
      reader.tick(dt)
    },
    block(v) {
      reader.block(v)
    },
  }
}
