import { WebSocketServer } from 'ws'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { Room } from './room.js'

export function serveRooms(server) {
  const rooms = new Map()
  const ws = new WebSocketServer({ noServer: true, maxPayload: 32000 })
  mkdirSync('.rooms', { recursive: true })
  server.httpServer.on('upgrade', (req, socket, head) => {
    const code = req.url.match(/^\/room\/([A-Z0-9]{4,10})$/)?.[1]
    if (!code) return
    ws.handleUpgrade(req, socket, head, (client) => {
      if (!rooms.has(code)) {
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
        rooms.set(code, { room, clients, db })
      }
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
