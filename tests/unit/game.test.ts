import { it, expect, beforeAll, afterEach } from 'vitest'
import { Match } from '../../packages/simulation/match.ts'
import { initialized } from '../../packages/simulation/physics.ts'
import { neutral } from '../../packages/shared/types.ts'
import { trade } from '../../packages/simulation/combat.ts'
import { sites, level } from '../../packages/game-config/maps.ts'
import { Navigation } from '../../packages/simulation/navigation.ts'
import { guns } from '../../packages/game-config/index.ts'
beforeAll(async () => {
  await initialized
})
let game: Match | undefined
function setup(mode = 1) {
  game = new Match('ABCDEF', 'Test', {
    mode,
    map: 0,
    bots: 0,
    minutes: 1,
    friendly: false,
    difficulty: 1,
    limit: 2,
  })
  game.add('p', 'A')
  game.add('q', 'B')
  game.start()
  return game
}
afterEach(() => {
  game?.dispose()
  game = undefined
})
it('caps diagonal speed, lands and stays inside world', () => {
  const m = setup(),
    p = m.s.players[0]
  m.inputs.set('p', { ...neutral(), x: 1, z: 1 })
  for (let i = 0; i < 50; i++) m.step()
  expect(Math.hypot(p.vx, p.vz)).toBeLessThanOrEqual(5.6)
  m.inputs.set('p', { ...neutral(), x: 1, jump: true })
  m.step()
  expect(p.vy).toBeGreaterThan(0)
  m.inputs.set('p', { ...neutral(), x: 1 })
  for (let i = 0; i < 300; i++) m.step()
  expect(p.ground).toBe(true)
  expect(p.y).toBeGreaterThan(0)
  expect(p.x).toBeLessThan(20)
})
it('connects both sites from both spawns on every map', () => {
  for (let i = 0; i < 3; i++)
    for (const site of sites)
      for (const z of [17, -17])
        expect(new Navigation(level(i)).route({ x: 0, z }, site).length).toBeGreaterThan(1)
})
it('fires, rejects repeat before cooldown, reloads and drops weapon', () => {
  const m = setup(),
    [p, t] = m.s.players
  p.z = 2
  t.z = -2
  const trigger = { ...neutral(), shoot: true }
  m.inputs.set('p', trigger)
  m.step()
  m.step()
  expect(p.bag[2]?.ammo).toBe(29)
  expect(t.hp).toBeLessThan(100)
  m.inputs.set('p', { ...neutral(), reload: true })
  for (let k = 0; k < 90; k++) m.step()
  expect(p.bag[2]?.ammo).toBe(30)
  expect(p.bag[2]?.reserve).toBe(89)
  trade(m.s, p, 'drop')
  expect(p.hand).toBe(0)
  trade(m.s, p, 'pickup')
  expect(p.hand).toBe(2)
})
it('has usable distinct equipment and timed smoke', () => {
  const m = setup(),
    p = m.s.players[0]
  expect(guns).toHaveLength(18)
  for (const g of guns.keys()) {
    trade(m.s, p, g)
    expect(p.bag[p.hand]?.gun).toBe(g)
  }
  trade(m.s, p, 16)
  m.inputs.set('p', { ...neutral(), shoot: true })
  for (let k = 0; k < 70; k++) m.step()
  expect(m.s.objects.some((o) => o.kind === 16)).toBe(true)
})
it('freezes, plants and defuses, then switches side', () => {
  const m = setup(3),
    [p, t] = m.s.players
  m.inputs.set('p', { ...neutral(), z: 1 })
  m.step()
  expect(p.z).toBe(17)
  m.s.time = 80
  Object.assign(p, sites[0])
  m.inputs.set('p', { ...neutral(), use: true })
  for (let k = 0; k < 125; k++) m.step()
  expect(m.s.planted).toBeTruthy()
  Object.assign(t, sites[0])
  m.inputs.set('q', { ...neutral(), use: true })
  for (let k = 0; k < 210; k++) m.step()
  expect(m.s.blue).toBe(1)
  t.hp = 0
  m.step()
  expect(m.s.attack).toBe(1)
})
it.each([0, 1, 2, 3, 4])('finishes mode %s exactly once', (mode) => {
  const m = setup(mode)
  m.s.time = 0.01
  m.step()
  if (mode === 3) {
    m.s.time = 0.01
    m.step()
  }
  const result = m.finished
  expect(result?.players).toHaveLength(2)
  m.step()
  expect(m.finished).toBe(result)
})
