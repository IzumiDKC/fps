import { DT, guns, slots, isTeams, isShop } from '../game-config/index.ts'
import { segment, type Block } from '../game-config/maps.ts'
import {
  eye,
  look,
  distance,
  type Input,
  type Item,
  type Player,
  type Vec,
  type State,
} from '../shared/types.ts'
export const item = (gun: number): Item => ({
  gun,
  ammo: guns[gun].mag,
  reserve: guns[gun].kind === 6 ? 0 : guns[gun].mag * 3,
})
export function equip(p: Player, k: number) {
  if (k >= 0 && p.bag[k] && p.hand !== k) {
    p.hand = k
    p.load = 0
    p.kick = 0
  }
}
export function trade(s: State, p: Player, gun: number | 'drop' | 'pickup') {
  if (!p.hp || s.phase !== 'play') return
  if (gun === 'drop') {
    const held = p.bag[p.hand]
    if (held && p.hand && s.drops.length < 32) {
      s.drops.push({ x: p.x, y: p.y + 0.2, z: p.z, ...held })
      p.bag[p.hand] = null
      equip(p, 0)
    }
  } else if (gun === 'pickup') {
    const j = s.drops.findIndex((d) => distance(p, d) < 2)
    if (j < 0) return
    const { gun: g, ammo, reserve } = s.drops.splice(j, 1)[0]
    p.bag[slots[g]] = { gun: g, ammo, reserve }
    equip(p, slots[g])
    p.load = 0
  } else if (isShop(s.mode, s.time, p.x, p.z)) {
    const cost = s.mode === 3 ? guns[gun].price : 0
    if (cost > p.money) return
    p.money -= cost
    p.bag[slots[gun]] = item(gun)
    equip(p, slots[gun])
    p.load = 0
  }
}
export class Combat {
  state: State
  blocks: Block[]
  cooldown = new Map<string, number>()
  held = new Set<string>()
  attackers = new Map<string, Set<string>>()
  stats = new Map<string, Record<number, number>>()
  grenades: { v: Vec; pos: Vec; owner: Player; gun: number; life: number }[] = []
  history = new Map<string, Vec[]>()
  constructor(s: State, b: Block[]) {
    this.state = s
    this.blocks = b
  }
  damage(p: Player, t: Player, value: number, gun: number, head = false) {
    const s = this.state
    if (!t.hp || (p !== t && isTeams(s.mode) && p.team === t.team && !s.friendly)) return
    const saved = Math.min(t.armor, Math.floor(value * 0.24))
    t.armor -= saved
    t.hp = Math.max(0, t.hp - Math.max(1, Math.round(value) - saved))
    t.hurt = s.tick
    t.from = Math.atan2(t.x - p.x, t.z - p.z)
    if (t.hp && p !== t) {
      if (!this.attackers.has(t.id)) this.attackers.set(t.id, new Set())
      this.attackers.get(t.id)?.add(p.id)
    }
    if (t !== p) p.hit = s.tick
    if (t.hp) return
    t.deaths++
    t.dead = 2.5
    if (t !== p) {
      p.kills++
      p.money += 300
      if (head) p.headshots++
      const stats = this.stats.get(p.id) ?? {}
      stats[gun] = (stats[gun] ?? 0) + 1
      this.stats.set(p.id, stats)
      if (s.mode === 2) {
        if (p.team) s.blue += t.team === p.team ? -1 : 1
        else s.red += t.team === p.team ? -1 : 1
      }
      for (const a of s.players) if (a !== p && this.attackers.get(t.id)?.has(a.id)) a.assists++
    }
    this.attackers.delete(t.id)
    s.feed.unshift(`${p.name}   ${guns[gun]?.name ?? 'Rơi'}${head ? ' ✦' : ''}   ${t.name}`)
    s.feed.length = Math.min(s.feed.length, 4)
  }
  fire(p: Player, i: Input, rewind: number) {
    const s = this.state
    p.kick = Math.max(0, p.kick - DT * 1.8)
    const held = p.bag[p.hand]
    if (!held) return
    const { gun } = held,
      g = guns[gun]
    if (p.load) {
      p.load = Math.max(0, p.load - DT)
      if (!p.load) {
        const give = Math.min(g.mag - held.ammo, held.reserve)
        held.ammo += give
        held.reserve -= give
      }
      return
    }
    if (gun && !held.ammo && !held.reserve) return
    if ((i.reload || !held.ammo) && held.reserve && held.ammo < g.mag && gun) {
      p.load = g.reload
      return
    }
    if (!i.shoot) {
      this.held.delete(p.id)
      return
    }
    if ((this.held.has(p.id) && !g.auto) || s.tick < (this.cooldown.get(p.id) ?? 0)) return
    this.held.add(p.id)
    p.shot = s.tick
    this.cooldown.set(p.id, s.tick + Math.ceil(g.delay / DT))
    const start = { x: p.x, y: eye(p), z: p.z },
      dir = look(p)
    if (gun) held.ammo--
    if (g.kind === 6) {
      this.grenades.push({
        owner: p,
        gun,
        life: 1.55,
        pos: start,
        v: { x: dir.x * 15, y: dir.y * 15 + 4, z: dir.z * 15 },
      })
      p.bag[p.hand] = null
      equip(p, p.bag[2] ? 2 : 1)
      return
    }
    const range = gun ? 65 : 2.1
    const spread =
      g.spread * (i.aim ? 0.48 : 1) * (p.crouch ? 0.7 : 1) * (Math.hypot(p.vx, p.vz) > 2 ? 1.9 : 1)
    for (let j = 0; j < g.pellets; j++) {
      const jitter = () => spread * (Math.random() * 2 - 1)
      const end = {
        x: p.x + (dir.x + jitter()) * range,
        z: p.z + (dir.z + jitter()) * range,
        y: start.y + (dir.y + jitter() + p.kick * 0.035) * range,
      }
      let wall = 1,
        wood = 1
      for (const b of this.blocks) {
        const t = segment(start, end, b)
        if (b.mat === 'crate' && [3, 4].includes(g.kind)) wood = Math.min(wood, t)
        else wall = Math.min(wall, t)
      }
      let best = wall,
        victim: Player | undefined,
        zone = 1
      for (const t of s.players) {
        if (!t.hp || t === p) continue
        const pos = this.history.get(t.id)?.at(-1 - rewind) ?? t
        const height = t.crouch ? 1.18 : 1.78
        const f = segment(start, end, {
          x: pos.x,
          y: pos.y + height / 2,
          z: pos.z,
          w: 0.63,
          h: height,
          d: 0.63,
          mat: 'wall',
        })
        if (f >= best) continue
        const h = start.y + (end.y - start.y) * f - pos.y
        best = f
        victim = t
        zone = h > height - 0.32 ? 3.6 : h < height * 0.4 ? 0.72 : 1
      }
      if (victim)
        this.damage(
          p,
          victim,
          g.power * zone * (best > wood ? 0.46 : 1) * (1 - best * (g.kind === 4 ? 0.06 : 0.4)),
          gun,
          zone > 1,
        )
      else if (best < 1)
        s.objects.push({
          kind: -1,
          life: 0.6,
          x: start.x + (end.x - start.x) * best,
          y: start.y + (end.y - start.y) * best,
          z: start.z + (end.z - start.z) * best,
        })
    }
    p.kick = Math.min(1, p.kick + 0.22)
  }
  update() {
    const s = this.state
    s.objects = s.objects.filter((o) => {
      o.life -= DT
      return o.life > 0 && o.kind !== -2
    })
    for (const p of s.players) {
      const h = this.history.get(p.id) ?? []
      h.push({ x: p.x, y: p.y, z: p.z })
      if (h.length > 7) h.shift()
      this.history.set(p.id, h)
      p.flash = Math.max(0, p.flash - DT)
    }
    this.grenades = this.grenades.filter((g) => {
      const { pos, v, gun, owner } = g
      v.y -= 15 * DT
      for (const k of ['x', 'y', 'z'] as const) {
        const next = { ...pos, [k]: pos[k] + v[k] * DT }
        if (next.y < 0.1 || this.blocks.some((b) => segment(pos, next, b) <= 1)) v[k] *= -0.48
        else pos[k] = next[k]
      }
      g.life -= DT
      if (g.life > 0) {
        s.objects.push({ ...pos, kind: -2, life: 1 })
        return true
      }
      s.objects.push({ ...pos, kind: gun, life: gun === 16 ? 9 : 0.4 })
      for (const p of s.players) {
        const from = { ...p, y: eye(p) },
          d = Math.hypot(distance(p, pos), pos.y - from.y)
        if (!p.hp || d > 14 || this.blocks.some((b) => segment(from, pos, b) <= 1)) continue
        if (gun === 15 && d < 9) this.damage(owner, p, 150 * (1 - d / 9), gun)
        if (gun === 17) {
          const l = look(p)
          const dot = (l.x * (pos.x - p.x) + l.y * (pos.y - from.y) + l.z * (pos.z - p.z)) / Math.max(0.01, d)
          p.flash = Math.max(p.flash, 3 * (1 - d / 14) * Math.max(0.08, dot))
        }
      }
      return false
    })
  }
}
