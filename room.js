import { fittings } from './collection.js'
import { validPlans, stairFits } from './plan.js'
import { starter, lookup } from './catalog.js'
function validHouse(h) {
  const coord = (n) => Number.isFinite(n) && Math.abs(n) <= 6
  const color = (c) => c == null || (typeof c === 'string' && /^#[a-f0-9]{6}$/i.test(c))
  return (
    h &&
    (h.plans == null ||
      (validPlans(h.plans) && (!h.plans[0].stair || stairFits(h.plans, h.plans[0].stair)))) &&
    (h.width == null || (Number.isFinite(h.width) && h.width >= 4 && h.width <= 9)) &&
    (h.depth == null || (Number.isFinite(h.depth) && h.depth >= 3 && h.depth <= 7)) &&
    ['wall', 'roof', 'door', 'window'].every(
      (k) => Number.isInteger(h[k]) && h[k] >= 0 && h[k] < 8 && color(h.tint[k]),
    ) &&
    ['paper', 'floor', 'facade', 'upperFacade'].every(
      (k) => h[k] == null || (Number.isInteger(h[k]) && h[k] >= 0 && h[k] < 16 && color(h.tint[k])),
    ) &&
    fittings.every(
      (key, i) =>
        h[key] == null ||
        (Number.isInteger(h[key]) && Math.floor(h[key] / 4) === i && color(h.tint[key])),
    ) &&
    typeof h.open === 'boolean' &&
    Array.isArray(h.parts) &&
    h.parts.length <= 200 &&
    h.parts.every(
      (p) =>
        (p.level == null || p.level === 0 || (p.level === 1 && h.plans != null)) &&
        Object.hasOwn(lookup, p.id) &&
        lookup[p.id].room >= 0 &&
        coord(p.x) &&
        coord(p.z) &&
        Number.isInteger(p.r) &&
        color(p.c),
    ) &&
    Array.isArray(h.walls) &&
    h.walls.length <= 50 &&
    h.walls.every((w) => [w.x, w.z, w.dx, w.dz].every(coord) && color(w.c))
  )
}
export class Room {
  constructor(ctx, sql) {
    this.ctx = ctx
    this.sql = sql
    sql.exec(
      'CREATE TABLE IF NOT EXISTS plots (id INTEGER PRIMARY KEY, token TEXT UNIQUE, name TEXT, house TEXT)',
    )
  }
  broadcast(data, except) {
    const message = JSON.stringify(data)
    for (const client of this.ctx.getWebSockets())
      if (client !== except && client.readyState === 1 && client.deserializeAttachment())
        client.send(message)
  }
  join(socket, data) {
    if (!/^[a-f0-9-]{36}$/.test(data.token) || typeof data.name !== 'string' || !data.name.trim())
      return socket.close(4000, 'name')
    const rows = this.sql.exec('SELECT * FROM plots ORDER BY id').toArray()
    const existing = rows.find((r) => r.token === data.token)
    const id =
      existing?.id ??
      [2, 1, 3, 0, 4, ...Array.from({ length: 25 }, (_, i) => i + 5)].find(
        (n) => !rows.some((r) => r.id === n),
      )
    if (id === undefined) return socket.close(4001, 'full')
    const name = data.name.trim().slice(0, 10)
    if (rows.some((r) => r.id !== id && r.name === name)) return socket.close(4002, 'nickname')
    const house = existing ? JSON.parse(existing.house) : starter(id === 2 ? 0 : id % 8)
    this.sql.exec(
      'INSERT OR REPLACE INTO plots VALUES(?,?,?,?)',
      id,
      data.token,
      name,
      JSON.stringify(house),
    )
    const others = []
    for (const other of this.ctx.getWebSockets()) {
      const p = other.deserializeAttachment()
      if (!p) continue
      if (p.id === id) {
        other.serializeAttachment(null)
        other.close(4003, 'replaced')
      } else others.push(p)
    }
    socket.serializeAttachment({ id, name })
    const plots = rows
      .filter((r) => r.id !== id)
      .map((r) => ({ id: r.id, name: r.name, house: JSON.parse(r.house) }))
    socket.send(JSON.stringify({ type: 'ready', id, plots: [...plots, { id, name, house }], others }))
    this.broadcast({ type: 'update', id, name, house }, socket)
  }
  webSocketMessage(socket, raw) {
    if (typeof raw !== 'string' || raw.length > 24000) return socket.close(4004, 'size')
    try {
      const data = JSON.parse(raw)
      const player = socket.deserializeAttachment()
      if (!player) return this.join(socket, data)
      const { id, name } = player
      if (
        data.type === 'move' &&
        [data.x, data.z].every((n) => Number.isFinite(n) && Math.abs(n) < 130)
      ) {
        const pos = { type: 'move', id, name, x: data.x, z: data.z, level: data.level === 1 ? 1 : 0 }
        socket.serializeAttachment(pos)
        this.broadcast(pos, socket)
      }
      if (data.type === 'save') {
        if (!validHouse(data.house))
          return socket.send(JSON.stringify({ type: 'rejected', seq: data.seq }))
        this.sql.exec('UPDATE plots SET house=? WHERE id=?', JSON.stringify(data.house), id)
        socket.send(JSON.stringify({ type: 'saved', seq: data.seq }))
        this.broadcast({ type: 'update', id, name, house: data.house }, socket)
      }
    } catch {
      socket.close(4004, 'data')
    }
  }
  webSocketClose(socket) {
    const p = socket.deserializeAttachment()
    if (p) this.broadcast({ type: 'left', id: p.id }, socket)
  }
}
