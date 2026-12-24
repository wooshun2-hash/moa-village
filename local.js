import { WebSocketServer } from 'ws'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { Room, newRoomCode } from './room.js'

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
  const ws = new WebSocketServer({ noServer: true, maxPayload: 32000 })
  mkdirSync('.rooms', { recursive: true })
  server.middlewares.use('/new', (req, res, next) => {
    if (req.method !== 'POST') return next()
    const code = newRoomCode()
    const { room, db } = openRoom(code)
    const key = room.create(new URL(req.url, 'http://local').searchParams.get('mode'))
    db.close()
    res.statusCode = key ? 200 : 503
    res.end(JSON.stringify({ code, key }))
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
