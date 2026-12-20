import { fixture } from './resources.ts'
import { mkdirSync, writeFileSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'
import { PROTOCOL } from '../packages/game-config/index.ts'
import type { Message } from '../packages/shared/types.ts'
import assert from 'node:assert/strict'
const seconds = Number(process.argv[2] ?? 7200)
if (!(seconds >= 10 && seconds <= 86400)) throw Error('duration outside 10..86400 seconds')
let stop = false
process.once('SIGINT', () => {
  stop = true
})
process.once('SIGTERM', () => {
  stop = true
})
const f = await fixture()
const samples = []
let count = 0,
  startRequested = false
try {
  const c = new WebSocket(f.url.replace('http', 'ws') + '/game')
  f.clients.push(c)
  c.onopen = () => c.send(JSON.stringify({ type: 'hello', name: 'Soak', v: PROTOCOL, token: '' }))
  c.onmessage = (e) => {
    const m = JSON.parse(e.data) as Message
    if (m.type === 'hello')
      c.send(
        JSON.stringify({
          type: 'create',
          private: true,
          map: 0,
          mode: 2,
          bots: 9,
          limit: 20,
          minutes: 1,
          difficulty: 1,
          friendly: false,
          title: 'Soak',
          password: '',
        }),
      )
    if (m.type === 'state') {
      count++
      if (m.state.phase === 'play') startRequested = false
      else if (!startRequested) {
        startRequested = true
        c.send(JSON.stringify({ type: 'action', value: m.state.phase === 'end' ? 'restart' : 'start' }))
      }
    }
  }
  const start = Date.now()
  let prev = 0
  while (!stop && Date.now() - start < seconds * 1000) {
    await delay(5000)
    assert(c.readyState === 1 && count - prev > 60, 'lost updates')
    samples.push({
      elapsed: Date.now() - start,
      count,
      heap: process.memoryUsage().heapUsed,
      rss: process.memoryUsage().rss,
      rooms: f.server.lobby.rooms.size,
    })
    prev = count
  }
  assert(!stop, 'interrupted')
  mkdirSync('docs/testing/evidence', { recursive: true })
  writeFileSync(
    'docs/testing/evidence/soak-' + seconds + '.json',
    JSON.stringify({ session: f.dir, seconds, samples }, null, 2),
  )
  console.log(samples.at(-1))
} finally {
  await f.close()
}
