// What travels between a village and the screens of its class. Of a house only what changed is
// sent, so that a class can build together over a very slow line.
const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v)
const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b)

// A change is one of:
//   [0, value]                 something else stands here now
//   [1, { key: change }, keys]  these keys changed, those keys are gone
//   [2, at, count, items]      in a list, `count` things from `at` on make way for `items`
//   [3, at, change, at, change ...]  these things in a list changed
export function diff(a, b) {
  if (same(a, b)) return null
  if (Array.isArray(a) && Array.isArray(b)) {
    let start = 0,
      end = 0
    const most = Math.min(a.length, b.length)
    while (start < most && same(a[start], b[start])) start++
    while (end < most - start && same(a[a.length - 1 - end], b[b.length - 1 - end])) end++
    const swap = [2, start, a.length - start - end, b.slice(start, b.length - end)]
    if (a.length !== b.length) return swap
    const each = [3]
    for (let i = start; i < a.length - end; i++) {
      const change = diff(a[i], b[i])
      if (change) each.push(i, change)
    }
    return JSON.stringify(each).length < JSON.stringify(swap).length ? each : swap
  }
  if (isObject(a) && isObject(b)) {
    const changes = {}
    for (const key of Object.keys(b)) {
      const change = key in a ? diff(a[key], b[key]) : [0, b[key]]
      if (change) changes[key] = change
    }
    const gone = Object.keys(a).filter((key) => !(key in b))
    return gone.length ? [1, changes, gone] : [1, changes]
  }
  return [0, b]
}
const place = (n, most) => {
  if (!Number.isInteger(n) || n < 0 || n > most) throw Error('No such place')
  return n
}
// Leaves `a` as it is. Throws when the change was not made for it.
export function patch(a, change) {
  if (!change) return a
  const [kind, ...rest] = change
  if (kind === 0) return rest[0]
  if (kind === 1 && isObject(a)) {
    const next = { ...a }
    for (const [key, part] of Object.entries(rest[0])) {
      if (key === '__proto__') throw Error('No such key')
      next[key] = patch(a[key], part)
    }
    for (const key of rest[1] ?? []) delete next[key]
    return next
  }
  if (!Array.isArray(a)) throw Error('Not made for this')
  if (kind === 2) {
    const [at, count, items] = rest
    place(count, a.length - place(at, a.length))
    if (!Array.isArray(items)) throw Error('Not a list')
    return [...a.slice(0, at), ...items, ...a.slice(at + count)]
  }
  if (kind !== 3) throw Error('Unknown change')
  const next = [...a]
  for (let i = 0; i < rest.length; i += 2) {
    const at = place(rest[i], a.length - 1)
    next[at] = patch(a[at], rest[i + 1])
  }
  return next
}
// A short mark that two sides compare to know that they hold the same house, whatever the order
// of its keys.
export function seal(v) {
  let a = 0xdeadbeef,
    b = 0x41c6ce57
  const eat = (text) => {
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i)
      a = Math.imul(a ^ c, 2654435761)
      b = Math.imul(b ^ c, 1597334677)
    }
  }
  const walk = (v) => {
    if (Array.isArray(v)) {
      eat('[')
      for (const x of v) {
        walk(x)
        eat(',')
      }
    } else if (isObject(v)) {
      eat('{')
      for (const key of Object.keys(v).sort()) {
        eat(key + ':')
        walk(v[key])
        eat(',')
      }
    } else eat(JSON.stringify(v) ?? '')
  }
  walk(v)
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36)
}
const copy = (v) => JSON.parse(JSON.stringify(v))

// Sends a child's own house, one save at a time: whatever is done while a save is on its way goes
// out together in the next one.
export function createSaver(send) {
  let last = null,
    waiting = false,
    more = null,
    seq = 0
  function push(house) {
    const next = copy(house),
      v = seal(next)
    if (last?.v === v) return false
    send(
      last
        ? { type: 'save', seq: ++seq, from: last.v, v, patch: diff(last.house, next) }
        : { type: 'save', seq: ++seq, house: next },
    )
    last = { house: next, v }
    waiting = true
    more = null
    return true
  }
  return {
    // The house as last sent, with its mark.
    get last() {
      return last
    },
    // What the village has, after joining it. Nothing is on its way any more.
    start(house) {
      last = house ? { house, v: seal(house) } : null
      waiting = false
      more = null
    },
    // `now` when something follows that needs the house to be there, such as handing it in.
    // Returns whether anything is still to be answered.
    save(house, now = false) {
      if (waiting && !now) more = house
      else push(house)
      return waiting
    },
    flush() {
      if (more) push(more)
    },
    // The answer to a save: 'saved', 'rejected', or 'whole' when the village needs all of it.
    // Returns 'saved' or 'rejected' once nothing is left to send.
    answer(type, n, house) {
      if (n !== seq) return null
      waiting = false
      if (type !== 'saved') last = null
      if (type === 'whole') push(more ?? house)
      else if (more) push(more)
      return waiting ? null : type
    },
  }
}
// The houses of the others as the village last told them, by plot. Only those that are new or
// changed are asked for, a few at a time, so that a word from the teacher never waits for long.
export function createHouses({ send, order, arrived }) {
  const known = new Map(),
    wanted = new Map()
  let asking = null
  function ask() {
    if (asking || !wanted.size) return
    asking = order([...wanted.keys()]).slice(0, 6)
    send({ type: 'houses', ids: asking })
  }
  return {
    // The house as far as it is known: perhaps an older one, or null, while it is on its way.
    want(id, v) {
      const had = known.get(id)
      if (had?.v === v) wanted.delete(id)
      else wanted.set(id, v)
      return had?.house ?? null
    },
    // It may not be seen at the moment.
    unwant: (id) => void wanted.delete(id),
    ask,
    waiting: (id) => wanted.has(id),
    drop(id) {
      known.delete(id)
      wanted.delete(id)
    },
    // Another line, or another list: what was asked for will not come.
    restart() {
      wanted.clear()
      asking = null
    },
    clear() {
      known.clear()
      this.restart()
    },
    keep: (id, house, v = seal(house)) => known.set(id, { house, v }),
    // A change to a house, which has to be asked for when it was not made for the one that is here.
    change(id, { from, v, patch: change }) {
      const had = known.get(id)
      if (change && had?.v === from && !wanted.has(id))
        try {
          const house = patch(had.house, change)
          if (seal(house) === v) {
            known.set(id, { house, v })
            return house
          }
        } catch {
          // Asked for as a whole below.
        }
      return this.want(id, v)
    },
    receive(list) {
      for (const { id, v, house } of list) {
        if (house) known.set(id, { house, v })
        wanted.delete(id)
        arrived(id, house ?? null)
      }
      asking = null
      ask()
    },
  }
}
