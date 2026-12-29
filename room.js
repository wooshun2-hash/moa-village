import { fittings } from './collection.js'
import { validPlans, stairFits } from './plan.js'
import { lookup, home, plots } from './catalog.js'
import { vacant } from './demo.js'
import { diff, patch, seal } from './wire.js'

// No I, O, 0 or 1, so a child can copy a code from paper. 32 letters keep the draw even.
const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const newCode = (length) =>
  Array.from(crypto.getRandomValues(new Uint8Array(length)), (n) => letters[n % 32]).join('')
const same = (typed, code) => typeof typed === 'string' && typed.trim().toUpperCase() === code
export const newRoomCode = () =>
  String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000))
// How a new student gets a plot: they choose one, the draw decides, or in order of arrival.
export const modes = ['pick', 'random', 'order']
const inOrder = [2, 1, 3, 0, 4, ...Array.from({ length: 25 }, (_, i) => i + 5)]
function validHouse(h) {
  const coord = (n) => Number.isFinite(n) && Math.abs(n) <= 8
  const color = (c) => c == null || (typeof c === 'string' && /^#[a-f0-9]{6}$/i.test(c))
  return (
    h &&
    (h.plans == null ||
      (validPlans(h.plans) &&
        h.plans.every((p, level) => !p.stair || stairFits(h.plans, p.stair, level)))) &&
    (h.width == null || (Number.isFinite(h.width) && h.width >= 4 && h.width <= 9)) &&
    (h.depth == null || (Number.isFinite(h.depth) && h.depth >= 3 && h.depth <= 7)) &&
    ['wall', 'roof', 'door', 'window'].every(
      (k) =>
        Number.isInteger(h[k]) &&
        h[k] >= 0 &&
        (h[k] < ({ door: 8, window: 11 }[k] ?? 9) || (k === 'door' && h[k] === 10)) &&
        color(h.tint[k]),
    ) &&
    ['paper', 'floor', 'ceiling', 'facade', 'upperFacade'].every(
      (k) =>
        h[k] == null ||
        (Number.isInteger(h[k]) &&
          h[k] >= (k === 'upperFacade' ? -1 : 0) &&
          h[k] < 16 &&
          color(h.tint[k])),
    ) &&
    fittings.every(
      (key, i) =>
        h[key] == null ||
        h[key] === -1 ||
        (Number.isInteger(h[key]) && Math.floor(h[key] / 4) === i && color(h.tint[key])),
    ) &&
    color(h.tint.bars) &&
    color(h.tint.shutters) &&
    [undefined, 1, 2].includes(h.rail) &&
    [undefined, true].includes(h.plain) &&
    [undefined, true].includes(h.bare) &&
    [undefined, true].includes(h.framed) &&
    [undefined, true].includes(h.raw) &&
    (h.rooms == null ||
      (h.plans != null &&
        Array.isArray(h.rooms) &&
        h.rooms.length <= 160 &&
        h.rooms.every(
          (r) =>
            r &&
            within(r.level, 0, 3) &&
            ['paper', 'floor', 'ceiling'].includes(r.type) &&
            within(r.cell, 0, 2200) &&
            within(r.i, -1, 15) &&
            color(r.c),
        ))) &&
    [undefined, true].includes(h.roofless) &&
    (h.off == null ||
      (Array.isArray(h.off) &&
        h.off.length <= 200 &&
        h.off.every((at) => typeof at === 'string' && /^(ledge|awning):[0-2]:\d{1,4}$/.test(at)))) &&
    typeof h.open === 'boolean' &&
    Array.isArray(h.parts) &&
    h.parts.length <= 400 &&
    h.parts.every(
      (p) =>
        (p.level == null || p.level === 0 || (within(p.level, 1, 3) && h.plans?.[p.level] != null)) &&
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
export const praiseKinds = 6
const day = 24 * 60 * 60 * 1000
export const unusedDays = 90
const clean = (text, most) =>
  typeof text === 'string' ? text.replace(/\s+/g, ' ').trim().slice(0, most) : ''
const within = (n, low, high) => Number.isInteger(n) && n >= low && n <= high
// A lesson goes from the teacher's slides over building to visiting each other.
export const [gather, explain, build, visit] = [0, 1, 2, 3]
export const mostSlides = 20
// A child opens their house on another device with their name and four digits of their own.
const validPin = (pin) => typeof pin === 'string' && /^\d{4}$/.test(pin)
// How long a nickname may be. Some from before this limit have up to ten letters and stay as they are.
export const longestName = 6
const slideText = (text, most) =>
  typeof text === 'string'
    ? text
        .replace(/[^\S\n]+/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
        .slice(0, most)
    : ''
const pictureId = (id) => typeof id === 'string' && /^[a-z0-9]{8,20}$/.test(id)
// The house after a change, or undefined when the change was not made for this one.
function changed(was, { from, v, patch: change }) {
  if (was.v !== from) return
  try {
    const house = patch(was.house, change)
    if (seal(house) === v) return house
  } catch {
    // The whole house is asked for instead.
  }
}
// The slides as they are kept, or undefined when they are not slides at all.
function validDeck(deck) {
  if (!Array.isArray(deck) || !within(deck.length, 1, mostSlides)) return
  return deck.map((slide) => ({
    title: slideText(slide?.title, 60),
    body: slideText(slide?.body, 400),
    ...(typeof slide?.art === 'string' && /^[a-z]{1,12}$/.test(slide.art) && { art: slide.art }),
    ...(pictureId(slide?.pic) && { pic: slide.pic }),
  }))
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
    // An empty one waits for the child to choose anew. Houses from before there were any have none and
    // open with the recovery code.
    sql.exec('CREATE TABLE IF NOT EXISTS pins (id INTEGER PRIMARY KEY, pin TEXT NOT NULL)')
    sql.exec('CREATE TABLE IF NOT EXISTS meta (name TEXT PRIMARY KEY, value TEXT NOT NULL)')
    // Houses still being built. Classmates only learn that a gift box stands there.
    sql.exec('CREATE TABLE IF NOT EXISTS wrapped (id INTEGER PRIMARY KEY)')
    // One sticker a visitor may leave on each finished house. The teacher visits as -1.
    sql.exec(
      'CREATE TABLE IF NOT EXISTS praise (house INTEGER, visitor INTEGER, kind INTEGER, PRIMARY KEY (house, visitor))',
    )
    // Reviews (0) and letters (1) left in the mailbox of a house.
    sql.exec(
      'CREATE TABLE IF NOT EXISTS letters (id INTEGER PRIMARY KEY AUTOINCREMENT, house INTEGER, writer INTEGER, kind INTEGER, text TEXT)',
    )
    // What the teacher put on the slides.
    sql.exec('CREATE TABLE IF NOT EXISTS pictures (id TEXT PRIMARY KEY, data TEXT NOT NULL)')
    this.misses = []
    this.wrongPins = new Map()
    this.seals = new Map()
  }
  // The mark of a house as it is kept, worked out once for as long as the house stays the same.
  sealOf(id, house) {
    const had = this.seals.get(id)
    if (had?.text === house) return had.v
    const v = seal(JSON.parse(house))
    this.seals.set(id, { text: house, v })
    return v
  }
  rows(query, ...params) {
    return this.sql.exec(query, ...params).toArray()
  }
  get(name) {
    return this.rows('SELECT value FROM meta WHERE name=?', name)[0]?.value
  }
  set(name, value) {
    this.sql.exec('INSERT OR REPLACE INTO meta VALUES(?,?)', name, value)
  }
  // Rooms from before teachers opened them have residents but no key.
  exists() {
    return !!this.get('key') || this.rows('SELECT id FROM plots LIMIT 1').length > 0
  }
  // Returns the teacher's key, or null when the code is already in use.
  create(mode) {
    if (this.exists()) return null
    const key = newCode(10)
    this.set('key', key)
    this.set('mode', modes.includes(mode) ? mode : 'pick')
    this.set('lesson', JSON.stringify({ stage: gather }))
    // Villages made before accounts carry no such date and are never cleared away.
    this.set('used', String(Date.now()))
    return key
  }
  // When a village nobody keeps in an account is cleared away, or null for one that stays.
  due() {
    const used = this.get('used')
    return used && !this.get('owner') ? Number(used) + unusedDays * day : null
  }
  visited() {
    const used = this.get('used')
    if (used && Date.now() - Number(used) > day) this.set('used', String(Date.now()))
  }
  opens(key) {
    const right = this.get('key')
    if (!right) return 'missing'
    const now = Date.now()
    this.misses = this.misses.filter((t) => now - t < 60000)
    if (this.misses.length >= 10) return 'wait'
    if (same(key, right)) return 'open'
    this.misses.push(now)
    return 'code'
  }
  // Puts the village into a teacher's account, where it stays until they delete it or leave.
  keep(key, id) {
    const owner = this.get('owner')
    if (owner === id) return 'kept'
    const result = this.opens(key)
    if (result !== 'open') return result
    if (owner) return 'taken'
    this.set('owner', id)
    return 'kept'
  }
  // The teacher closes the village for good.
  drop(key) {
    const result = this.opens(key)
    if (result !== 'open') return { result }
    const owner = this.get('owner')
    this.clear()
    return { result: 'dropped', owner }
  }
  abandon(id) {
    if (this.get('owner') !== id) return false
    this.clear()
    return true
  }
  clear() {
    for (const table of ['plots', 'recovery', 'pins', 'wrapped', 'praise', 'letters', 'pictures', 'meta'])
      this.sql.exec('DELETE FROM ' + table)
    for (const client of this.ctx.getWebSockets()) {
      client.serializeAttachment(null)
      client.close(4008, 'missing')
    }
  }
  // What the owner sees of it in their list.
  card(id) {
    if (this.get('owner') !== id) return null
    const [{ n }] = this.rows('SELECT COUNT(*) AS n FROM plots')
    return { key: this.get('key'), people: n }
  }
  recoveryCode(id) {
    const [row] = this.rows('SELECT code FROM recovery WHERE id=?', id)
    if (row) return row.code
    const code = newCode(6)
    this.sql.exec('INSERT INTO recovery VALUES(?,?)', id, code)
    return code
  }
  // Ten wrong codes a minute for the whole room keeps guessing hopeless.
  guess(socket, right) {
    const now = Date.now()
    this.misses = this.misses.filter((t) => now - t < 60000)
    if (this.misses.length >= 10) socket.close(4007, 'wait')
    else if (right()) return true
    else {
      this.misses.push(now)
      socket.close(4006, 'code')
    }
    return false
  }
  pins() {
    return new Map(this.rows('SELECT * FROM pins').map((r) => [r.id, r.pin]))
  }
  setPin(id, pin) {
    this.sql.exec('INSERT OR REPLACE INTO pins VALUES(?,?)', id, pin)
  }
  // Five wrong ones a minute for each house, so that one child's slips do not shut out the class.
  unlock(socket, id, pin) {
    const now = Date.now()
    const wrong = (this.wrongPins.get(id) ?? []).filter((t) => now - t < 60000)
    this.wrongPins.set(id, wrong)
    if (wrong.length >= 5) socket.close(4007, 'wait')
    else if (validPin(pin) && this.pins().get(id) === pin) {
      this.wrongPins.delete(id)
      return true
    } else {
      wrong.push(now)
      socket.close(4006, 'code')
    }
    return false
  }
  // Who lives here, for the child who is about to press their own name. `by` is what opens the house:
  // the digits, the recovery code, or nothing until new digits are chosen.
  callOver(socket) {
    if (!this.exists()) return socket.close(4008, 'missing')
    const pins = this.pins()
    const list = this.rows('SELECT id, name FROM plots').map(({ id, name }) => ({
      name,
      by: pins.get(id) ? 'pin' : pins.has(id) ? 'new' : 'code',
    }))
    socket.send(JSON.stringify({ type: 'who', list, locked: this.settings().locked }))
  }
  wrapped() {
    return new Set(this.rows('SELECT id FROM wrapped').map((r) => r.id))
  }
  // The houses classmates see only a gift box of: until the village is opened for visits all of
  // them, later those that were not handed in.
  hidden() {
    if (this.lesson().stage === visit) return this.wrapped()
    return new Set(this.rows('SELECT id FROM plots').map((r) => r.id))
  }
  // The village as a teacher sees it, or as the child on plot `mine` does. A `light` screen hears
  // only the mark of each house and asks for those it has not got.
  residents({ teacher = false, mine, light = false, own } = {}) {
    const wrapped = this.wrapped(),
      hidden = this.hidden()
    return this.rows('SELECT * FROM plots ORDER BY id').map(({ id, name, house }) => {
      if (hidden.has(id) && !teacher && id !== mine) return { id, name, gift: true }
      const plot = { id, name, gift: wrapped.has(id) }
      if (light) plot.v = this.sealOf(id, house)
      // A child's own house comes along at once, unless they still have it.
      if (!light || (id === mine && ![true, plot.v].includes(own))) plot.house = JSON.parse(house)
      return plot
    })
  }
  // The houses a light screen asks for, as far as it may see them.
  lend(socket, viewer, ids) {
    if (!Array.isArray(ids) || ids.length > plots.length) return
    const hidden = this.hidden()
    const list = ids.map((id) => {
      const [row] =
        Number.isInteger(id) && (viewer.teacher || id === viewer.id || !hidden.has(id))
          ? this.rows('SELECT house FROM plots WHERE id=?', id)
          : []
      return row ? { id, v: this.sealOf(id, row.house), house: JSON.parse(row.house) } : { id }
    })
    socket.send(JSON.stringify({ type: 'houses', list }))
  }
  // Tell the others about a house. While classmates may not see it, they hear only that the box is
  // there, and hear nothing at all of ordinary saves.
  show({ id, name, house }, except, { quiet = false, opened = false, was } = {}) {
    const gift = this.wrapped().has(id),
      secret = this.hidden().has(id)
    const tell = (more) => JSON.stringify({ type: 'update', id, name, gift, ...more })
    const box = JSON.stringify({ type: 'update', id, name, gift: true })
    let full, light
    for (const client of this.ctx.getWebSockets()) {
      const viewer = client.deserializeAttachment()
      if (client === except || client.readyState !== 1 || !viewer) continue
      if (!secret || viewer.teacher || viewer.id === id)
        client.send(
          viewer.light
            ? // Light screens hear what changed since the house as it was.
              (light ??= tell({
                v: seal(house),
                ...(was && { from: was.v, patch: diff(was.house, house) }),
                ...(opened && { opened }),
              }))
            : (full ??= tell({ house, opened })),
        )
      else if (!quiet && !opened) client.send(box)
    }
  }
  // Every child gets the village anew when it opens for visits or closes again.
  unveil() {
    for (const client of this.ctx.getWebSockets()) {
      const { id, light } = client.deserializeAttachment() ?? {}
      if (id !== undefined && client.readyState === 1)
        client.send(
          JSON.stringify({ type: 'village', plots: this.residents({ mine: id, light, own: true }) }),
        )
    }
  }
  praises() {
    return this.rows('SELECT * FROM praise ORDER BY house, visitor').map((r) => [
      r.house,
      r.visitor,
      r.kind,
    ])
  }
  // A visitor puts a sticker on someone else's finished house, swaps it, or takes it off (null).
  praise(by, { id, kind }) {
    if (id === by || !this.rows('SELECT id FROM plots WHERE id=?', Number(id)).length) return
    // The teacher goes round while the houses are being built and may praise them then.
    if (by >= 0 && this.hidden().has(id)) return
    if (kind === null) this.sql.exec('DELETE FROM praise WHERE house=? AND visitor=?', id, by)
    else if (Number.isInteger(kind) && kind >= 0 && kind < praiseKinds)
      this.sql.exec('INSERT OR REPLACE INTO praise VALUES(?,?,?)', id, by, kind)
    else return
    this.broadcast({ type: 'praise', id, by, kind })
  }
  settings() {
    return { mode: this.get('mode') ?? 'order', locked: this.get('locked') === '1' }
  }
  // What the whole class is doing: the number and name of the lesson, how long is left and how many
  // letters each child may write. `ends` is set while the clock runs and `left` while it is paused.
  // `stage` is where the lesson stands. Villages from before there were stages are open for visits.
  // `hold` takes the children's screens out of their hands: 'lock' stops them, 'follow' shows them
  // what the teacher looks at. `page` is the slide on show.
  lesson() {
    const plan = { n: null, goal: '', ends: null, left: null, quota: 0 }
    Object.assign(plan, { stage: visit, page: 0, hold: null })
    return { ...plan, ...JSON.parse(this.get('lesson') ?? '{}'), now: Date.now() }
  }
  conduct({ n, goal, quota, clock, stage, page, hold }) {
    const { now, ...plan } = this.lesson()
    const before = plan.stage
    if (n === null || within(n, 1, 99)) plan.n = n
    if (goal !== undefined) plan.goal = clean(goal, 20)
    if (within(quota, 0, 10)) plan.quota = quota
    if (within(page, 0, mostSlides - 1)) plan.page = page
    // A new stage starts with the screens back in the children's hands and no clock running.
    if (within(stage, gather, visit) && stage !== before)
      Object.assign(plan, { stage, page: 0, hold: null, ends: null, left: null })
    // Only visitors can go along with the teacher: before that the houses are secret.
    if ([null, 'lock', plan.stage === visit && 'follow'].includes(hold)) plan.hold = hold
    const left = plan.ends === null ? plan.left : Math.max(0, plan.ends - now)
    const limit = 180 * 60000
    if (within(clock, 1, 180)) Object.assign(plan, { ends: now + clock * 60000, left: null })
    else if (clock === 'pause' && plan.ends !== null) Object.assign(plan, { ends: null, left })
    else if (clock === 'go' && plan.left !== null) Object.assign(plan, { ends: now + left, left: null })
    else if (clock === 'more' && left !== null) {
      const longer = Math.min(limit, left + 5 * 60000)
      if (plan.ends === null) plan.left = longer
      else plan.ends = now + longer
    } else if (clock === 'stop') Object.assign(plan, { ends: null, left: null })
    this.set('lesson', JSON.stringify(plan))
    this.broadcast({ type: 'lesson', lesson: this.lesson() })
    if ((plan.stage === visit) !== (before === visit)) this.unveil()
  }
  // The teacher's own slides, or null for the ones the village comes with.
  deck() {
    return JSON.parse(this.get('deck') ?? 'null')
  }
  present(deck) {
    const slides = deck === null ? null : validDeck(deck)
    if (slides === undefined) return
    this.set('deck', JSON.stringify(slides))
    const used = new Set(slides?.map((s) => s.pic))
    for (const { id } of this.rows('SELECT id FROM pictures'))
      if (!used.has(id)) this.sql.exec('DELETE FROM pictures WHERE id=?', id)
    this.broadcast({ type: 'deck', deck: slides })
  }
  hang({ id, data }) {
    if (!pictureId(id) || typeof data !== 'string') return
    if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(data)) return
    const [{ n }] = this.rows('SELECT COUNT(*) AS n FROM pictures')
    if (n < 2 * mostSlides) this.sql.exec('INSERT OR REPLACE INTO pictures VALUES(?,?)', id, data)
  }
  picture(socket, id) {
    const [found] = this.rows('SELECT * FROM pictures WHERE id=?', String(id))
    if (found) socket.send(JSON.stringify({ type: 'picture', ...found }))
  }
  // What the teacher looks at right now, for the screens that follow.
  lead(view) {
    if (!view || typeof view !== 'object' || this.lesson().hold !== 'follow') return
    const message = JSON.stringify({ type: 'view', view })
    if (message.length > 600) return
    for (const client of this.ctx.getWebSockets())
      if (client.readyState === 1 && client.deserializeAttachment()?.id !== undefined)
        client.send(message)
  }
  // The teacher reads every letter, a child only those they wrote or were sent.
  letters(id) {
    const all = this.rows('SELECT * FROM letters ORDER BY id')
    return id === undefined ? all : all.filter((l) => l.house === id || l.writer === id)
  }
  // How many letters each house has, so that children can find an empty mailbox.
  posted() {
    return this.rows('SELECT house, COUNT(*) AS n FROM letters GROUP BY house').map((r) => [
      r.house,
      r.n,
    ])
  }
  write(socket, writer, { house, kind, text }) {
    const words = clean(text, 200)
    const refuse = (why) => socket.send(JSON.stringify({ type: 'unsent', why }))
    if (!words || !within(kind, 0, 1) || house === writer) return refuse('empty')
    if (!this.rows('SELECT id FROM plots WHERE id=?', Number(house)).length) return refuse('gone')
    // The teacher, who writes as -1, may leave a word at any house at any time.
    if (writer >= 0) {
      if (this.hidden().has(house)) return refuse('gift')
      const [{ n }] = this.rows('SELECT COUNT(*) AS n FROM letters WHERE writer=?', writer)
      if (n >= this.lesson().quota) return refuse('quota')
    }
    this.sql.exec(
      'INSERT INTO letters (house, writer, kind, text) VALUES(?,?,?,?)',
      house,
      writer,
      kind,
      words,
    )
    const [letter] = this.rows('SELECT * FROM letters ORDER BY id DESC LIMIT 1')
    this.post([house, writer], { house, letter })
  }
  // `news` is what became of one letter. Light screens hear only that.
  post(people, news) {
    const posted = this.posted()
    for (const client of this.ctx.getWebSockets()) {
      const who = client.deserializeAttachment()
      if (client.readyState !== 1 || !who || who.choosing) continue
      if (who.light && news) {
        const { house, letter, gone } = news
        const [, n = 0] = posted.find(([id]) => id === house) ?? []
        const reads = who.teacher || people.includes(who.id)
        client.send(JSON.stringify({ type: 'mail', house, n, ...(reads && { letter, gone }) }))
        continue
      }
      const letters = who.teacher
        ? this.letters()
        : people.includes(who.id)
          ? this.letters(who.id)
          : undefined
      client.send(JSON.stringify({ type: 'letters', posted, letters }))
    }
  }
  teach(socket, { teacher: key, light }) {
    const right = this.get('key')
    if (!this.guess(socket, () => right && same(key, right))) return
    socket.serializeAttachment({ teacher: true, ...(light && { light: true }) })
    socket.send(
      JSON.stringify({
        type: 'ready',
        teacher: true,
        light: !!light,
        plots: this.residents({ teacher: true, light }),
        praises: this.praises(),
        lesson: this.lesson(),
        deck: this.deck(),
        posted: this.posted(),
        letters: this.letters(),
        owned: !!this.get('owner'),
        expires: !!this.due(),
        ...this.settings(),
      }),
    )
  }
  manage(socket, data) {
    if (data.type === 'settings') {
      if (modes.includes(data.mode)) this.set('mode', data.mode)
      if (typeof data.locked === 'boolean') this.set('locked', data.locked ? '1' : '0')
    }
    if (data.type === 'evict') this.evict(data.id, data.name)
    if (data.type === 'unpin' && this.rows('SELECT id FROM plots WHERE id=?', Number(data.id)).length)
      this.setPin(Number(data.id), '')
    if (data.type === 'lesson' && this.get('key')) this.conduct(data)
    if (data.type === 'deck' && this.get('key')) this.present(data.deck)
    if (data.type === 'view' && this.get('key')) this.lead(data.view)
    if (data.type === 'picture' && this.get('key'))
      data.data === undefined ? this.picture(socket, data.id) : this.hang(data)
    if (data.type === 'unpost' && this.get('key')) {
      const [letter] = this.rows('SELECT * FROM letters WHERE id=?', Number(data.id))
      if (!letter) return
      this.sql.exec('DELETE FROM letters WHERE id=?', letter.id)
      this.post([letter.house, letter.writer], { house: letter.house, gone: letter.id })
    }
    if (data.type === 'praise' && this.get('key')) this.praise(-1, data)
    if (data.type === 'letter' && this.get('key')) this.write(socket, -1, data)
    if (['settings', 'evict', 'unpin', 'members'].includes(data.type)) this.members(socket)
  }
  members(socket) {
    const online = new Set(this.ctx.getWebSockets().map((c) => c.deserializeAttachment()?.id)),
      wrapped = this.wrapped(),
      pins = this.pins()
    const list = this.rows('SELECT id, name FROM plots ORDER BY id').map(({ id, name }) => ({
      id,
      name,
      code: this.recoveryCode(id),
      online: online.has(id),
      gift: wrapped.has(id),
      pin: pins.get(id) ? 'set' : pins.has(id) ? 'new' : null,
    }))
    socket.send(JSON.stringify({ type: 'members', list, ...this.settings() }))
  }
  evict(id, name) {
    // The name guards against clearing a plot that changed hands after the list was drawn.
    if (!this.rows('SELECT id FROM plots WHERE id=? AND name=?', id, name).length) return
    this.sql.exec('DELETE FROM plots WHERE id=?', id)
    this.sql.exec('DELETE FROM recovery WHERE id=?', id)
    this.sql.exec('DELETE FROM pins WHERE id=?', id)
    this.wrongPins.delete(id)
    this.sql.exec('DELETE FROM wrapped WHERE id=?', id)
    this.sql.exec('DELETE FROM praise WHERE house=? OR visitor=?', id, id)
    const friends = this.letters(id).map((l) => (l.house === id ? l.writer : l.house))
    this.sql.exec('DELETE FROM letters WHERE house=? OR writer=?', id, id)
    for (const client of this.ctx.getWebSockets())
      if (client.deserializeAttachment()?.id === id) {
        client.serializeAttachment(null)
        client.close(4005, 'cleared')
      }
    this.broadcast({ type: 'cleared', id })
    if (friends.length) this.post(friends)
  }
  // The plot for a new resident, or undefined when they still have to choose.
  assign(socket, taken, wanted, light) {
    const free = inOrder.filter((n) => !taken.has(n))
    if (!free.length) return void socket.close(4001, 'full')
    const { mode } = this.settings()
    if (mode === 'order') return free[0]
    if (mode === 'random') return free[crypto.getRandomValues(new Uint32Array(1))[0] % free.length]
    if (free.includes(wanted)) return wanted
    socket.serializeAttachment({ choosing: true, ...(light && { light: true }) })
    socket.send(
      JSON.stringify({
        type: 'choose',
        light,
        plots: this.residents({ light }),
        lost: wanted != null,
      }),
    )
  }
  broadcast(data, except) {
    const message = JSON.stringify(data)
    for (const client of this.ctx.getWebSockets())
      if (client !== except && client.readyState === 1 && client.deserializeAttachment())
        client.send(message)
  }
  join(socket, data) {
    if (!this.exists()) return socket.close(4008, 'missing')
    this.visited()
    if (data.teacher !== undefined) return this.teach(socket, data)
    const light = !!data.light
    if (!/^[a-f0-9-]{36}$/.test(data.token) || typeof data.name !== 'string' || !data.name.trim())
      return socket.close(4000, 'name')
    const rows = this.rows('SELECT * FROM plots ORDER BY id')
    let existing = rows.find((r) => r.token === data.token)
    const typed = data.name.trim().slice(0, 10)
    const short = typed.slice(0, longestName).trim()
    const named =
      rows.find((r) => r.name === typed) ??
      rows.find((r) => r.name === short) ??
      // An older, longer nickname of which no more can be typed now.
      rows.find(
        (r) =>
          r !== existing &&
          r.name.length > longestName &&
          r.name.startsWith(short) &&
          short.length === longestName,
      )
    const name = named?.name ?? short
    if (data.recover != null) {
      if (!this.guess(socket, () => named && same(data.recover, this.recoveryCode(named.id)))) return
      existing = named
    } else if (data.pin != null) {
      // Asked for even on a device that holds the key: children share those.
      if (!named) return socket.close(4006, 'code')
      if (!this.unlock(socket, named.id, data.pin)) return
      existing = named
    } else if (validPin(data.newPin) && named && this.pins().get(named.id) === '') existing = named
    // Checked before space is, so a returning child is asked for a code even in a full village.
    if (named && named !== existing) return socket.close(4002, 'nickname')
    if (!existing && this.settings().locked) return socket.close(4009, 'locked')
    const id = existing?.id ?? this.assign(socket, new Set(rows.map((r) => r.id)), data.plot, light)
    if (id === undefined) return
    const house = existing ? JSON.parse(existing.house) : vacant()
    this.sql.exec(
      'INSERT OR REPLACE INTO plots VALUES(?,?,?,?)',
      id,
      existing?.token ?? data.token,
      name,
      JSON.stringify(house),
    )
    if (!existing) this.sql.exec('INSERT OR REPLACE INTO wrapped VALUES(?)', id)
    if (validPin(data.newPin) && !this.pins().get(id)) this.setPin(id, data.newPin)
    for (const other of this.ctx.getWebSockets()) {
      if (other.deserializeAttachment()?.id !== id) continue
      other.serializeAttachment(null)
      other.close(4003, 'replaced')
    }
    socket.serializeAttachment({ id, name, ...(light && { light }) })
    socket.send(
      JSON.stringify({
        type: 'ready',
        id,
        name,
        light,
        plots: this.residents({ mine: id, light, own: data.own }),
        praises: this.praises(),
        lesson: this.lesson(),
        deck: this.deck(),
        posted: this.posted(),
        letters: this.letters(id),
        recovery: this.recoveryCode(id),
        pinned: !!this.pins().get(id),
        fresh: !existing,
        // Older rooms have no teacher, so whoever settled first looks after them.
        host: id === home && !this.get('key'),
        token: existing?.token ?? data.token,
      }),
    )
    this.show({ id, name, house }, socket)
  }
  webSocketMessage(socket, raw) {
    // How a screen finds out that its line is dead. The live site answers this without waking up.
    if (raw === 'ping') return socket.send('pong')
    const player = socket.deserializeAttachment()
    // Only a teacher sends pictures.
    if (typeof raw !== 'string' || raw.length > (player?.teacher ? 420000 : 120000))
      return socket.close(4004, 'size')
    try {
      const data = JSON.parse(raw)
      if (player && data.type === 'houses') return this.lend(socket, player, data.ids)
      if (!player && data.type === 'who') return this.callOver(socket)
      if (!player || player.choosing) return this.join(socket, data)
      if (player.teacher) return this.manage(socket, data)
      const { id, name } = player
      if (
        id === home &&
        ['members', 'evict', 'unpin'].includes(data.type) &&
        !this.get('key') &&
        data.id !== home
      )
        return this.manage(socket, data)
      if (data.type === 'pin') return void (validPin(data.pin) && this.setPin(id, data.pin))
      if (data.type === 'picture') return this.picture(socket, data.id)
      if (data.type === 'praise') return this.praise(id, data)
      if (data.type === 'letter') return this.write(socket, id, data)
      if (data.type === 'save') {
        const reply = (type) => socket.send(JSON.stringify({ type, seq: data.seq }))
        const [row] = this.rows('SELECT house FROM plots WHERE id=?', id)
        const was = row && { house: JSON.parse(row.house), v: this.sealOf(id, row.house) }
        const house = data.patch ? was && changed(was, data) : data.house
        if (data.patch && !house) return reply('whole')
        if (!validHouse(house)) return reply('rejected')
        this.sql.exec('UPDATE plots SET house=? WHERE id=?', JSON.stringify(house), id)
        reply('saved')
        this.show({ id, name, house }, socket, { quiet: true, was })
      }
      if (data.type === 'wrap' && typeof data.on === 'boolean') {
        if (data.on === this.wrapped().has(id)) return
        if (data.on) this.sql.exec('INSERT INTO wrapped VALUES(?)', id)
        else this.sql.exec('DELETE FROM wrapped WHERE id=?', id)
        const house = JSON.parse(this.rows('SELECT house FROM plots WHERE id=?', id)[0].house)
        this.show({ id, name, house }, undefined, { opened: !data.on })
      }
    } catch {
      socket.close(4004, 'data')
    }
  }
  webSocketClose(socket) {
    const p = socket.deserializeAttachment()
    if (p?.teacher && this.lesson().hold) {
      // Nobody is left who could give the screens back.
      const others = this.ctx.getWebSockets().filter((c) => c !== socket && c.readyState === 1)
      if (!others.some((c) => c.deserializeAttachment()?.teacher)) this.conduct({ hold: null })
    }
    if (p?.id === undefined) return
    // Children walk the village unseen, so only a teacher's list needs to know who went.
    for (const client of this.ctx.getWebSockets())
      if (client !== socket && client.readyState === 1 && client.deserializeAttachment()?.teacher)
        client.send(JSON.stringify({ type: 'left', id: p.id }))
  }
}
