import { createHash, randomBytes, randomUUID } from 'node:crypto'
import type { WebSocket } from 'ws'
import { packet, type Packet } from '../../packages/protocol/index.ts'
import { DT } from '../../packages/game-config/index.ts'
import type { Message, Player, RoomInfo } from '../../packages/shared/types.ts'
import { trade } from '../../packages/simulation/combat.ts'
import { Match } from '../../packages/simulation/match.ts'
import type { Repository } from '../../packages/database/index.ts'

type Room = { game: Match; secret: string; hidden: boolean; teamChat: [string[], string[]] }
type Peer = {
  ws: WebSocket
  id: string
  name: string
  room?: Room
  p?: Player
  last: number
  tokens: number
  expires: number
  ping: number
  rtt: number
  seq: number
  action: number
}
const hash = (s: string) => createHash('sha256').update(s).digest('hex')
function send(c: Peer, m: Message) {
  if (c.ws.readyState === 1 && c.ws.bufferedAmount < 300000)
    c.ws.send(
      JSON.stringify(m, (_, v) =>
        typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 10000) / 10000 : v,
      ),
    )
}
const error = (c: Peer, text: string) => send(c, { type: 'error', text })
export class Lobby {
  rooms = new Map<string, Room>()
  peers = new Set<Peer>()
  sessions = new Map<string, Peer>()
  frame = 0
  profiles: Record<string, string>
  repo: Repository
  grace: number
  constructor(repo: Repository, grace = 12000) {
    this.repo = repo
    this.grace = grace
    this.profiles = repo.read('profiles', {})
  }
  open(ws: WebSocket) {
    const c: Peer = {
      ws,
      id: '',
      name: '',
      last: Date.now(),
      tokens: 90,
      expires: 0,
      ping: 0,
      rtt: 0,
      seq: 0,
      action: 0,
    }
    this.peers.add(c)
    ws.on('error', () => ws.terminate())
    ws.on('pong', () => {
      c.rtt = Date.now() - c.ping
      c.ping = 0
    })
    ws.on('message', (buf) => {
      try {
        const now = Date.now()
        c.tokens = Math.min(90, c.tokens + (now - c.last) * 0.065) - 1
        c.last = now
        if (c.tokens < 0) return ws.close(1008)
        const parsed = packet.safeParse(JSON.parse(buf.toString()))
        if (!parsed.success) {
          error(c, 'Dữ liệu hoặc phiên bản không hợp lệ')
          return
        }
        this.receive(c, parsed.data)
      } catch {
        ws.close(1007)
      }
    })
    ws.on('close', () => {
      this.peers.delete(c)
      if (c.id && this.sessions.get(c.id) === c) {
        if (c.p && c.room) {
          const s = c.room.game.s
          c.p.online = false
          c.room.game.inputs.delete(c.id)
          if (s.host === c.id) s.host = s.players.find((t) => !t.bot && t.online)?.id ?? c.id
          c.expires = Date.now() + this.grace
        } else this.sessions.delete(c.id)
      }
    })
  }
  list(c: Peer) {
    const rooms: RoomInfo[] = []
    for (const { game, hidden, secret } of this.rooms.values()) {
      if (hidden) continue
      const { title, mode, map, code, phase, players, bots, minutes, limit, difficulty, friendly } = game.s
      rooms.push({
        title,
        mode,
        map,
        code,
        phase,
        count: players.length,
        locked: !!secret,
        bots,
        minutes,
        limit,
        difficulty,
        friendly,
      })
    }
    send(c, { type: 'rooms', rooms })
  }
  leave(c: Peer) {
    if (c.p && c.room) {
      const game = c.room.game
      game.remove(c.p)
      if (!game.s.players.some((p) => !p.bot)) {
        this.rooms.delete(game.s.code)
        game.dispose()
      }
      c.room = undefined
      c.p = undefined
    }
    if (c.ws.readyState === 1) send(c, { type: 'leave', history: this.repo.history(c.id) })
    this.list(c)
  }
  hello(c: Peer, m: Extract<Packet, { type: 'hello' }>) {
    if (c.id) return
    const token = m.token && this.profiles[hash(m.token)] ? m.token : randomBytes(32).toString('hex')
    const key = hash(token)
    if (!this.profiles[key]) {
      this.profiles[key] = randomUUID()
      this.repo.write('profiles', this.profiles)
    }
    c.id = this.profiles[key]
    c.name = m.name
    const prev = this.sessions.get(c.id)
    if (prev) {
      c.p = prev.p
      c.room = prev.room
      if (c.p) {
        c.p.online = true
        if (c.room && !c.room.game.s.players.some((t) => t.id === c.room?.game.s.host && t.online))
          c.room.game.s.host = c.id
        c.p.ack = 0
        c.room?.game.inputs.delete(c.id)
      }
      prev.ws.close(4001)
    }
    this.sessions.set(c.id, c)
    send(c, { type: 'hello', id: c.id, token, history: this.repo.history(c.id) })
    this.list(c)
  }
  receive(c: Peer, m: Packet) {
    if (m.type === 'hello') return this.hello(c, m)
    if (!c.id || this.sessions.get(c.id) !== c) return
    if (m.type === 'ping') return send(c, { type: 'pong', sent: m.sent })
    if (m.type !== 'input') {
      const now = Date.now()
      if (c.action > now + 1000) return
      c.action = Math.max(c.action, now) + 100
    }
    if (!c.room) {
      if (m.type === 'create') {
        if (this.rooms.size >= 64) return error(c, 'Máy chủ đã đầy')
        let code: string
        do {
          code = randomBytes(3).toString('hex').toUpperCase()
        } while (this.rooms.has(code))
        c.room = {
          game: new Match(code, m.title, m),
          hidden: m.private,
          secret: m.password ? hash(m.password) : '',
          teamChat: [[], []],
        }
        this.rooms.set(code, c.room)
      } else if (m.type === 'join') {
        const room = this.rooms.get(m.code)
        if (!room || (room.secret && hash(m.password) !== room.secret))
          return error(c, 'Sai mã phòng hoặc mật khẩu')
        const s = room.game.s
        if (s.players.length >= (s.mode === 4 ? 2 : 16)) return error(c, 'Phòng đã đầy')
        c.room = room
      } else return
      c.p = c.room.game.add(c.id, c.name)
      return
    }
    const { game, teamChat } = c.room,
      s = game.s,
      p = c.p
    if (!p) return
    const host = c.id === s.host
    if (m.type === 'input') {
      if (s.phase !== 'play' || m.seq <= c.seq) return
      c.seq = m.seq
      const was = game.inputs.get(p.id)
      if (was && was.seq > p.ack) {
        m.shoot ||= was.shoot
        m.jump ||= was.jump
        m.reload ||= was.reload
        if (m.slot < 0) m.slot = was.slot
      }
      game.inputs.set(p.id, m)
      game.lag.set(p.id, Math.round(c.rtt / 50))
    } else if (m.type === 'chat') {
      const log = m.team ? teamChat[p.team] : s.chat
      log.push((m.team ? '[Đội] ' : '') + p.name + ' • ' + m.text)
      if (log.length > 8) log.shift()
    } else if (m.type === 'buy') trade(s, p, m.gun)
    else if (m.type === 'kick' && host) {
      const t = this.sessions.get(m.id)
      if (t && t !== c && t.room === c.room) {
        this.leave(t)
        error(t, 'Bạn đã bị mời ra khỏi phòng')
      }
    } else if (m.type === 'action') {
      if (m.value === 'leave') return this.leave(c)
      if (m.value === 'ready' && s.phase === 'lobby') p.ready = !p.ready
      if (m.value === 'swap' && s.phase === 'lobby' && s.players.filter((t) => t.team !== p.team).length < 8)
        p.team = 1 - p.team
      if (m.value === 'drop' || m.value === 'pickup') trade(s, p, m.value)
      if (!host) return
      if (game.finished) return error(c, 'Đang lưu kết quả, vui lòng thử lại')
      if (m.value === 'lobby' && s.phase === 'end') game.lobby()
      if ((m.value === 'start' && s.phase === 'lobby') || (m.value === 'restart' && s.phase === 'end')) {
        if (s.players.some((t) => !t.bot && t !== p && (!t.online || (s.phase === 'lobby' && !t.ready))))
          return error(c, 'Đợi đồng đội sẵn sàng')
        if ([2, 3, 4].includes(s.mode) && s.players.length + s.bots < 2)
          return error(c, 'Cần đối thủ hoặc bot')
        if ([2, 3].includes(s.mode) && !s.bots && !s.players.some((t) => t.team !== p.team))
          return error(c, 'Cần đủ hai đội')
        game.start()
      }
    }
  }
  step() {
    this.frame++
    for (const [id, c] of this.sessions)
      if (c.expires && Date.now() >= c.expires) {
        this.leave(c)
        this.sessions.delete(id)
      }
    for (const { game } of this.rooms.values()) {
      if (game.s.players.some((p) => p.online && !p.bot)) game.step()
      if (game.finished) {
        try {
          this.repo.save(game.finished)
          game.finished = undefined
        } catch {
          if (this.frame % 40 === 0) console.error('Cannot persist match', game.finished?.id)
        }
      }
    }
    for (const c of this.peers) {
      if (!c.id) {
        if (Date.now() - c.last > 10000) c.ws.terminate()
        continue
      }
      if (this.frame % 80 === 0) {
        if (c.ping) {
          c.ws.terminate()
          continue
        }
        c.ping = Date.now()
        c.ws.ping()
      }
      if (c.room && c.p) {
        const { game, teamChat } = c.room
        if (Date.now() - c.last > 500) game.inputs.delete(c.id)
        if (this.frame % 2 === 0)
          send(c, { type: 'state', state: { ...game.s, chat: [...game.s.chat, ...teamChat[c.p.team]] } })
      } else if (this.frame % 20 === 0) this.list(c)
    }
  }
  dispose() {
    for (const c of this.peers) c.ws.terminate()
    for (const { game } of this.rooms.values()) game.dispose()
    this.rooms.clear()
  }
}
export const interval = 1000 * DT
