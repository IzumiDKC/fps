import { afterEach, beforeAll, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { Match } from '../../packages/simulation/match.ts'
import { initialized } from '../../packages/simulation/physics.ts'
import { equip, trade } from '../../packages/simulation/combat.ts'
import { neutral } from '../../packages/shared/types.ts'
import { guns } from '../../packages/game-config/index.ts'
let game: Match | undefined
beforeAll(async () => {
  await initialized
})
afterEach(() => {
  game?.dispose()
  game = undefined
})
function setup() {
  game = new Match('AA0AA0', 'Rig', {
    mode: 2,
    map: 0,
    bots: 0,
    minutes: 1,
    friendly: false,
    difficulty: 0,
    limit: 5,
  })
  game.add('a', 'Alpha')
  game.add('b', 'Bravo')
  game.start()
  const [p, t] = game.s.players
  Object.assign(p, { x: 0, y: 0, z: 3, yaw: 0 })
  Object.assign(t, { x: 0, y: 0, z: 0, team: 1 - p.team })
  return game
}
it.each([false, true])(
  'uses server eyes and head zone regardless of visual stance, crouched %s',
  (crouch) => {
    const m = setup(),
      [p, t] = m.s.players
    p.crouch = t.crouch = crouch
    trade(m.s, p, 11)
    m.combat.fire(p, { ...neutral(), shoot: true, aim: true, crouch }, 0)
    expect(p.headshots).toBe(1)
    expect(t.hp).toBe(0)
    expect(m.s.feed[0]).toContain(guns[11].name + ' ✦')
    for (let i = 0; i < 105; i++) m.step()
    expect(t.hp).toBe(100)
    expect(t.load).toBe(0)
  },
)
it('resets animated reload on swap and on the next life', () => {
  const m = setup(),
    [p, t] = m.s.players
  const weapon = p.bag[2]
  if (!weapon) throw Error('Rifle missing')
  weapon.ammo = 0
  m.step()
  expect(p.load).toBe(guns[weapon.gun].reload)
  equip(p, 1)
  expect(p.load).toBe(0)
  equip(p, 2)
  m.step()
  expect(p.load).toBeGreaterThan(0)
  m.combat.damage(t, p, 500, 7)
  for (let i = 0; i < 106; i++) m.step()
  expect(p.hp).toBe(100)
  expect(p.load).toBe(0)
})
it('ships the reviewed offline texture, environment and model files', () => {
  const assets = JSON.parse(readFileSync('assets/visual-sources.json', 'utf8')) as Record<
    string,
    { path: string; bytes: number; license: string; sha256: string }
  >
  expect(Object.keys(assets)).toHaveLength(30)
  for (const [key, asset] of Object.entries(assets)) {
    expect(key).toMatch(/^[a-z0-9-]+\.(jpg|glb|hdr)$/)
    expect(asset.path).toBe('apps/client/public/assets/' + key)
    const b = readFileSync(asset.path)
    expect(b.length).toBe(asset.bytes)
    expect(createHash('sha256').update(b).digest('hex')).toBe(asset.sha256)
    expect(asset.license).toBe('CC0-1.0')
  }
})
