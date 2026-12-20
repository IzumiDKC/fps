import { it, expect, beforeAll, afterEach } from 'vitest'
import { initialized } from '../../packages/simulation/physics.ts'
import { Match } from '../../packages/simulation/match.ts'
import { neutral } from '../../packages/shared/types.ts'
import { trade } from '../../packages/simulation/combat.ts'
import { VERSION, maps } from '../../packages/game-config/index.ts'
import { readFileSync } from 'node:fs'
let m: Match
beforeAll(async () => {
  await initialized
})
afterEach(() => m?.dispose())
function create(mode = 2, map = 0, bots = 0) {
  m = new Match('ABCDEF', 'Trial', { mode, map, bots, minutes: 1, limit: 3, difficulty: 1, friendly: false })
  m.add('a', 'An')
  if (!bots) m.add('b', 'Bình')
  m.start()
  return m.s.players
}
it('keeps assets and application releases in sync', () => {
  const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'))
  expect(readFileSync('VERSION', 'utf8').trim()).toBe(VERSION)
  for (const path of [
    'package.json',
    'apps/client/package.json',
    'apps/server/package.json',
    'assets/manifest.json',
  ])
    expect(read(path).version).toBe(VERSION)
  expect(read('assets/manifest.json').arenas).toEqual(maps)
})
it('does not fire a dry weapon or deduct twice from the first-round bot', () => {
  const [p, bot] = create(3, 0, 1)
  expect(bot.money).toBe(1100)
  const held = p.bag[p.hand]
  if (!held) throw Error()
  held.ammo = 0
  held.reserve = 0
  m.s.time = 80
  m.inputs.set(p.id, { ...neutral(), shoot: true })
  m.step()
  expect(held.ammo).toBe(0)
  expect(p.shot).toBeLessThan(0)
})
it('blocks standing under an overhang', () => {
  const [p] = create(2, 1)
  Object.assign(p, { x: 10, z: -4, crouch: true })
  m.step()
  expect(p.crouch).toBe(true)
  p.z = 0
  m.step()
  expect(p.crouch).toBe(false)
})
it('allows exactly one death per life, no team damage when disabled', () => {
  const [p, t] = create()
  t.team = p.team
  m.combat.damage(p, t, 500, 7)
  expect(t.hp).toBe(100)
  t.team = 1 - p.team
  m.combat.damage(p, t, 500, 7)
  m.combat.damage(p, t, 500, 7)
  expect(t.deaths).toBe(1)
  expect(p.kills).toBe(1)
})
it('prevents flash through steel and reduces impact facing away', () => {
  const [p, t] = create()
  const flash = (z: number) => {
    m.combat.grenades.push({ v: { x: 0, y: 0, z: 0 }, pos: { x: 5, y: 1.5, z }, gun: 17, life: 0, owner: t })
    m.combat.update()
  }
  p.x = 5
  p.z = 15
  p.yaw = 0
  flash(9)
  expect(p.flash).toBe(0)
  flash(14)
  expect(p.flash).toBeGreaterThan(2)
  p.yaw = Math.PI
  p.flash = 0
  flash(14)
  expect(p.flash).toBeLessThan(0.5)
})
it('does not let a tactical player buy outside the spawn or after buy time', () => {
  const [p] = create(3)
  p.z = 4
  trade(m.s, p, 7)
  expect(p.bag[2]).toBeNull()
  m.s.time = 68
  p.z = 17
  trade(m.s, p, 7)
  expect(p.money).toBe(3200)
})
it('terminates on planted device timer even after attacker dies', () => {
  const [a] = create(3)
  m.s.planted = { x: 0, z: -4 }
  m.s.time = 0.001
  a.hp = 0
  m.step()
  expect(m.s.red).toBe(1)
  expect(m.s.round).toBe(2)
})
it('keeps one participant after leave and rejoin', () => {
  const [p] = create()
  p.hp = 40
  m.remove(p)
  const again = m.add(p.id, p.name)
  expect(again.hp).toBe(40)
  m.finish()
  expect(m.finished?.players).toHaveLength(2)
})

it('swaps spawn locations with roles at half time', () => {
  const [red, blue] = create(3)
  expect(red.z).toBe(17)
  expect(blue.z).toBe(-17)
  m.s.round = m.s.limit
  m.round()
  expect(m.s.attack).toBe(1)
  expect(red.z).toBe(-17)
  expect(blue.z).toBe(17)
  expect(blue.yaw).toBe(0)
})

it('applies fall damage on landing without going through the ground', () => {
  const [p] = create()
  p.ground = false
  p.y = 7
  for (let i = 0; i < 60; i++) m.step()
  expect(p.hp).toBeLessThan(100)
  expect(p.ground).toBe(true)
  expect(p.y).toBeGreaterThanOrEqual(0)
})
it('climbs a flight of 21 cm steps', () => {
  const [p] = create()
  p.x = 18.5
  p.z = 17
  m.inputs.set(p.id, { ...neutral(), z: 1 })
  let max = 0
  for (let i = 0; i < 45; i++) {
    m.step()
    max = Math.max(max, p.y)
  }
  expect(max).toBeGreaterThan(1)
})
