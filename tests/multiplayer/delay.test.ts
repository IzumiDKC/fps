import { it, expect } from 'vitest'
import { fixture } from '../resources.ts'
import { neutral, type Message, type State } from '../../packages/shared/types.ts'
import { PROTOCOL } from '../../packages/game-config/index.ts'
import { setTimeout as delay } from 'node:timers/promises'
async function until(test: () => boolean) {
  for (let n = 0; n < 160; n++) {
    if (test()) return
    await delay(15)
  }
  throw Error('No acknowledgement')
}
it.each([50, 100, 150])(
  'applies input once at %i ms simulated round trip with jitter and skipped inputs',
  async (rtt) => {
    const f = await fixture()
    try {
      const ws = new WebSocket(f.url.replace('http', 'ws') + '/game')
      f.clients.push(ws)
      const inbox: { state?: State; id?: string } = {}
      ws.onmessage = (e) => {
        const m = JSON.parse(e.data) as Message
        if (m.type === 'hello') inbox.id = m.id
        if (m.type === 'state') inbox.state = m.state
      }
      const send = (data: unknown) => ws.send(JSON.stringify(data))
      ws.onopen = () => send({ type: 'hello', v: PROTOCOL, name: 'Delay', token: '' })
      await until(() => !!inbox.id)
      send({
        type: 'create',
        private: true,
        title: 'Delay',
        mode: 1,
        map: 0,
        bots: 0,
        limit: 5,
        difficulty: 1,
        password: '',
        minutes: 1,
        friendly: false,
      })
      await until(() => !!inbox.state)
      send({ type: 'action', value: 'start' })
      await until(() => inbox.state?.phase === 'play')
      const p = () => inbox.state?.players[0]
      const start = Date.now()
      for (const seq of [1, 2, 4, 7, 8]) {
        const jitter = seq % 2 === 1 ? 5 : -5
        await delay(rtt / 2 + jitter)
        send({ type: 'input', ...neutral(), seq, z: 1 })
        send({ type: 'input', ...neutral(), seq, z: -1 })
        await until(() => p()?.ack === seq)
        await delay(rtt / 2 - jitter)
      }
      expect(Date.now() - start).toBeGreaterThanOrEqual(5 * rtt - 10)
      expect(p()?.z).toBeLessThan(17)
      const tick = inbox.state?.tick ?? 0
      await delay(1000)
      expect(inbox.state?.tick).toBeGreaterThan(tick + 25)
      expect(Math.abs(p()?.vz ?? 99)).toBeLessThan(0.05)
      expect(p()?.ack).toBe(8)
    } finally {
      await f.close()
    }
  },
  10000,
)
