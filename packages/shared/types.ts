export type Point = { x: number; z: number }
export type Vec = Point & { y: number }
export type Body = Vec & {
  vx: number
  vy: number
  vz: number
  ground: boolean
  crouch: boolean
  yaw: number
  pitch: number
}
export type Input = {
  seq: number
  x: number
  z: number
  yaw: number
  pitch: number
  walk: boolean
  crouch: boolean
  jump: boolean
  shoot: boolean
  aim: boolean
  use: boolean
  reload: boolean
  slot: number
}
export const neutral = (): Input => ({
  seq: 0,
  x: 0,
  z: 0,
  yaw: 0,
  pitch: 0,
  walk: false,
  crouch: false,
  jump: false,
  shoot: false,
  aim: false,
  use: false,
  reload: false,
  slot: -1,
})
export type Item = { gun: number; ammo: number; reserve: number }
export type Player = Body & {
  id: string
  name: string
  bot: boolean
  online: boolean
  ready: boolean
  team: number
  hp: number
  armor: number
  money: number
  kills: number
  deaths: number
  assists: number
  headshots: number
  dead: number
  ack: number
  hand: number
  bag: (Item | null)[]
  load: number
  flash: number
  kick: number
  shot: number
  hit: number
  hurt: number
  from: number
  aim: boolean
}
export type Rules = {
  mode: number
  map: number
  bots: number
  difficulty: number
  limit: number
  minutes: number
  friendly: boolean
}
export type RoomInfo = Rules & { code: string; title: string; count: number; locked: boolean; phase: string }
export type Puff = Vec & { life: number; kind: number }
export type Drop = Vec & Item
export type State = Rules & {
  code: string
  title: string
  phase: 'lobby' | 'play' | 'end'
  host: string
  tick: number
  players: Player[]
  time: number
  winner: string
  red: number
  blue: number
  round: number
  attack: number
  planted: Point | null
  progress: number
  user: string
  feed: string[]
  chat: string[]
  objects: Puff[]
  drops: Drop[]
}
export type Result = {
  id: string
  mode: string
  arena: string
  winner: string
  endedAt: string
  blue: number
  red: number
  players: {
    id: string
    nickname: string
    kills: number
    deaths: number
    headshots: number
    assists: number
    weapons: Record<number, number>
    team: number
  }[]
}
export type Summary = Omit<Result, 'players'> & Omit<Result['players'][number], 'id'>
export type Message =
  | { type: 'rooms'; rooms: RoomInfo[] }
  | { type: 'state'; state: State }
  | { type: 'hello'; id: string; token: string; history: Summary[] }
  | { type: 'error'; text: string }
  | { type: 'leave'; history: Summary[] }
  | { type: 'pong'; sent: number }
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export const eye = (p: Body) => p.y + (p.crouch ? 1 : 1.62)
export const look = (p: Body) => ({
  x: -Math.sin(p.yaw) * Math.cos(p.pitch),
  z: -Math.cos(p.yaw) * Math.cos(p.pitch),
  y: Math.sin(p.pitch),
})
