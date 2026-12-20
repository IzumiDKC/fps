import { mkdirSync, writeFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import { Match } from '../packages/simulation/match.ts'
import { initialized } from '../packages/simulation/physics.ts'
import { DT, guns, maps, modes } from '../packages/game-config/index.ts'
import { sites, spawn, segment, level } from '../packages/game-config/maps.ts'
import { Navigation } from '../packages/simulation/navigation.ts'
await initialized
const data = []
for (const [map, arena] of maps.entries()) {
  const blocks = level(map),
    nav = new Navigation(blocks)
  const routes = [0, 1].map((team) =>
    sites.map((site) => {
      const origin = spawn(team, 0)
      const path = nav.route(origin, site)
      assert(path.length > 0)
      return { team, x: site.x, gridLength: path.length, minimumSeconds: path.length / (5.6 * guns[7].speed) }
    }),
  )
  let spawnSightlines = 0
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 8; j++)
      if (!blocks.some((b) => segment({ ...spawn(0, i), y: 1.62 }, { ...spawn(1, j), y: 1.62 }, b) < 1))
        spawnSightlines++
  const matches = []
  for (const [mode, name] of modes.entries()) {
    const match = new Match('TRIAL1', 'Match', {
      mode,
      map,
      difficulty: 1,
      bots: mode === 4 ? 1 : 5,
      limit: 3,
      friendly: false,
      minutes: 1,
    })
    try {
      match.add(randomUUID(), 'Observer')
      match.start()
      let peak = 0
      for (let k = 0; k < 26000 && !match.finished; k++) {
        match.step()
        if (k % 20 === 0)
          for (const p of match.s.players) {
            assert(Math.abs(p.x) < 20 && Math.abs(p.z) < 20 && p.y > -0.05 && Number.isFinite(p.hp))
            peak = Math.max(peak, p.y)
          }
      }
      assert(match.finished, 'Match failed to terminate')
      matches.push({
        name,
        ticks: match.s.tick,
        timeSeconds: match.s.tick * DT,
        rounds: match.s.round,
        winner: match.s.winner,
        kills: match.s.players.reduce((acc, p) => acc + p.kills, 0),
        peak,
      })
    } finally {
      match.dispose()
    }
  }
  data.push({ arena, spawnSightlines, routes, matches })
  console.log(
    arena,
    spawnSightlines,
    matches.map((m) => m.kills),
  )
}
mkdirSync('docs/testing/evidence', { recursive: true })
writeFileSync(
  'docs/testing/evidence/balance.json',
  JSON.stringify({ session: randomUUID(), date: new Date(), data }, null, 2),
)
