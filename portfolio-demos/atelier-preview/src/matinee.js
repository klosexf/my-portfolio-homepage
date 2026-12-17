import * as T from 'three'
import { escapement } from './escapement.js'
import { compileTask } from './compile-task.js'
import { printGallery } from './print-gallery.js'

// A common lens and a single transparent plate, borrowed only inside
// the three transitions where the instrument pass would otherwise be idle.
export function matinee(renderer, panels, u, foreground, galleryImages) {
  const camera = new T.PerspectiveCamera((Math.atan(0.5) * 360) / Math.PI, 1, 0.035, 18)
  camera.position.z = 1
  const setups = new Map()
  function install(slot, create) {
    const scene = new T.Scene()
    const place = create(scene, panels, u)
    renderer.compile(scene, camera)
    setups.set(slot, { scene, place })
  }
  install(0, (scene) => printGallery(scene, galleryImages, u))
  install(4, compileTask)
  install(6, escapement)
  return (slot, p, point) => {
    const setup = setups.get(slot)
    if (!setup || u.study.value >= 1) return
    camera.aspect = u.aspect.value
    camera.updateProjectionMatrix()
    setup.place(p, point)
    renderer.setClearColor(0, 0)
    renderer.setRenderTarget(foreground)
    renderer.render(setup.scene, camera)
    renderer.setClearColor(0, 1)
  }
}
