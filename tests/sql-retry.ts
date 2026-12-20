import { Repository } from '../packages/database/index.ts'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { fixture } from './resources.ts'
import assert from 'node:assert/strict'
const db = process.env.WEBFPS_SQL_DATABASE
if (!db || !/^WebFPS_Test_[a-f0-9]{32}$/.test(db) || process.env.WEBFPS_SQL_SERVER !== '.\\SQLEXPRESS')
  throw Error('Session database missing')
const f = await fixture()
try {
  const repo = new Repository(f.dir, true)
  const result = {
    id: crypto.randomUUID(),
    arena: 'Bến cảng',
    mode: 'Đấu đội',
    winner: 'Đỏ',
    endedAt: new Date().toISOString(),
    red: 1,
    blue: 0,
    players: [
      {
        id: crypto.randomUUID(),
        nickname: 'Việt',
        team: 0,
        kills: 1,
        deaths: 0,
        assists: 0,
        headshots: 1,
        weapons: { 7: 1 },
      },
    ],
  }
  repo.save(result)
  const sent = join(f.dir, result.id + '.json.sent')
  process.env.WEBFPS_SQL_DATABASE = 'WebFPS_Test_' + crypto.randomUUID().replaceAll('-', '')
  await repo.flush()
  assert(!existsSync(sent))
  process.env.WEBFPS_SQL_DATABASE = db
  const writers = [new Repository(f.dir, true), new Repository(join(f.dir, 'duplicate'), true)]
  writers[1].save(result)
  const attempts = await Promise.allSettled(writers.map((writer) => writer.flush()))
  assert(attempts.every((r) => r.status === 'fulfilled'))
  assert(existsSync(join(f.dir, 'duplicate', result.id + '.json.sent')))
  assert(existsSync(sent))
  console.log('Verified unavailable catalog, restart, concurrent replay and markers')
} finally {
  await f.close()
}
