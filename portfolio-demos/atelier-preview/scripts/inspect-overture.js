// Browser-only geometry regression check. Bundle separately from the app.
// Use real Three.js bone matrices, the painting mattes and the live camera.
// No GPU readback, test globals or debug controls in the production bundle.
import * as T from 'three'
import { makeOverture } from '../src/overture.js'
import { handoff } from '../src/handoff.js'
import { handBind } from '../src/hands.js'

const view = makeOverture([null, null, null], null, { value: new T.Vector2() })
const actors = view.scene.children.filter((m) => m.isSkinnedMesh)
const paper = view.scene.children.find((m) => m.material?.uniforms?.grip)
const summary = {
  samples: 0,
  visibleInversions: 0,
  offPaper: 0,
  edgeExposures: 0,
  armDrift: 0,
  reverseDrift: 0,
  hotspots: {},
}
const k = 1 - 100 / 2700
const point = (x, y, z) => new T.Vector3((x - 795) * (1 - z / 2700), (351 - y) * (1 - z / 2700), z)
const tmp = new T.Vector3()
function location(m, i) {
  const uv = m.geometry.attributes.uv
  return [Math.round(1672 * uv.getX(i)), Math.round(941 * (1 - uv.getY(i)))]
}
function prep(m, side) {
  const { index, attributes } = m.geometry
  const mask = m.material.alphaMap.image.getContext('2d').getImageData(0, 0, 1672, 941).data
  const active = [],
    faces = [],
    outer = []
  const projected = Array.from({ length: attributes.position.count }, () => new T.Vector3())
  for (let j = 0; j < projected.length; j++) {
    const [x, y] = location(m, j)
    const opacity = mask[4 * (Math.min(940, y) * 1672 + Math.min(x, 1671)) + 1]
    if (opacity < 128) continue
    active.push(j)
    if (x === 0 || x === 1672 || y === 941) outer.push(j)
  }
  const visible = new Set(active)
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i),
      b = index.getX(i + 1),
      c = index.getX(i + 2)
    if (visible.has(a) && visible.has(b) && visible.has(c)) faces.push([a, b, c])
  }
  const lengths = m.skeleton.bones.slice(2, 5).map((b) => b.position.length())
  const bind = handBind(!side, point, 100)
  const thumb = side ? bind(849, 357) : bind(742, 348)
  const pad = thumb.applyMatrix4(m.skeleton.boneInverses[4])
  return { m, side, projected, active, faces, outer, lengths, pad }
}
const rigs = actors.map(prep)
if (rigs.length !== 2 || !paper || rigs.some((r) => r.faces.length < 1000))
  throw new Error('Missing live rig')
