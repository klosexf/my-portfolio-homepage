// Smoothly start and stop, with a constant-speed interval in the middle.
function integrate(x) {
  return x * x * x * (1 - 0.5 * x)
}
export function sweep(phase, start, end, entry = 0.28, exit = 0.36) {
  const q = (phase - start) / (end - start)
  if (q <= 0) return 0
  if (q >= 1) return 1
  const length = 1 - (entry + exit) * 0.5
  if (q < entry) return (entry * integrate(q / entry)) / length
  if (q > 1 - exit) return 1 - (exit * integrate((1 - q) / exit)) / length
  return (q - entry * 0.5) / length
}
// The hand completes its phrase before the light starts to spread.
// The third beat includes the editor's final text update.
export const gestureEnds = [0.435, 0.392, 0.585, 0.487, 0.246, 0.445]
export function dissolveStart(slot) {
  return slot % 2 ? 0.088 : gestureEnds[slot / 2]
}
// Wheel distance follows the underlying page phase. Feeding a speed
// ramp into the inverse wheel mapping would cancel the acceleration.
export function transitionPhase(slot, fraction) {
  // Start the upward glance as the thumb releases. Reserve the last part
  // of the move for the desk to come into focus before playback starts.
  if (slot === 8) return sweep(fraction, dissolveStart(slot), .985, .155, .22)
  if (slot === 2) return sweep(fraction, dissolveStart(slot), 0.968, 0.19, 0.245)
  if (slot === 4 || slot === 6) return sweep(fraction, dissolveStart(slot), .974, .18, .24)
  if (slot % 2) return sweep(fraction, dissolveStart(slot), .958, .19, .265)
  return sweep(fraction, dissolveStart(slot), .958, .285, .37)
}

export function transitionProgress(slot, fraction) {
  const t = transitionPhase(slot, fraction)
  if (slot !== 4) return t
  // Let the editor resolve, then punch through the rows just as the
  // bezel clears. Coast through the gathering and ease up to the desk.
  // Each contribution is monotone, including when scrubbing backwards.
  const glass = sweep(t, 0, .262, .285, .465)
  const flight = sweep(t, .266, .461, .35, .52)
  const desk = sweep(t, .734, 1, .6, .082)
  return .57 * t + .065 * glass + .26 * flight + .105 * desk
}

// Shift time locally, then pay it back before the next bookmark. The
// plate, the projected props and the DOM must all see the same playhead.
// Offsets are fractions of the scene. Negative holds a pose a bit longer.
const cues = {
  // Keep the inscription legible, flip briskly, coast into the live card.
  0: [[.426, 0], [.603, -.026], [.705, .024], [.855, 0]],
  // The first note lingers by the headphones, then climbs to the moon.
  1: [[.178, 0], [.406, -.046], [.635, .047], [.888, 0]],
  // A short burst of stars, a wide orbit at full size, then the pullback.
  2: [[.41, 0], [.531, -.015], [.621, .027], [.72, -.012], [.806, .007], [.92, 0]],
  // Lift the brass early. Let perspective carry the near rim past us.
  3: [[.186, 0], [.411, .058], [.63, -.008], [.82, 0]],
  // The airborne watch hangs at the top of its arc, then drops to the wrist.
  5: [[.155, 0], [.375, .035], [.553, -.033], [.665, .016], [.828, 0]],
  // Two mechanical strokes, winding the gears and releasing the indices.
  6: [[.536, 0], [.635, .02], [.739, -.019], [.813, .019], [.947, 0]],
  // Sand falls quickly. The reflection spreads slowly across the water.
  7: [[.168, 0], [.455, .076], [.868, 0]],
  // Finish the three arches before moving through the centre bay.
  9: [[.163, 0], [.33, .025], [.573, -.051], [.78, 0]],
}

export function scenePhase(slot, t) {
  const points = cues[slot]
  if (!points || t <= points[0][0] || t >= points.at(-1)[0]) return t
  for (let i = 1; i < points.length; i++) {
    const [end, to] = points[i]
    if (t > end) continue
    const [start, from] = points[i - 1]
    return t + from + (to - from) * sweep(t, start, end, .48, .52)
  }
  return t
}

// Allocate the middle of the trip to the moving set. The editor needs a
// longer lead-in for typing. Leave enough runway for the product to settle.
export const portraitMove = slot => slot >= 0 && slot <= 6 && slot % 2 === 0
function travelWithLead(t, lead, hold) {
  const x = sweep(t, 0, 1, .062, .087)
  return (.753-lead)*x + lead*sweep(x,0,hold,.29,.46) + .247*sweep(x,.916,1,.47,.42)
}
export function lunarTravel(t) {
  return travelWithLead(t,.26,.293)
}
export function passageTravel(slot, t) {
  if (slot === 0) return travelWithLead(t,.232,.274)
  if (slot === 2) return lunarTravel(t)
  if (slot === 4) return travelWithLead(t,.415,.342)
  if (slot === 6) return travelWithLead(t,.31,.327)
  if (slot < 0) return sweep(t, 0, 1, .225, .39)
  if (slot === 8) {
    // Make room for the initial look and the long deceleration over
    // the water. The rapid pass is supplied by perspective, not a jump.
    const x=sweep(t,0,1,.068,.08)
    return .653*x+.091*sweep(x,0,.168,.31,.48)+.256*sweep(x,.925,1,.43,.46)
  }
  const x = sweep(t, 0, 1, .13, .13)
  if (slot % 2) return .71 * x + .235 * sweep(x, 0, .29, .34, .54) + .055 * sweep(x, .862, 1)
  return .56 * x + .218 * sweep(x, 0, .48, .32, .6) + .222 * sweep(x, .777, 1, .52, .4)
}

// Closed-form critically damped response, stable even if frames are skipped.
// A scrub can change direction before the previous input has settled.
export function follow(state, target, dt, frequency) {
  const offset = state.value - target
  const v = state.velocity + frequency * offset
  const drag = Math.exp(-frequency * dt)
  state.value = target + (offset + v * dt) * drag
  state.velocity = (state.velocity - frequency * v * dt) * drag
  if (Math.abs(state.value - target) < 0.00005 && Math.abs(state.velocity) < 0.001) {
    state.value = target
    state.velocity = 0
  }
  return state.value
}
