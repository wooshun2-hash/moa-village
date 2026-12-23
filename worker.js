import { DurableObject } from 'cloudflare:workers'
import { Room } from './room.js'

export default {
  fetch(req, env, ctx) {
    const code = new URL(req.url).pathname.match(/^\/room\/([A-Z0-9]{4,10})$/)?.[1]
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
