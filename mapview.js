// The village seen from the air, moved like the map of a city game: the ground stays under the
// hand while it is dragged, turned or brought closer.
export const heightOf = (screen) => Math.max(33, (40 * screen.h) / screen.w)
const eyeLevel = 2.2,
  south = 0.42
export const tilt = [0.42, 1.4],
  nearest = 2.6

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
// The spot on the ground under a point of the screen. `view` has pos, yaw, pitch and zoom.
export function ground({ pos, yaw, pitch, zoom }, screen, x, y) {
  const unit = heightOf(screen) / zoom / screen.h
  const right = (x - screen.w / 2) * unit,
    ahead = ((screen.h / 2 - y) * unit) / Math.sin(pitch) + eyeLevel / Math.tan(pitch)
  return {
    x: pos.x + Math.cos(yaw) * right - Math.sin(yaw) * ahead,
    z: pos.z + south - Math.sin(yaw) * right - Math.cos(yaw) * ahead,
  }
}
export const within = ({ x, z }) => ({ x: clamp(x, -42, 42), z: clamp(z, -3, 101) })
// The view after a change, with the ground at one point of the screen kept where it was. `held` is
// the spot to keep there when it is not the one there now.
export function around(view, change, screen, x, y, held = ground(view, screen, x, y)) {
  const next = { ...view, ...change }
  next.pitch = clamp(next.pitch, ...tilt)
  const now = ground(next, screen, x, y)
  next.pos = within({ x: next.pos.x + held.x - now.x, z: next.pos.z + held.z - now.z })
  return next
}
// What two fingers did between two moments: closer, turned, and tilted when both went up or down.
export function twoFingers([a, b], [c, d]) {
  const angle = (p, q) => Math.atan2(q.y - p.y, q.x - p.x)
  let turn = angle(c, d) - angle(a, b)
  if (turn > Math.PI) turn -= 2 * Math.PI
  if (turn < -Math.PI) turn += 2 * Math.PI
  const span = (p, q) => Math.max(20, Math.hypot(p.x - q.x, p.y - q.y))
  return {
    x: (c.x + d.x) / 2,
    y: (c.y + d.y) / 2,
    turn,
    scale: span(c, d) / span(a, b),
    up: (a.y + b.y - c.y - d.y) / 2,
    together: (c.y - a.y) * (d.y - b.y) > 0,
  }
}
