import { gsap } from 'gsap'
const $ = (s) => document.querySelector(s)
const number = (i) => String(i + 1).padStart(2, '0')
const asset = (path) =>
  new URL(path, new URL('../../', document.documentElement.dataset.source || document.baseURI)).href
export function installPanels(catalog, onOpen, motion) {
  const items = Object.values(catalog),
    dialog = $('#drawer'),
    player = $('.player')
  const step = $('.step'),
    copy = $('.demo-copy'),
    still = $('.still')
  const home = document.querySelector('.picks-viewport img').src
  const pages = { demo: '作品演示', about: '关于我', index: '作品目录' }
  let page = '',
    selected = 0,
    cameFromIndex = false
  function highlight(index) {
    const item = items[index]
    document.querySelectorAll('.work').forEach((el, i) => el.classList.toggle('active', i === index))
    still.style.background = item.background
    const img = still.querySelector('img')
    img.src = item === catalog.uipicks ? home : asset(item.image)
    img.alt = item === catalog.uipicks ? 'UIpicks 官网首页' : item.imageAlt
    $('.cover figcaption').textContent = item.summary
    if (motion())
      gsap.fromTo(img, { y: 9, opacity: 0.35 }, { y: 0, opacity: 1, duration: 0.32, overwrite: true })
  }
  function setPage(id) {
    const opened = dialog.open
    if (!opened) {
      onOpen(true)
      dialog.showModal()
    }
    if (id !== 'demo') player.replaceChildren()
    page = id
    for (const key in pages) $('#' + key + '-page').hidden = key !== id
    $('#panel-title').textContent = pages[id]
    $('.return span').textContent = id !== 'index' && cameFromIndex ? '作品目录' : '返回展厅'
    dialog.scrollTop = 0
    if (motion()) {
      if (!opened)
        gsap.fromTo(
          dialog,
          { clipPath: 'inset(100% 0 0 0)' },
          {
            clipPath: 'inset(0% 0 0 0)',
            duration: 0.58,
            ease: 'power4.inOut',
            clearProps: 'clipPath',
            overwrite: true,
          },
        )
      gsap.fromTo(
        $('#' + id + '-page'),
        { y: opened ? 12 : 30, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.46,
          delay: opened ? 0 : 0.18,
          ease: 'power2.out',
          overwrite: true,
        },
      )
    }
    $('.return').focus({ preventScroll: true })
  }
  function showIndex(fromItem = false) {
    cameFromIndex = false
    setPage('index')
    const current = Math.floor(Number(document.body.dataset.scene) / 2)
    highlight(fromItem ? selected : Math.max(0, current))
    if (fromItem) document.querySelectorAll('.work')[selected].focus({ preventScroll: true })
  }
  function loadFrame() {
    const item = items[selected]
    const frame = document.createElement('iframe')
    const site = item === catalog.uipicks
    $('#demo-page').classList.toggle('official', site)
    $('.replay').lastChild.textContent = site ? '重新加载' : '重新演示'
    if (site) {
      // Give the original site the full viewport, including its own responsive
      // navigation. Leave the tour's page scrolling outside this modal.
      frame.src = item.href
      frame.referrerPolicy = 'no-referrer'
      frame.title = 'UIpicks 官网'
      frame.setAttribute(
        'sandbox',
        'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms allow-downloads',
      )
    } else {
      frame.src = asset(item.demo)
      frame.title = item.name + ' 产品演示'
    }
    player.dataset.work = Object.keys(catalog)[selected]
    player.style.background = item.background
    if (site) {
      const loading = document.createElement('span')
      loading.className = 'site-loading'
      loading.textContent = '正在打开 UIpicks 官网…'
      loading.setAttribute('role', 'status')
      frame.onload = () => loading.remove()
      player.replaceChildren(loading, frame)
    } else player.replaceChildren(frame)
  }
  function showDemo(i) {
    if (page !== 'demo') cameFromIndex = page === 'index'
    const wasOpen = page === 'demo'
    selected = (i + items.length) % items.length
    const item = items[selected]
    if (!wasOpen) setPage('demo')
    copy.querySelector('.tag').textContent = item.category
    copy.querySelector('h3').textContent = item.name
    copy.querySelector('h4').textContent = item.tagline
    copy.querySelector('p').textContent = item.description
    copy.querySelector('a').href = asset(item.href)
    copy.querySelector('a').firstChild.textContent =
      item === catalog.uipicks ? '新窗口打开' : '打开产品页面'
    step.textContent = number(selected) + ' / ' + number(items.length - 1)
    $('#panel-title').textContent = item === catalog.uipicks ? 'UIpicks 官网' : item.name + ' 演示'
    loadFrame()
    if (wasOpen && motion())
      gsap.fromTo([copy, player], { opacity: 0.35 }, { opacity: 1, duration: 0.4, overwrite: true })
  }
  for (const [i, item] of items.entries()) {
    const button = document.createElement('button')
    button.className = 'work'
    button.innerHTML =
      '<span>' + number(i) + '</span>' + item.name + '<small>' + item.task + '</small><svg aria-hidden="true"><use href="#arrow"/></svg>'
    button.onfocus = button.onpointerenter = () => highlight(i)
    button.onclick = () => showDemo(i)
    $('.works').append(button)
  }
  const back = () => {
    if (cameFromIndex && page !== 'index') showIndex(page === 'demo')
    else closePanel()
  }
  function closePanel() {
    dialog.close()
    finishClose()
  }
  // The native close event may not run until the next frame. Release
  // the scroll lock before a following PageUp or wheel can be swallowed.
  function finishClose() {
    if (dialog.open || !page) return
    player.replaceChildren()
    page = ''
    cameFromIndex = false
    gsap.killTweensOf(dialog)
    dialog.style.removeProperty('clip-path')
    onOpen(false)
  }
  dialog.addEventListener('close', finishClose)
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault()
    back()
  })
  dialog.addEventListener('keydown', (event) => {
    if (page !== 'demo') return
    if (event.key === 'ArrowLeft') showDemo(selected - 1)
    if (event.key === 'ArrowRight') showDemo(selected + 1)
  })
  $('.dismiss').onclick = closePanel
  $('.return').onclick = back
  $('.next').onclick = () => showDemo(selected + 1)
  $('.prev').onclick = () => showDemo(selected - 1)
  $('.replay').onclick = loadFrame
  for (const el of document.querySelectorAll('[data-demo]'))
    el.onclick = () => showDemo(+el.dataset.demo)
  for (const el of document.querySelectorAll('[data-panel]'))
    el.onclick = () => {
      if (el.dataset.panel === 'index') showIndex()
      else {
        cameFromIndex = page === 'index'
        setPage('about')
      }
    }
  // The ticket is separate from the work directory. Reuse its scroll
  // lock so wheel input and page keys cannot move the painting behind it.
  const pass = $('#admission')
  $('.ticket-velvet').src = $('.tables img:last-child').src
  const entrance = $('.third-arch')
  let locked = false
  function releaseTicket() {
    if (!locked || pass.open) return
    locked = false
    if (!dialog.open) onOpen(false)
  }
  function closeTicket() {
    if (!pass.open) return
    pass.close()
    releaseTicket()
  }
  function showTicket() {
    if (pass.open || dialog.open) return
    pass.showModal()
    locked = true
    onOpen(true)
  }
  // WebKit can move a touch on the middle arch to the nearest button.
  // Keep keyboard activation and ordinary mouse clicks independent of this.
  let redirectedTouch = false
  entrance.closest('.live').addEventListener('pointerdown', (event) => {
    redirectedTouch = event.pointerType === 'touch' && !entrance.contains(event.target)
  })
  entrance.onclick = (event) => {
    if (event.detail && redirectedTouch) return
    showTicket()
  }
  $('.ticket-close').onclick = $('.back-to-map').onclick = closeTicket
  pass.onclick = (e) => {
    if (e.target === pass) closeTicket()
  }
  pass.addEventListener('close', releaseTicket)
  window.addEventListener('hashchange', closeTicket)
  return { showIndex, showDemo, showTicket }
}
