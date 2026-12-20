import { blocked, segment, sites, type Block } from '../game-config/maps.ts'
import { distance, neutral, eye, type Point, type Player, type State } from '../shared/types.ts'
import { isTeams } from '../game-config/index.ts'
const key = (p: Point) => Math.round(p.x) + Math.round(p.z) * 64
export class Navigation {
  cells = new Map<number, Point>()
  blocks: Block[]
  constructor(blocks: Block[]) {
    this.blocks = blocks
    for (let x = -19; x <= 19; x++)
      for (let z = -19; z <= 19; z++) {
        if (!blocks.some((b) => blocked({ x, z }, b, 0.46))) this.cells.set(key({ x, z }), { x, z })
      }
  }
  nearest(p: Point) {
    const cell = this.cells.get(key(p))
    if (cell) return cell
    let best = { x: 0, z: 0 },
      d = Infinity
    for (const v of this.cells.values())
      if (distance(p, v) < d) {
        d = distance(p, v)
        best = v
      }
    return best
  }
  route(from: Point, to: Point) {
    const start = key(this.nearest(from)),
      goal = key(this.nearest(to)),
      q = [start],
      prev = new Map([[start, start]])
    for (let i = 0; i < q.length; i++) {
      const u = q[i]
      if (u === goal) break
      for (const k of [u - 1, u + 1, u - 64, u + 64])
        if (this.cells.has(k) && !prev.has(k)) {
          q.push(k)
          prev.set(k, u)
        }
    }
    const path: Point[] = []
    for (let k = goal; k !== start && prev.has(k); k = prev.get(k) ?? start) {
      const v = this.cells.get(k)
      if (v) path.push(v)
    }
    return path.reverse()
  }
}
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
export class Brain {
  path: Point[] = []
  seen = ''
  last?: Point
  until = 0
  react = 0
  next = 0
  destination: Point = { x: 0, z: 0 }
  think(p: Player, s: State, nav: Navigation, n: number) {
    if (s.mode === 0 && s.tick < 160) return { ...neutral(), yaw: p.yaw }
    const i = neutral(),
      at = { ...p, y: eye(p) }
    const enemies = s.players.filter((t) => t.hp > 0 && t !== p && (!isTeams(s.mode) || t.team !== p.team))
    const angle = (t: Point) => Math.atan2(p.x - t.x, p.z - t.z)
    const target = enemies
      .filter((t) => {
        const end = { ...t, y: eye(t) }
        return (
          Math.abs(wrap(angle(t) - p.yaw)) < 1.22 &&
          !nav.blocks.some((b) => segment(at, end, b) <= 1) &&
          !s.objects.some(
            (o) => o.kind === 16 && segment(at, end, { ...o, w: 7, d: 7, h: 6, mat: 'wall' }) <= 1,
          )
        )
      })
      .sort((a, b) => distance(p, a) - distance(p, b))[0]
    const item = p.bag[p.hand]
    i.reload = !!item && !item.ammo
    if (!item || (!item.ammo && !item.reserve)) i.slot = p.hand === 2 ? 1 : 0
    const objective = s.mode === 3 ? (s.planted ?? sites[n % 2]) : null
    i.use =
      !!objective && distance(p, objective) < 2.25 && (s.planted ? p.team !== s.attack : p.team === s.attack)
    if (target) {
      if (target.id !== this.seen) this.react = s.tick + [28, 16, 8][s.difficulty]
      this.seen = target.id
      this.last = { x: target.x, z: target.z }
      this.until = s.tick + 120
    } else this.seen = ''
    if (this.next <= s.tick) {
      this.next = s.tick + 24
      const last = this.last
      if ((i.reload || p.load > 0) && last) {
        const cover = [...nav.cells.values()].find(
          (v) =>
            distance(p, v) < 5 &&
            nav.blocks.some((b) => segment({ ...v, y: 1.4 }, { ...last, y: 1.4 }, b) < 1),
        )
        this.destination = cover ?? this.destination
      } else if (objective) this.destination = objective
      else if (last && s.tick < this.until) this.destination = last
      else if (!this.path.length || distance(p, this.destination) < 1.5)
        this.destination = { x: Math.random() * 30 - 15, z: Math.random() * 28 - 14 }
      this.path = nav.route(p, this.destination)
    }
    while (this.path.length && distance(p, this.path[0]) < 0.55) this.path.shift()
    const way = this.path[0] ?? this.destination
    const turn = wrap(angle(target ?? way) - p.yaw)
    i.yaw = wrap(p.yaw + Math.sign(turn) * Math.min(0.14, Math.abs(turn)))
    if (target) {
      i.pitch =
        Math.atan2(eye(target) - 0.24 - eye(p), distance(p, target)) +
        Math.sin(s.tick * 0.19) * [0.048, 0.018, 0.006][s.difficulty]
      i.shoot = s.tick >= this.react && Math.abs(turn) < 0.08 && s.tick % 4 !== 0
    }
    if (!i.use && (!target || objective || p.load || distance(p, target) > 10 || p.hand === 0)) {
      const delta = angle(way) - i.yaw
      i.x = -Math.sin(delta)
      i.z = Math.cos(delta)
    } else if (!i.use) i.x = Math.sin(s.tick * 0.06) * 0.48
    return i
  }
}
