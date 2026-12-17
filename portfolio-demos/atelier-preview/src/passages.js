import { sweep } from './movement.js'

// These corners are projected from the moving glass, in painting space.
// Keep the outgoing shot centred on it and let the bezel leave the frame.
export function displayBounds(corners, progress, screen, span) {
  const push = sweep(progress, .036, .282, .55, .31)
  const pane = corners.map(pt => [.5 + pt.x * .5 / span, 1 - (.5 - pt.y * .5) * screen])
  // Stay inside the clear glass. The loose curls extend 16% in from the
  // right and the knuckles reach up from the bottom. Use the inner ends
  // of the sloping edges so neither can linger in a corner on a wide crop.
  const left = Math.max(pane[0][0], pane[3][0])
  const right = Math.min(pane[1][0], pane[2][0])
  const top = Math.min(pane[0][1], pane[1][1])
  const bottom = Math.max(pane[2][1], pane[3][1])
  const x = left + (right - left) * .426
  const y = bottom + (top - bottom) * .543
  const margin = Math.min(.385 * (right - left), .404 * (top - bottom))
  const scale = Math.max(1, .509 / Math.max(.01, margin))
  const zoom = Math.pow(scale, push)
  const bounds = pane.map(([u, v]) => [
    .5 + (u - .5 - (x - .5) * push) * zoom,
    .5 + (v - .5 - (y - .5) * push) * zoom,
  ])
  return { bounds, zoom, dx: (x - 0.5) * push, dy: (y - 0.5) * push, push }
}
