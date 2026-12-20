import { PROTOCOL } from '../../packages/game-config/index.ts'
import type { Message, RoomInfo, State, Summary } from '../../packages/shared/types.ts'
import type { Packet } from '../../packages/protocol/index.ts'
export const profiles = {
  Low: { detail: 0, shadows: 0, quality: false, ao: false, particles: 0, aniso: 2, range: 65, scale: 85 },
  Medium: { detail: 1, shadows: 1, quality: false, ao: true, particles: 1, aniso: 4, range: 78, scale: 100 },
  High: { detail: 2, shadows: 2, quality: true, ao: true, particles: 2, aniso: 8, range: 95, scale: 100 },
  Ultra: { detail: 2, shadows: 3, quality: true, ao: true, particles: 2, aniso: 16, range: 125, scale: 100 },
}
export const defaults = {
  name: 'Đặc nhiệm ' + Math.floor(100 + Math.random() * 899),
  volume: 55,
  effects: 70,
  music: 15,

  sensitivity: 1,
  fov: 76,
  cross: '#b5ff52',
  fps: 120,

  showFPS: false,
  showPing: false,
  preset: 'High',
  ...profiles.High,
  rotate: true,
  zoom: 100,
  opacity: 90,
  reload: 'KeyR',
  jump: 'Space',
  shop: 'KeyB',
  use: 'KeyE',
}
export type Settings = typeof defaults
const saved = JSON.parse(localStorage.getItem('settings') || '{}')
export const prefs: Settings = { ...defaults, ...profiles[saved.preset as keyof typeof profiles], ...saved }
export function save() {
  localStorage.setItem('settings', JSON.stringify(prefs))
}
export class Session extends EventTarget {
  ws?: WebSocket
  rooms: RoomInfo[] = []
  id = ''
  history: Summary[] = []
  state?: State
  status = 'Đang kết nối'
  error = ''
  ping = 0
  seq = 0
  stopped = false
  timer = 0
  notice = 0
  reconnect = 0
  connect() {
    this.stopped = false
    const ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/game')
    this.ws = ws
    ws.onopen = () =>
      this.send({ type: 'hello', v: PROTOCOL, name: prefs.name, token: localStorage.getItem('guest') ?? '' })
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data) as Message
      if (ws !== this.ws) return
      if (m.type === 'hello') {
        this.id = m.id
        this.history = m.history
        localStorage.setItem('guest', m.token)
        this.status = 'Đã kết nối'
        clearInterval(this.timer)
        this.timer = window.setInterval(() => this.send({ type: 'ping', sent: Date.now() }), 1500)
      } else if (m.type === 'state') this.state = m.state
      else if (m.type === 'rooms') this.rooms = m.rooms
      else if (m.type === 'leave') {
        this.history = m.history
        this.state = undefined
        this.dispatchEvent(new Event('leave'))
      } else if (m.type === 'error') this.warn(m.text)
      else if (m.type === 'pong') this.ping = Date.now() - m.sent
      this.update()
    }
    ws.onclose = (e) => {
      if (ws !== this.ws || this.stopped) return
      clearInterval(this.timer)
      this.id = ''
      this.state = undefined
      if (e.code === 4001) this.status = 'Đang chơi ở cửa sổ khác'
      else {
        this.status = 'Đang kết nối lại'
        this.reconnect = window.setTimeout(() => this.connect(), 1500)
      }
      this.update()
    }
  }
  update() {
    this.dispatchEvent(new Event('update'))
  }
  warn(text: string) {
    this.error = text
    this.update()
    clearTimeout(this.notice)
    this.notice = window.setTimeout(() => {
      this.error = ''
      this.update()
    }, 3800)
  }
  send(m: Packet) {
    if (m.type === 'create' || m.type === 'join') this.error = ''
    if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m))
  }
  disconnect() {
    this.stopped = true
    clearTimeout(this.reconnect)
    clearInterval(this.timer)
    this.ws?.close()
  }
}
export const session = new Session()
export function action(value: Extract<Packet, { type: 'action' }>['value']) {
  session.send({ type: 'action', value })
}
