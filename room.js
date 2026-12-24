import { fittings } from './collection.js'
import { validPlans, stairFits } from './plan.js'
import { starter, lookup, home } from './catalog.js'

// No I, O, 0 or 1, so a child can copy a code from paper. 32 letters keep the draw even.
const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const newCode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => letters[n % 32]).join('')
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
    // Kept apart from plots so that rooms made before recovery codes need no migration.
    sql.exec('CREATE TABLE IF NOT EXISTS recovery (id INTEGER PRIMARY KEY, code TEXT NOT NULL)')
    this.misses = []
  }
  recoveryCode(id) {
    const [row] = this.sql.exec('SELECT code FROM recovery WHERE id=?', id).toArray()
    if (row) return row.code
    const code = newCode()
    this.sql.exec('INSERT INTO recovery VALUES(?,?)', id, code)
    return code
  }
  // Ten wrong codes a minute for the whole room keeps guessing hopeless.
  recover(socket, rows, name, code) {
    const now = Date.now()
    this.misses = this.misses.filter((t) => now - t < 60000)
    if (this.misses.length >= 10) return void socket.close(4007, 'wait')
    const row = rows.find((r) => r.name === name)
    if (row && typeof code === 'string' && code.trim().toUpperCase() === this.recoveryCode(row.id))
      return row
    this.misses.push(now)
    socket.close(4006, 'recover')
  }
  // Whoever opened the room holds the first plot and looks after it.
  members(socket) {
    const online = new Set(this.ctx.getWebSockets().map((c) => c.deserializeAttachment()?.id))
    const list = this.sql
      .exec('SELECT id, name FROM plots ORDER BY id')
      .toArray()
      .map(({ id, name }) => ({ id, name, code: this.recoveryCode(id), online: online.has(id) }))
    socket.send(JSON.stringify({ type: 'members', list }))
  }
  evict(id, name) {
    // The name guards against clearing a plot that changed hands after the list was drawn.
    if (
      id === home ||
      !this.sql.exec('SELECT id FROM plots WHERE id=? AND name=?', id, name).toArray()[0]
    )
      return
    this.sql.exec('DELETE FROM plots WHERE id=?', id)
    this.sql.exec('DELETE FROM recovery WHERE id=?', id)
    for (const client of this.ctx.getWebSockets())
      if (client.deserializeAttachment()?.id === id) {
        client.serializeAttachment(null)
        client.close(4005, 'cleared')
      }
    this.broadcast({ type: 'cleared', id })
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
    const name = data.name.trim().slice(0, 10)
    const recovered = data.recover != null && this.recover(socket, rows, name, data.recover)
    if (data.recover != null && !recovered) return
    const existing = recovered || rows.find((r) => r.token === data.token)
    // Checked before room is made, so a returning child is asked for a code even in a full village.
    if (rows.some((r) => r.id !== existing?.id && r.name === name)) return socket.close(4002, 'nickname')
    const id =
      existing?.id ??
      [2, 1, 3, 0, 4, ...Array.from({ length: 25 }, (_, i) => i + 5)].find(
        (n) => !rows.some((r) => r.id === n),
      )
    if (id === undefined) return socket.close(4001, 'full')
    const house = existing ? JSON.parse(existing.house) : starter(id === 2 ? 0 : id % 8)
    this.sql.exec(
      'INSERT OR REPLACE INTO plots VALUES(?,?,?,?)',
      id,
      existing?.token ?? data.token,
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
    socket.send(
      JSON.stringify({
        type: 'ready',
        id,
        plots: [...plots, { id, name, house }],
        others,
        recovery: this.recoveryCode(id),
        fresh: !existing,
        host: id === home,
        token: existing?.token ?? data.token,
      }),
    )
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
      if (id === home && data.type === 'members') this.members(socket)
      if (id === home && data.type === 'evict') {
        this.evict(data.id, data.name)
        this.members(socket)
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
