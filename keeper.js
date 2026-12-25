// The villages a teacher keeps in their ChubbyEdu account.
// One keeper per account remembers the codes; every village knows for itself whose it is.
export class Keeper {
  constructor(sql) {
    this.sql = sql
    sql.exec('CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY, added INTEGER NOT NULL)')
  }
  add(code) {
    this.sql.exec('INSERT OR IGNORE INTO rooms VALUES(?,?)', code, Date.now())
  }
  remove(code) {
    this.sql.exec('DELETE FROM rooms WHERE code=?', code)
  }
  list() {
    return this.sql
      .exec('SELECT code FROM rooms ORDER BY added DESC')
      .toArray()
      .map((r) => r.code)
  }
}
const isCode = (code) => typeof code === 'string' && /^[A-Z0-9]{4,10}$/.test(code)
// The code goes on the list first: a village that says it is kept can then always be found again.
async function keep(code, key, user, { village, keeper }) {
  await keeper(user.id).add(code)
  const result = await village(code).keep(key, user.id)
  if (result !== 'kept') await keeper(user.id).remove(code)
  return result
}
// What a teacher may ask for outside of a village. `user` is null when nobody is signed in.
export async function answer(path, input, user, store) {
  const { village, keeper, newCode } = store
  if (path === '/new') {
    for (let i = 0; i < 5; i++) {
      const code = newCode()
      const key = await village(code).create(input.mode)
      if (!key) continue
      const kept = !!user && (await keep(code, key, user, store)) === 'kept'
      return { code, key, kept }
    }
    return null
  }
  if (path === '/me') {
    if (!user) return { user: null }
    const codes = await keeper(user.id).list()
    const rooms = await Promise.all(
      codes.slice(0, 100).map(async (code) => ({ code, ...(await village(code).card(user.id)) })),
    )
    return { user: { name: user.name }, rooms: rooms.filter((r) => r.key) }
  }
  if (!isCode(input.code) || typeof input.key !== 'string') return null
  if (path === '/keep')
    return { result: user ? await keep(input.code, input.key, user, store) : 'guest' }
  if (path === '/drop') {
    const { result, owner } = await village(input.code).drop(input.key)
    if (owner) await keeper(owner).remove(input.code)
    return { result }
  }
  return null
}
// Everything an account kept, when the teacher leaves ChubbyEdu. Safe to run again after a failure.
export async function forget(id, { village, keeper }) {
  let rooms = 0
  for (const code of await keeper(id).list()) {
    if (await village(code).abandon(id)) rooms++
    await keeper(id).remove(code)
  }
  return { rooms }
}