summary.masks = rigs.map((r) => [r.active.length, r.faces.length, r.outer.length])
summary.hull = {}
summary.padError = 0
for (const rig of rigs) {
  const { m, side } = rig
  const key = side ? [849, 357] : [742, 348]
  const distance = (j) => {
    const [x, y] = location(m, j)
    return Math.hypot(x - key[0], y - key[1])
  }
  rig.padIndex = rig.active.reduce((a, b) => (distance(a) <= distance(b) ? a : b))
  rig.lines = []
  const position = m.geometry.attributes.position
  for (const [i, j, n] of rig.faces) {
    if (i % 4) continue
    const [x, y] = location(m, i)
    const u = side ? 1590 - x : x
    const zone =
      y < 295 && u > 200 && u < 449
        ? 'head'
        : y >= 280 && y < 410 && u > 170 && u < 373
          ? 'neck'
          : y > 370 && y < 626 && u > 90 && u < 333
            ? 'torso'
            : y > 310 && y < 483 && u >= 353 && u < 487
              ? 'shoulder'
              : y > 310 && y < 477 && u >= 487 && u < 655
                ? 'arm'
                : null
    if (!zone) continue
    const name = (side ? 'male.' : 'female.') + zone
    const hit = (summary.hull[name] ??= { min: 1, max: 1 })
    for (const k of [j, n])
      rig.lines.push([
        i,
        k,
        new T.Vector3()
          .fromBufferAttribute(position, i)
          .distanceTo(tmp.fromBufferAttribute(position, k)),
        hit,
        x,
        y,
      ])
  }
}
function sample(p, t, w, h, mx, my) {
  view.draw(p, t, { x: mx, y: my })
  view.scene.updateMatrixWorld(true)
  const stage = handoff(p)
  for (const { m, side, active, projected, faces, outer, lengths, pad, padIndex, lines } of rigs) {
    const bones = m.skeleton.bones
    for (let b = 2; b <= 4; b++) {
      const length = bones[b]
        .getWorldPosition(tmp)
        .distanceTo(new T.Vector3().setFromMatrixPosition(bones[b - 1].matrixWorld))
      summary.armDrift = Math.max(summary.armDrift, Math.abs(length - lengths[b - 2]))
    }
    if ((!side && stage.release === 0) || (side && stage.regrip === 1)) {
      const drop = paper.material.uniforms.drop.value
      const r = (0.95 - (67 / 149 + 0.5)) / 0.95
      const corner = paper.localToWorld(
        new T.Vector3(
          (side ? 54 : -53) * k,
          (67 - (side ? drop.y : drop.x) * (1 - 0.57 * r)) * k,
          r * (drop.x - drop.y) * (side ? -1 : 1) * 0.7 * k,
        ),
      )
      const actual = bones[4].localToWorld(tmp.copy(pad))
      summary.offPaper = Math.max(summary.offPaper, actual.distanceTo(corner))
      const diff = m.getVertexPosition(padIndex, tmp).sub(corner)
      summary.padError = Math.max(summary.padError, Math.hypot(diff.x, diff.y))
    }
    for (const j of active) m.getVertexPosition(j, projected[j])
    for (const [a, b, base, hit, x, y] of lines) {
      const ratio = projected[a].distanceTo(projected[b]) / base
      if (ratio < hit.min) {
        hit.min = ratio
        hit.minAt = [x, y, p]
      }
      if (ratio > hit.max) {
        hit.max = ratio
        hit.maxAt = [x, y, p]
      }
    }
    for (const j of active) projected[j].project(view.camera)
    for (const j of outer) {
      const v = projected[j]
      if (Math.abs(v.x) < 0.999 && Math.abs(v.y) < 0.999) {
        if (!summary.edgeExposures) summary.edgeExample = [w, h, p, side, location(m, j), v.x, v.y]
        summary.edgeExposures++
      }
    }
    for (const [i, j, n] of faces) {
      const a = projected[i],
        b = projected[j],
        c = projected[n]
      if (Math.abs(a.x) > 1 || Math.abs(a.y) > 1) continue
      const determinant = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
      if (determinant <= 0 || !isFinite(determinant)) {
        summary.visibleInversions++
        const [x, y] = location(m, i),
          key = [Math.floor(x / 20) * 20, Math.floor(y / 20) * 20].join(',')
        const bad = (summary.hotspots[key] ??= { count: 0, first: p, example: [x, y] })
        bad.count++
        bad.last = p
      }
    }
  }
  summary.samples++
}
function snapshot(p) {
  view.draw(p, 2.71, { x: 0, y: 0 })
  view.scene.updateMatrixWorld(true)
  return [
    ...view.camera.projectionMatrix.elements,
    ...view.camera.matrixWorld.elements,
    ...paper.matrixWorld.elements,
    ...actors.flatMap((m) => m.skeleton.bones.flatMap((b) => b.matrixWorld.elements)),
  ]
}
window.checkMotion = (layouts, count) => {
  for (const [w, h] of layouts) {
    view.fit(w, h, w < h ? 0.66 : 1)
    const poses = []
    let lastDistance = Infinity
    for (let i = 0; i <= count; i++) {
      const p = (0.82 * i) / count
      sample(p, i * 0.079, w, h, Math.sin(i * 0.11), Math.cos(i * 0.075))
      poses.push(snapshot(p))
      const distance = view.camera.position.z - paper.position.z
      if (distance > lastDistance + 1e-6) throw new Error(`Camera pulls back at ${p} in ${w}×${h}`)
      lastDistance = distance
    }
    for (let i = count; i >= 0; i--) {
      const next = snapshot((0.82 * i) / count)
      next.forEach((x, j) => {
        summary.reverseDrift = Math.max(summary.reverseDrift, Math.abs(x - poses[i][j]))
      })
    }
  }
  return summary
}
