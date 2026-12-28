import { DurableObject, WorkerEntrypoint } from 'cloudflare:workers'
import { Room, newRoomCode } from './room.js'
import { Keeper, answer, forget } from './keeper.js'
import { toolLock } from './tool-lock.js'

const store = (exports) => ({
  village: (code) => exports.Village.getByName(code),
  keeper: (id) => exports.Teacher.getByName(id),
  newCode: newRoomCode,
})
// Who is signed in to ChubbyEdu. The account service reads its own cookie.
async function whoIs(req, env) {
  const cookie = req.headers.get('Cookie') ?? ''
  if (!/chubby_sid=/.test(cookie)) return null
  const { user } = await env.CHUBBY_AUTH.session(cookie, req.cf?.country)
  return user ? { id: String(user.id), name: String(user.name ?? '') } : null
}
const reply = (data, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } })

// Cloudflare adds its visit counter to a page unless the page says no-transform.
// A student who opens a room link gets the page without it.
async function page(req, env, url) {
  const res = await env.ASSETS.fetch(req)
  if (!url.searchParams.has('room')) return res
  const headers = new Headers(res.headers)
  headers.set('Cache-Control', 'public, max-age=0, must-revalidate, no-transform')
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers })
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url)
    if (['/', '/en', '/en/'].includes(url.pathname) && ['GET', 'HEAD'].includes(req.method))
      return page(req, env, url)
    if (req.headers.has('Origin') && req.headers.get('Origin') !== url.origin)
      return new Response(null, { status: 403 })
    const wants = { '/new': 'POST', '/keep': 'POST', '/drop': 'POST', '/me': 'GET' }[url.pathname]
    if (wants === req.method) {
      if (url.pathname === '/new') {
        const lock = await toolLock(req, env, 'class-village', url.searchParams.get('lang') === 'en' ? 'en' : 'ko')
        if (lock) return reply({ lock }, 403)
      }
      let user = null
      try {
        user = await whoIs(req, env)
      } catch (error) {
        // A class can still open a village while the account service is away.
        console.error('account service', error)
        if (url.pathname !== '/new') return reply({}, 503)
      }
      const input =
        url.pathname === '/new'
          ? { mode: url.searchParams.get('mode') }
          : wants === 'POST'
            ? await req.json().catch(() => ({}))
            : {}
      const data = await answer(url.pathname, input ?? {}, user, store(ctx.exports))
      return data ? reply(data) : reply({}, url.pathname === '/new' ? 503 : 400)
    }
    const code = url.pathname.match(/^\/room\/([A-Z0-9]{4,10})$/)?.[1]
    if (!code || req.headers.get('Upgrade')?.toLowerCase() !== 'websocket')
      return new Response('Not found', { status: 404 })
    return ctx.exports.Village.getByName(code).fetch(req)
  },
}
// Only the account service can call this, over a service binding. It is not open to the internet.
export class ChubbyHooks extends WorkerEntrypoint {
  deleteUser(id) {
    if (!id) throw Error('Whose villages?')
    return forget(String(id), store(this.ctx.exports))
  }
}
export class Teacher extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    this.keeper = new Keeper(ctx.storage.sql)
  }
  add(code) {
    this.keeper.add(code)
  }
  remove(code) {
    this.keeper.remove(code)
  }
  list() {
    return this.keeper.list()
  }
}
export class Village extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    this.room = new Room(ctx, ctx.storage.sql)
    // Screens ask now and then whether the line still works. This does not wake a sleeping village.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'))
  }
  async create(mode) {
    const key = this.room.create(mode)
    if (key) await this.ctx.storage.setAlarm(this.room.due())
    return key
  }
  keep(key, id) {
    return this.room.keep(key, id)
  }
  card(id) {
    return this.room.card(id)
  }
  drop(key) {
    return this.room.drop(key)
  }
  abandon(id) {
    return this.room.abandon(id)
  }
  async alarm() {
    const due = this.room.due()
    if (due === null) return
    if (due <= Date.now()) this.room.clear()
    else await this.ctx.storage.setAlarm(due)
  }
  fetch() {
    const [client, socket] = Object.values(new WebSocketPair())
    this.ctx.acceptWebSocket(socket)
    return new Response(null, { status: 101, webSocket: client })
  }

  webSocketMessage(socket, data) {
    this.room.webSocketMessage(socket, data)
  }
  webSocketClose(socket, code, reason) {
    if (code >= 1000 && code < 5000 && ![1004, 1005, 1006, 1015].includes(code))
      socket.close(code, reason)
    else socket.close()
    this.room.webSocketClose(socket)
  }
}
