import * as T from 'three'
import { sweep } from './movement.js'
import { makeProp } from './objects.js'

// A close overhead shot. The sheet and the artefact have different distances to
// the lens. The paper positions the product window via its own vanishing point.
export function createDesk(image, index) {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera((Math.atan(0.2) * 360) / Math.PI, 1, 0.05, 24)
  const texture = new T.Texture(image)
  texture.needsUpdate = true
  const panel = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: texture }))
  const prop = makeProp(index)
  const handle = document.querySelectorAll('.turn')[index]
  const gate = handle.querySelector('.model-arch')
  const gatePoint = gate && new T.Vector3()
  scene.add(panel, prop)
  const anchor = new T.Vector3()
  // Follow the actual centre of the brass stud or globe, including drag,
  // camera tilt and the alternate placement on narrow screens.
  const foreground = new T.Scene()
  let arc = 0
  const origin = prop.getObjectByName('dissolveOrigin')
  const tip = prop.getObjectByName('secondTip')
  const second = new T.Vector3()
  const projected = new T.Vector3()
  const orbit = new T.Vector3()
  const shadows = prop.children.slice(1).map(mesh => [mesh, mesh.material.opacity])
  function contact(weight) {
    for (const [mesh, opacity] of shadows) {
      mesh.visible = weight > 0
      mesh.material.opacity = opacity * weight
    }
  }
  let radius = 1,
    handleX, handleY,
    home,
    portrait = false
  function layOut(aspect) {
    portrait = matchMedia('(max-aspect-ratio:1/1)').matches
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    const wide = image.naturalWidth / image.naturalHeight
    const w = 2.12 * Math.max(aspect, wide),
      h = w / wide
    panel.scale.set(w, h, 1)
    // For tall screens retain the binding or the plume instead of a centre-only crop.
    const bias = portrait ? [0.711, aspect > 0.67 ? 0.365 : 0.3, 0.79, 0.83, .41, .55][index] : 0.5
    panel.position.set((0.5 - bias) * (w - 2 * aspect), 0, 0)
    const locations = portrait
      ? [
          [0.825, 0.23],
          [0.82, 0.235],
          [0.846, 0.218],
          [0.825, 0.226],
          [.827,.224], [.827,.224],
        ]
      : [
          [0.394, 0.795],
          [0.912, 0.222],
          [0.44, 0.746],
          [0.307, 0.789],
          [.36,.795], [.899,.221],
        ]
    const [x, y] = locations[index]
    handleX = x
    handleY = y
    radius = portrait
      ? Math.min(0.102, 0.2 * aspect)
      : Math.min(0.225, aspect * 0.14) * [1, 0.77, 0.93, 0.817,.775,.756][index]
    Object.assign(handle.style, { left: x * 100 + '%', top: y * 100 + '%', width: radius * 112 + 'vh' })
    const z = 0.67,
      k = (5 - z) / 5
    home = new T.Vector3((x * 2 - 1) * aspect * k, (1 - 2 * y) * k, z)
    anchor.set([0.658, 0.31, 0.686, 0.79, .34, .313][index] * 2 * aspect - aspect, portrait ? -0.31 : 0.02, 0)
  }
  // The painted moon and the blue core of the brass instrument share one
  // sightline. Solve in camera space so foreshortening, crop and the user's
  // pointer do not offset one centre from the other during the handoff.
  function descend(p, globe) {
    const size = (camera.position.z - prop.position.z) * Math.tan(camera.fov * Math.PI / 360)
    const growth = sweep(p, .129, .509, .48, .55)
    const land = sweep(p, .496, .919, .37, .59)
    const bow = 4 * land * (1 - land)
    const radius = T.MathUtils.lerp(globe.z, Math.min(.241, camera.aspect * .248), growth)
    orbit.set(
      ((globe.x * 2 - 1) * camera.aspect - .048 * bow) * size,
      (globe.y * 2 - 1 + .114 * bow) * size,
      prop.position.z - camera.position.z,
    ).applyMatrix4(camera.matrixWorld)
    prop.position.lerp(orbit, 1 - land)
    prop.scale.setScalar(T.MathUtils.lerp(2 * size * radius / .28, prop.scale.x, land))
    prop.rotation.z = -1.74 * (1 - sweep(p, .276, .854,.35,.58))
    contact(sweep(p, .64, .89))
    projected.copy(prop.position).project(camera)
    globe.set(.5 + .5 * projected.x, .5 + .5 * projected.y, .28 * prop.scale.x / (2 * size))
  }
  // Match the pivot of the pocket watch to the articulated wrist, including
  // the depth of its hands. Keep the clockwork intact above both paintings.
  function toWrist(p, dial) {
    const travel = sweep(p, .076, .665, .42, .51)
    const arch = 4 * travel * (1 - travel)
    const settle = sweep(p, .301, .688, .41, .52)
    contact(1 - sweep(p, .012, .233))
    prop.rotation.z = .385 * arch + .208 * settle
    prop.position.z += .61 * arch
    const depth = camera.position.z - prop.position.z
    const half = depth * Math.tan(camera.fov * Math.PI / 360)
    prop.scale.setScalar(T.MathUtils.lerp(prop.scale.x * (1 + .12 * arch), dial.z * 2 * half / .9, settle))
    orbit.set((dial.x * 2 - 1) * camera.aspect * half, (dial.y * 2 - 1) * half, -depth)
      .applyMatrix4(camera.matrixWorld)
    origin.updateWorldMatrix(true, false)
    projected.set(0, 0, .2).applyMatrix4(origin.matrixWorld)
    prop.position.addScaledVector(orbit.sub(projected), travel)
    prop.position.x -= half * arch * (portrait ? .169 : .071)
    prop.position.y += half * arch * (portrait ? .087 : .204)
  }
  function draw(score, mouse, source, time, phase, transition, study, globe, dial) {
    const landing = index === 1 && !source && transition < .945
    const height = landing ? 1 - sweep(transition, .314, .938, .4, .57) : 0
    const push = index === 1 && !source ? 0 : source ? score.dolly : score.incoming
    const turn = (source ? -1 : 1) * push
    camera.position.set(
      mouse.x * 0.04 + push * anchor.x * 0.1,
      mouse.y * 0.025 + push * 0.013,
      5 - 0.44 * push - 2.92 * height,
    )
    camera.rotation.set(mouse.y * 0.003, -mouse.x * 0.004, 0.011 * turn + .198 * height)
    camera.updateMatrixWorld()
    prop.position.copy(home)
    // The brass stamp recedes beneath the warm edge of the first arch.
    if (index === 4) contact(source ? 1-sweep(transition,.03,.205) : 1)
    prop.position.z += push * 0.115
    prop.position.x += mouse.x * 0.042 + turn * (index === 1 ? -0.085 : 0.115)
    prop.position.y += mouse.y * 0.023 + push * (index === 1 ? 0.11 : -0.09)
    prop.scale.setScalar(radius * (1 + push * 0.12))
    // One extra revolution leaves the hands on local time in both directions.
    const sweepTurn = tip && source ? sweep(phase, 0.045, 0.385, 0.36, 0.41) : 0
    prop.userData.update(time, turn, mouse, mouse.turns[index].angle, sweepTurn, source ? transition : -height)
    if (gate) {
      // Project the opening between the two right-hand columns of modelArcade.
      // The handle is 1.12 radii wide in viewport-height units.
      gate.hidden = Math.abs(mouse.turns[index].angle) > .06 || transition < .96
      if (!gate.hidden) {
        prop.children[0].localToWorld(gatePoint.set(.52, 0, .29)).project(camera)
        const span = 1.12 * radius
        gate.style.left = (50 + (0.5 + gatePoint.x / 2 - handleX) * camera.aspect * 100 / span).toFixed(1) + '%'
        gate.style.top = (50 + (0.5 - gatePoint.y / 2 - handleY) * 100 / span).toFixed(1) + '%'
      }
    }
    if (index>=3) projected.copy(prop.position)
    if (index===4 && source) prop.position.y-=sweep(transition,.0,.204)*.79
    const passage = (index === 1 || index === 2) && source && transition > .00001
    if (landing) {
      if (prop.parent !== foreground) foreground.add(prop)
      descend(transition, globe)
    } else if (passage && tip) {
      if (prop.parent !== foreground) foreground.add(prop)
      toWrist(transition, dial)
    } else if (passage) {
      if (prop.parent !== foreground) foreground.add(prop)
      const center = sweep(transition, 0, .458, .4, .51)
      const open = sweep(transition, .197, .87, .48, .45)
      const target = projectionCenter(camera.aspect, portrait)
      prop.position.x += (target.x - prop.position.x) * center
      prop.position.y += (target.y - prop.position.y) * center
      prop.position.z += open * 1.36
      prop.rotation.z = 1.22 * center + open * 1.18
      prop.scale.multiplyScalar(1 + 1.47 * center)
      const scale = (camera.position.z - prop.position.z) / 5
      prop.scale.setScalar(T.MathUtils.lerp(prop.scale.x, scale * (1.92 + camera.aspect), open * open))
      arc = prop.scale.x / (2 * scale)
      // The camera passes the globe on the sunlit side. Carry the nearest
      // meridian fully past the lens before removing the foreground.
      // Include the pin at the pole and the far side of the tilted ring.
      // Both project back into a wide shot if only the near rim clears it.
      const clearance = (camera.aspect + .12) / arc
      const pass = .52 * sweep(transition, .28, .695) + .96 * sweep(transition, .562, .955)
      prop.position.x -= prop.scale.x * (pass + clearance * sweep(transition, .691, .948, .46, .46))
      prop.position.y -= prop.scale.x * .196 * sweep(transition, .34, .72)
      contact(1 - sweep(transition, .025, .218))
    } else {
      if (prop.parent !== scene) scene.add(prop)
      prop.rotation.z = 0
      contact(1)
    }
    if (tip) tip.getWorldPosition(second).project(camera)
    if (tip) projected.set(0, 0, 0.2).applyMatrix4(origin.matrixWorld)
    else if (origin) origin.getWorldPosition(projected)
    else if(index < 3) projected.copy(anchor)
    return projected.project(camera).setZ(-5)
  }
  function projectionCenter(aspect, portrait) {
    return { x: portrait ? 0 : 0.045 * aspect, y: portrait ? 0.33 : 0.06 }
  }
  return {
    scene,
    panel,
    prop,
    camera,
    layOut,
    draw,
    foreground,
    get inFlight() {
      return prop.parent === foreground
    },
    second,
    get radius() {
      return arc
    },
  }
}
