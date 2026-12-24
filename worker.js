import { DurableObject } from 'cloudflare:workers'
import { Room, newRoomCode } from './room.js'

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url)
    if (req.headers.has('Origin') && req.headers.get('Origin') !== url.origin)
      return new Response(null, { status: 403 })
    if (url.pathname === '/new' && req.method === 'POST') {
      for (let i = 0; i < 5; i++) {
        const code = newRoomCode()
        const key = await ctx.exports.Village.getByName(code).create(url.searchParams.get('mode'))
        if (key) return Response.json({ code, key })
      }
      return new Response(null, { status: 503 })
    }
    const code = url.pathname.match(/^\/room\/([A-Z0-9]{4,10})$/)?.[1]
    if (!code || req.headers.get('Upgrade')?.toLowerCase() !== 'websocket')
      return new Response('Not found', { status: 404 })
    return ctx.exports.Village.getByName(code).fetch(req)
  },
}
export class Village extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    this.room = new Room(ctx, ctx.storage.sql)
  }
  create(mode) {
    return this.room.create(mode)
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
