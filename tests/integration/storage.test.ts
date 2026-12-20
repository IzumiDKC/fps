import { it, expect } from 'vitest'
import { fixture } from '../resources.ts'
import { Repository } from '../../packages/database/index.ts'
it('isolates secrets, health and durable replay after restart', async () => {
  const f = await fixture()
  try {
    expect((await fetch(f.url + '/health')).ok).toBe(true)
    expect((await fetch(f.url + '/apps/server/.env.local')).status).toBe(404)
    const repo = f.server.lobby.repo
    const result = {
      id: crypto.randomUUID(),
      mode: 'FFA',
      arena: 'Dock',
      endedAt: new Date().toISOString(),
      winner: 'An',
      red: 0,
      blue: 0,
      players: [
        {
          id: 'A',
          nickname: 'An',
          team: 0,
          kills: 3,
          deaths: 2,
          assists: 1,
          headshots: 1,
          weapons: { 7: 3 },
        },
      ],
    }
    repo.save(result)
    repo.save(result)
    expect(new Repository(f.dir, false).history('A')).toHaveLength(1)
  } finally {
    await f.close()
  }
})
