import { expect, it } from 'vitest'
import { fixture } from '../resources.ts'
import { PROTOCOL } from '../../packages/game-config/index.ts'
import { neutral, type Message, type State } from '../../packages/shared/types.ts'
import { setTimeout as delay } from 'node:timers/promises'
async function until(test: () => boolean) {
  for (let n = 0; n < 150; n++) {
    if (test()) return
    await delay(20)
  }
  throw Error('timeout')
}
it.each([2, 4, 10, 16])(
  'handles %i sockets, private join, host loss, isolation and teardown',
  async (count) => {
    const f = await fixture()
    try {
      async function connect(token = '') {
        const ws = new WebSocket(f.url.replace('http', 'ws') + '/game')
        f.clients.push(ws)
        const c = {
          ws,
          send: (m: unknown) => ws.send(JSON.stringify(m)),
          id: '',
          state: undefined as State | undefined,
          token: '',
          error: '',
        }
        ws.onmessage = (e) => {
          const m = JSON.parse(e.data) as Message
          if (m.type === 'hello') {
            c.id = m.id
            c.token = m.token
          }
          if (m.type === 'state') c.state = m.state
          if (m.type === 'error') c.error = m.text
        }
        ws.onopen = () => c.send({ type: 'hello', name: 'Test', v: PROTOCOL, token })
        await until(() => !!c.id)
        return c
      }
      const a = await Promise.all(Array.from({ length: count }, () => connect()))
      const create = {
        type: 'create',
        private: true,
        password: 'abc',
        title: 'Alpha',
        bots: 0,
        map: 0,
        mode: 1,
        difficulty: 1,
        minutes: 1,
        limit: 5,
        friendly: false,
      }
      const host = a[0],
        second = a[1]
      host.send(create)
      await until(() => !!host.state)
      const join = { type: 'join', code: host.state?.code, password: 'abc' }
      second.send({ ...join, password: 'bad' })
      await until(() => !!second.error)
      for (const c of a.slice(1)) c.send(join)
      await until(() => a.every((c) => c.state?.players.length === count))
      second.send({ type: 'action', value: 'start' })
      const other = await connect()
      other.send(create)
      await until(() => !!other.state)
      expect(other.state?.players.length).toBe(1)
      expect(host.state?.phase).toBe('lobby')
      for (const c of a.slice(1)) c.send({ type: 'action', value: 'ready' })
      await until(() => !!host.state?.players.slice(1).every((p) => p.ready))
      host.send({ type: 'action', value: 'start' })
      await until(() => a.every((c) => c.state?.phase === 'play'))
      for (const c of a) c.send({ ...neutral(), type: 'input', seq: 1, shoot: true })
      await until(() => !!host.state?.players.every((p) => p.ack === 1))
      // A late join must respect the same capacity as a lobby join.
      const late = await connect()
      late.send(join)
      if (count === 16) await until(() => !!late.error)
      else {
        await until(() => late.state?.phase === 'play')
        expect(late.state?.players).toHaveLength(count + 1)
        late.send({ type: 'action', value: 'leave' })
        await until(() => host.state?.players.length === count)
      }
      host.ws.close()
      await until(() => second.state?.host !== host.id)
      const reconnect = await connect(host.token)
      await until(() => !!reconnect.state)
      expect(reconnect.state?.players.length).toBe(count)
      expect(reconnect.id).toBe(host.id)
      expect(other.state?.phase).toBe('lobby')
      for (const c of f.clients) c.close()
      await until(() => !f.server.lobby.rooms.size)
    } finally {
      await f.close()
    }
  },
  10000,
)
