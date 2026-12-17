import { gsap } from 'gsap'
import { sweep } from './movement.js'

const mix = (a, b, t) => a + (b - a) * t

// Unmodified browser captures from the live desktop and phone layouts.
// Only the camera and pointer animate in this layer. The interactive view
// opens the site itself, so the walkthrough never mutates a visitor's bookmarks.
export function installPicks(panel, canMove, open) {
  const image = document.querySelector('.pictures img').src
  const live = panel.querySelector('.live')
  live.removeAttribute('inert')
  live.append(document.querySelector('#picks-preview').content.cloneNode(true))
  const screen = live.querySelector('.picks-screen')
  const viewport = live.querySelector('.picks-viewport')
  const shot = live.querySelector('.picks-target')
  const pointer = live.querySelector('.picks-pointer')
  const [home, bookmarked, collection] = live.querySelectorAll('picture')
  const enlarge = panel.querySelector('.enlarge')
  const play = panel.querySelector('.playback'),
    replay = panel.querySelector('.restart')
  enlarge.firstChild.textContent = '体验官网'
  enlarge.setAttribute('aria-label', '打开 UIpicks 官网')
  screen.onclick = enlarge.onclick = open

  const compact = matchMedia('(max-width: 520px) and (orientation: portrait)')
  const sound = () => document.dispatchEvent(new Event('ateliersave'))
  function compose() {
    const mobile = compact.matches
    gsap.set(viewport, { xPercent: 0, yPercent: mobile && canMove() ? -53 : 0, scale: 1 })
    gsap.set([pointer, bookmarked, collection], { opacity: 0 })

    const film = gsap.timeline({
      paused: true,
      repeat: -1,
      repeatDelay: 1,
      defaults: { ease: 'power2.inOut' },
    })
    if (mobile) {
      // Scroll the 390 × 844 viewport from the Dribbble card to the native tabs.
      function tap(x, y, t) {
        film
          .set(pointer, { left: x + '%', top: y + '%', xPercent: -50, yPercent: -50, scale: 1.5 }, t)
          .to(pointer, { opacity: 1, scale: 0.8, duration: 0.24 }, t)
          .to(pointer, { opacity: 0, scale: 1.4, duration: 0.39 }, t + 0.25)
      }
      film.to(viewport, { yPercent: -53, duration: 0.55 }, 0)
      tap(85.38, 59.6, 1)
      film
        .to(bookmarked, { opacity: 1, duration: 0.12 }, 1.25)
        .call(sound, [], 1.26)
        .to(viewport, { yPercent: 0, duration: 1.32 }, 2.14)
      tap(50.36, 21.2, 4.12)
      film
        .to(collection, { opacity: 1, duration: 0.24 }, 4.37)
        .set(bookmarked, { opacity: 0 }, 4.7)
        .to(viewport, { yPercent: -45.5, duration: 1.26 }, 5.42)
        .to(viewport, { yPercent: 0, duration: 1.2 }, 7.83)
        .to(collection, { opacity: 0, duration: 0.35 }, 9.22)
        .to(viewport, { yPercent: -53, duration: 1.44 }, 11.2)
      return film
    }

    film
      .set(pointer, { xPercent: 0, yPercent: 0, scale: 1, left: '60%', top: '76%', opacity: 0 })
      .to(pointer, { opacity: 1, duration: 0.32 }, 0.88)
      .to(viewport, { scale: 1.84, xPercent: -33.3, yPercent: -55.4, duration: 1.65 }, 0.82)
      .to(pointer, { left: '42.2%', top: '46.7%', duration: 1.34 }, 1)
      .to(pointer, { scale: 0.77, duration: 0.12, yoyo: true, repeat: 1 }, 2.44)
      .to(bookmarked, { opacity: 1, duration: 0.13 }, 2.55)
      .call(sound, [], 2.56)
      .to(viewport, { scale: 1.16, xPercent: -0.1, yPercent: -0.3, duration: 1.43 }, 3.37)
      .to(pointer, { left: '8.9%', top: '30.5%', duration: 1.25 }, 3.52)
      .to(pointer, { scale: 0.77, duration: 0.12, yoyo: true, repeat: 1 }, 4.89)
      .to(collection, { opacity: 1, duration: 0.22 }, 5)
      .to(pointer, { opacity: 0, duration: 0.28 }, 5.29)
      .to(viewport, { scale: 1.49, xPercent: -0.1, yPercent: -12, duration: 1.38 }, 5.23)
      .set(bookmarked, { opacity: 0 }, 6.65)
      .to(viewport, { scale: 1, xPercent: 0, yPercent: 0, duration: 1.42 }, 7.84)
      .to(collection, { opacity: 0, duration: 0.44 }, 8.56)
    return film
  }
  let film = compose()
  function refresh() {
    film.kill()
    film = compose()
    manual = false
    sync()
  }
  compact.addEventListener('change', refresh)
  let paused = false,
    active = false,
    blocked = false,
    manual = false
  function sync() {
    const motion = canMove() || manual
    film.paused(!active || blocked || paused || document.hidden || !motion)
    play.dataset.paused = String(paused)
    play.title = paused ? '继续演示' : '暂停演示'
    play.setAttribute('aria-label', play.title)
    play.hidden = !motion
  }
  play.onclick = () => {
    paused = !paused
    sync()
  }
  replay.onclick = () => {
    paused = false
    manual = true
    film.seek(0)
    sync()
  }
  document.addEventListener('visibilitychange', sync)
  sync()
  const print = document.createElement('div')
  print.className = 'flying-print'
  print.ariaHidden = 'true'
  print.hidden = true
  print.innerHTML = '<div><img alt=""></div><span></span>'
  print.querySelector('span').textContent = document.querySelector('.ticket-photo figcaption').textContent
  document.querySelector('.ticket-window img').src = image
  print.querySelector('img').src = image
  print.firstElementChild.append(home.cloneNode(true))
  document.querySelector('#tour').append(print)

  // Reuse the print introduced in the overture. Measure the actual card,
  // including the moving stage transform, to register both directions.
  function placePrint(p) {
    const ready = p >= 0.94 && p < 1.13
    if (ready !== active) {
      active = ready
      if (!active) {
        film.pause(0)
        manual = false
        paused = false
      }
      sync()
    }
    const visible = p > 0.159 && p < 0.928 && canMove()
    print.hidden = !visible
    if (!visible) return
    const mobile = innerWidth <= innerHeight
    const w = innerWidth,
      h = innerHeight
    const emerge = sweep(p, 0.159, 0.321, 0.28, 0.5)
    const fly = sweep(p, .364, .861, .39, .49)
    const land = sweep(p, .693, .859, .46, .46)
    const lift = sweep(p,.425,.629,.39,.58) * (1 - sweep(p,.688,.858,.44,.49))
    const size = initialSize => initialSize + lift * (Math.min(.68*w,.523*h) - initialSize)
    const fade = sweep(p, .876, .927)
    const startSize = Math.min(w * (mobile ? 0.43 : 0.185), h * (mobile ? 0.22 : 0.309))
    const initial = size(startSize * (0.67 + 0.33 * emerge))
    const startX = w * (mobile ? 0.38 : 0.26)
    const startY = h * (mobile ? 0.61 : 0.47)
    const dest = fly ? shot.getBoundingClientRect() : null
    const x = mix(startX + (1 - emerge) * w * 0.063, dest ? dest.left + dest.width / 2 : startX, fly)
    const y =
      mix(startY + h * 0.16 * (1 - emerge), dest ? dest.top + dest.height / 2 : startY, fly) -
      h * (mobile ? 0.023 : 0.057) * Math.sin(Math.PI * fly)
    const width = mix(initial, dest?.width || initial, land),
      height = mix(initial, dest?.height || initial, land)
    const border = initial * 0.057 * (1 - land)
    // An orthographic lens keeps both faces on the same projected seam,
    // even in WebKit on a tall page. The reverse is the original
    // Dribbble cover from the site, so the portrait never replaces its listing.
    const turn = sweep(p, .544, .728, .34, .49)
    const angle = -25 * (1 - emerge) + 180 * turn
    const reverse = angle >= 90
    print.classList.toggle('reverse', reverse)
    const caption = initial * mix(0.178, 0.057, turn) * (1 - land)
    Object.assign(print.style, {
      width: width + 'px',
      height: height + 'px',
      opacity: emerge * (1 - fade),
      padding: border + 'px',
      paddingBottom: caption + 'px',
      transform:
        'translate3d(' +
        x +
        'px,' +
        (y + (caption - border) / 2) +
        'px,0) translate(-50%,-50%) rotateZ(' +
        (-6 * (1 - land) + 13 * Math.sin(Math.PI * fly)) +
        'deg) rotateX(' + (lift*8) + 'deg) rotateY(' +
        (reverse ? angle - 180 : angle) +
        'deg)',
    })
    print.style.setProperty('--land', land)
    print.style.setProperty('--scale', 1 + (1.19 - .76*lift) * (1 - land))
    print.style.setProperty('--paper', initial + 'px')
    // Trace the physical edge before the flip. On the reverse the glint
    // changes sides with the card, then dies away over the real screenshot.
    const travel = sweep(p, 0.272, 0.772) * 4
    const u = Math.min(1, travel, Math.max(0, 3 - travel))
    const v = Math.min(1, Math.max(0, travel - 1), 4 - travel)
    print.style.setProperty('--edge-x', (reverse ? 1 - u : u) * 100 + '%')
    print.style.setProperty('--edge-y', v * 100 + '%')
    print.style.setProperty('--fire', sweep(p, .24, .354) * (1 - sweep(p, .678, .844)))
    print.style.setProperty('--grazing', Math.sin(Math.PI * turn))
    print.style.setProperty('--sheen', (-35 + 170 * sweep(p, .355, .771)) + '%')
  }
  return {
    placePrint,
    block(value) {
      blocked = value
      sync()
    },
    refresh,
  }
}
