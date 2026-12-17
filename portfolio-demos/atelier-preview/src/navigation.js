// The directory and its demos work while the rendering bundle is in flight.
import { installPanels } from './panels.js'
import { exhibitionCatalog } from './uses.js'

const catalog = exhibitionCatalog(productCatalog)
const panels = installPanels(catalog)
const line = document.querySelector('.front-lower p span')
const tagline = line.textContent
let pending = null

function cancelSelection(event) {
  if (pending !== null && event.target.closest('[data-panel], .brand')) {
    pending = null
    line.textContent = tagline
  }
}
function takeSelection() {
  document.removeEventListener('click', cancelSelection, true)
  if (pending !== null) line.textContent = tagline
  return pending
}
document.addEventListener('click', cancelSelection, true)
for (const link of document.querySelectorAll('.front [data-go]')) {
  // The tour takes over these buttons as soon as its scroll controls are ready.
  link.onclick = () => {
    pending = Number(link.dataset.go)
    line.textContent = '正在载入 ' + Object.values(catalog)[pending / 2].name + ' 的故事…'
  }
}
window.atelierNavigation = { catalog, panels, takeSelection }
