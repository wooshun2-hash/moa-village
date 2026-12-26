import { WebSocketServer } from 'ws'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { Room, newRoomCode } from './room.js'
import { Keeper, answer } from './keeper.js'

function openRoom(code) {
  const db = new DatabaseSync('.rooms/' + code + '.sqlite')
  const clients = new Set()
  const room = new Room(
    { getWebSockets: () => [...clients].filter((c) => c.readyState === 1) },
    {
      exec: (query, ...params) => {
        const rows = db.prepare(query).all(...params)
        return { toArray: () => rows }
      },
    },
  )
  return { room, clients, db }
}
export function serveRooms(server) {
  const rooms = new Map()
  const ws = new WebSocketServer({
    noServer: true,
    maxPayload: 500000,
    perMessageDeflate: { threshold: 0 },
  })
  mkdirSync('.rooms', { recursive: true })
  const accounts = new Map()
  const keeper = (id) => {
    if (!accounts.has(id)) {
      const db = new DatabaseSync(':memory:')
      const exec = (query, ...params) => {
        const rows = db.prepare(query).all(...params)
        return { toArray: () => rows }
      }
      accounts.set(id, new Keeper({ exec }))
    }
    return accounts.get(id)
  }
  // Calls the village that is open, or opens it for just this call.
  const village = (code) =>
    new Proxy(
      {},
      {
        get:
          (_, method) =>
          (...args) => {
            if (rooms.has(code)) return rooms.get(code).room[method](...args)
            const { room, db } = openRoom(code)
            try {
              return room[method](...args)
            } finally {
              db.close()
            }
          },
      },
    )
  // Nobody can sign in for real here, so the cookie "teacher" says who it is.
  server.middlewares.use(async (req, res, next) => {
    const { pathname, searchParams } = new URL(req.url, 'http://local')
    if (!['/new', '/keep', '/drop', '/me'].includes(pathname)) return next()
    let body = ''
    for await (const part of req) body += part
    const name = req.headers.cookie?.match(/(?:^|; )teacher=([^;]+)/)?.[1]
    const user = name ? { id: name, name: decodeURIComponent(name) } : null
    const input = body ? JSON.parse(body) : { mode: searchParams.get('mode') }
    const data = await answer(pathname, input, user, { village, keeper, newCode: newRoomCode })
    res.statusCode = data ? 200 : 400
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify(data ?? {}))
  })
  server.httpServer.on('upgrade', (req, socket, head) => {
    const code = req.url.match(/^\/room\/([A-Z0-9]{4,10})$/)?.[1]
    if (!code) return
    ws.handleUpgrade(req, socket, head, (client) => {
      if (!rooms.has(code)) rooms.set(code, openRoom(code))
      const { clients, room, db } = rooms.get(code)
      clients.add(client)
      client.serializeAttachment = (data) => (client.player = data)
      client.deserializeAttachment = () => client.player
      client.on('error', () => client.terminate())
      client.on('message', (raw) => room.webSocketMessage(client, raw.toString()))
      client.on('close', () => {
        clients.delete(client)
        room.webSocketClose(client)
        if (!clients.size) {
          db.close()
          rooms.delete(code)
        }
      })
    })
  })
}
