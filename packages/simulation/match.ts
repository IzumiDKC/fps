import { DT, guns, maps, modes, isTeams } from '../game-config/index.ts'
import { level, spawn, sites } from '../game-config/maps.ts'
import {
  neutral,
  distance,
  type Input,
  type Player,
  type State,
  type Rules,
  type Result,
} from '../shared/types.ts'
import { Combat, item, equip, trade } from './combat.ts'
import { Navigation, Brain } from './navigation.ts'
import { Physics } from './physics.ts'

const scores = () => ({ kills: 0, deaths: 0, assists: 0, headshots: 0, money: 3200 })
export class Match {
  s: State
  nav: Navigation
  physics: Physics
  combat: Combat
  inputs = new Map<string, Input>()
  bots = new Map<string, Brain>()
  lag = new Map<string, number>()
  finished?: Result
  departed: Player[] = []
  constructor(code: string, title: string, r: Rules) {
    const { mode, map, bots, difficulty, limit, minutes, friendly } = r
    this.s = {
      mode,
      map,
      bots,
      difficulty,
      limit,
      minutes,
      friendly,
      code,
      title,
      host: '',
      phase: 'lobby',
      time: 0,
      tick: 0,
      round: 0,
      attack: 0,
      planted: null,
      progress: 0,
      user: '',
      winner: '',
      players: [],
      red: 0,
      blue: 0,
      feed: [],
      chat: [],
      objects: [],
      drops: [],
    }
    this.nav = new Navigation(level(map))
    this.physics = new Physics(this.nav.blocks)
    this.combat = new Combat(this.s, this.nav.blocks)
  }
  add(id: string, name: string, bot = false) {
    const s = this.s
    const team = Number(s.players.filter((p) => !p.team).length > s.players.length / 2)
    const old = this.departed.find((p) => p.id === id)
    this.departed = this.departed.filter((p) => p.id !== id)
    const p: Player = old ?? {
      name,
      id,
      bot,
      online: true,
      ready: bot,
      team,
      ...scores(),
      ...spawn(team, 0),
      ground: true,
      crouch: false,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: 0,
      pitch: 0,
      hp: 100,
      armor: 50,
      dead: 0,
      ack: 0,
      hand: 2,
      bag: [],
      load: 0,
      flash: 0,
      kick: 0,
      shot: -100,
      hit: -100,
      hurt: -100,
      from: 0,
      aim: false,
    }
    p.online = true
    s.players.push(p)
    if (!old) this.respawn(p)
    if (s.phase === 'play' && s.mode === 3 && !bot) p.hp = 0
    if (!s.host && !bot) s.host = id
    return p
  }
  remove(p: Player) {
    const s = this.s
    if (s.phase === 'play' && !p.bot) this.departed.push(p)
    s.players = s.players.filter((t) => t !== p)
    this.inputs.delete(p.id)
    this.lag.delete(p.id)
    if (s.host === p.id) s.host = s.players.find((t) => !t.bot && t.online)?.id ?? ''
  }
  respawn(p: Player) {
    const n = this.s.players.filter((t) => t.team === p.team).indexOf(p)
    const tactical = this.s.mode === 3
    const index = tactical ? n : this.s.mode <= 1 ? n * 3 + p.deaths * 5 : n + p.deaths * 3
    // Keep defenders on the nearer side after the halftime role swap.
    const side = tactical ? Number(p.team !== this.s.attack) : p.team
    Object.assign(p, spawn(side, index % 8), {
      yaw: side ? Math.PI : 0,
      pitch: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      crouch: false,
      ground: true,
      hp: 100,
      armor: 50,
      dead: 0,
      flash: 0,
      kick: 0,
      hand: tactical ? 1 : 2,
      bag: [item(0), item(1), tactical ? null : item(7), tactical ? null : item(15)],
      load: 0,
      aim: false,
    })
    this.combat.history.delete(p.id)
    this.inputs.delete(p.id)
    if (p.bot) {
      this.bots.set(p.id, new Brain())
      if (tactical && this.s.round > 0) trade(this.s, p, 7)
    }
  }
  lobby() {
    this.s.phase = 'lobby'
    this.s.players = this.s.players.filter((p) => !p.bot)
    this.bots.clear()
    this.inputs.clear()
    this.departed = []
    for (const p of this.s.players) p.ready = false
  }
  start() {
    const s = this.s
    this.lobby()
    this.finished = undefined
    this.combat = new Combat(s, this.nav.blocks)
    Object.assign(s, { phase: 'play', red: 0, blue: 0, winner: '', tick: 0, round: 0, feed: [] })
    for (const p of s.players) Object.assign(p, scores(), { shot: -100, hit: -100, hurt: -100 })
    const count = Math.min(s.bots, (s.mode === 4 ? 2 : 16) - s.players.length)
    for (let i = 0; i < count; i++)
      this.add(
        'bot' + i,
        [
          'Vega',
          'Echo',
          'Kilo',
          'Rook',
          'Nova',
          'Drift',
          'Ghost',
          'Ember',
          'Axel',
          'Juno',
          'Link',
          'Sato',
          'Onyx',
          'Mint',
          'Volt',
        ][i],
        true,
      )
    this.round()
  }
  round() {
    const s = this.s
    s.round++
    s.attack = Number(s.round > s.limit)
    s.time = s.mode === 3 ? 95 : s.minutes * 60
    s.planted = null
    s.user = ''
    s.progress = 0
    s.objects = []
    s.drops = []
    this.combat.grenades = []
    this.combat.attackers.clear()
    for (const p of s.players) {
      if (s.round > 1) p.money = Math.min(16000, p.money + 2250)
      this.respawn(p)
    }
  }
  finish() {
    const s = this.s
    if (s.phase !== 'play') return
    const best = [...s.players].sort((a, b) => b.kills - a.kills)
    s.winner = isTeams(s.mode)
      ? s.red === s.blue
        ? 'Hòa'
        : s.red > s.blue
          ? 'Đội Đỏ'
          : 'Đội Xanh'
      : best[0]?.kills === best[1]?.kills
        ? 'Hòa'
        : (best[0]?.name ?? 'Hòa')
    s.phase = 'end'
    this.finished = {
      id: crypto.randomUUID(),
      arena: maps[s.map],
      mode: modes[s.mode],
      endedAt: new Date().toISOString(),
      winner: s.winner,
      red: s.red,
      blue: s.blue,
      players: [...s.players, ...this.departed]
        .filter((p) => !p.bot)
        .map((p) => ({
          id: p.id,
          nickname: p.name,
          kills: p.kills,
          deaths: p.deaths,
          assists: p.assists,
          headshots: p.headshots,
          weapons: this.combat.stats.get(p.id) ?? {},
          team: p.team,
        })),
    }
  }
  objective() {
    const s = this.s
    const user = s.players.find(
      (p) =>
        p.hp &&
        this.inputs.get(p.id)?.use &&
        (s.planted
          ? p.team !== s.attack && distance(p, s.planted) < 2.25
          : p.team === s.attack && sites.some((o) => distance(o, p) < 2.25)),
    )
    if (!user || s.user !== user.id) s.progress = 0
    s.user = user?.id ?? ''
    let winner = -1
    if (user) {
      s.progress += DT / (s.planted ? 5 : 3)
      if (s.progress >= 1) {
        if (s.planted) winner = 1 - s.attack
        else {
          s.planted = { x: user.x, z: user.z }
          s.time = 32
          s.progress = 0
        }
      }
    }
    const alive = (team: number) => s.players.some((p) => p.team === team && p.hp > 0)
    if (!alive(1 - s.attack)) winner = s.attack
    else if (!s.planted && !alive(s.attack)) winner = 1 - s.attack
    else if (winner < 0 && s.time <= 0) winner = s.planted ? s.attack : 1 - s.attack
    if (winner >= 0) {
      if (winner) s.blue++
      else s.red++
      if (Math.max(s.blue, s.red) >= s.limit) this.finish()
      else this.round()
    }
  }
  step() {
    const s = this.s
    if (s.phase !== 'play') return
    s.tick++
    s.time -= DT
    this.combat.update()
    for (const [n, p] of s.players.entries()) {
      if (!p.hp) {
        p.dead = Math.max(0, p.dead - DT)
        if (!p.dead && s.mode !== 3) this.respawn(p)
        continue
      }
      if (!p.online) continue
      const brain = this.bots.get(p.id)
      if (brain) this.inputs.set(p.id, brain.think(p, s, this.nav, n))
      const i = this.inputs.get(p.id) ?? { ...neutral(), yaw: p.yaw, pitch: p.pitch }
      p.ack = i.seq || p.ack
      equip(p, i.slot)
      p.aim = i.aim
      if (s.mode === 3 && s.time > 90) {
        p.yaw = i.yaw
        p.pitch = i.pitch
        continue
      }
      const fall = this.physics.move(p, i, guns[p.bag[p.hand]?.gun ?? 0].speed)
      if (fall) this.combat.damage(p, p, fall, -1)
      if (p.hp && !p.flash) this.combat.fire(p, i, Math.min(6, Math.max(0, this.lag.get(p.id) ?? 0)))
    }
    if (s.mode === 3) this.objective()
    else if (
      s.time <= 0 ||
      (s.mode === 2 ? Math.max(s.red, s.blue) >= s.limit : s.players.some((p) => p.kills >= s.limit))
    )
      this.finish()
  }
  dispose() {
    this.physics.dispose()
  }
}
