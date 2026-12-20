import { monitorEventLoopDelay } from 'node:perf_hooks'
import { setTimeout as wait } from 'node:timers/promises'
import { mkdirSync, writeFileSync } from 'node:fs'
import { cpus, totalmem } from 'node:os'
import assert from 'node:assert/strict'
import { Match } from '../packages/simulation/match.ts'
import { initialized } from '../packages/simulation/physics.ts'
import { fixture } from './resources.ts'
import { neutral, type Message } from '../packages/shared/types.ts'
import { PROTOCOL } from '../packages/game-config/index.ts'
await initialized
const out = 'docs/testing/evidence'
mkdirSync(out, { recursive: true })
const reports = []
for (const size of [10, 16]) {
  const game = new Match('SAMPLE', 'Benchmark', {
    mode: 2,
    bots: size - 1,
    map: 0,
    minutes: 5,
    limit: 50,
    difficulty: 1,
    friendly: false,
  })
  const times: number[] = []
  let bytes = 0
  const cpu = process.cpuUsage()
  const start = performance.now()
  try {
    game.add('local', 'Test')
    game.start()
    for (let k = 0; k < 2400; k++) {
      const tick = performance.now()
      game.step()
      times.push(performance.now() - tick)
      if (k % 2 === 0) bytes += Buffer.byteLength(JSON.stringify(game.s))
      if (game.finished) game.start()
    }
  } finally {
    game.dispose()
  }
  const elapsed = performance.now() - start
  times.sort((a, b) => a - b)
  const report = {
    size,
    elapsed,
    cpuUs: process.cpuUsage(cpu),
    simulationTicks: times.length,
    meanMs: times.reduce((a, b) => a + b, 0) / times.length,
    p95: times[2280],
    p99: times[2376],
    peak: times.at(-1),
    heap: process.memoryUsage().heapUsed,
    rawStateBytes: bytes / 1200,
  }
  console.log(report)
  assert(report.p99 < 25)
  reports.push(report)
}
const f = await fixture()
const delay = monitorEventLoopDelay({ resolution: 5 })
try {
  const c = new WebSocket(f.url.replace('http', 'ws') + '/game')
  f.clients.push(c)
  let bytes = 0,
    snapshots = 0,
    started = false
  const rtts: number[] = []
  c.onopen = () => c.send(JSON.stringify({ type: 'hello', name: 'Bench', token: '', v: PROTOCOL }))
  c.onmessage = (e) => {
    const m = JSON.parse(e.data) as Message
    if (m.type === 'hello')
      c.send(
        JSON.stringify({
          type: 'create',
          title: 'Load',
          private: true,
          password: '',
          mode: 2,
          map: 1,
          bots: 9,
          difficulty: 1,
          minutes: 5,
          limit: 50,
          friendly: false,
        }),
      )
    if (m.type === 'state') {
      if (!started) {
        started = true
        c.send(JSON.stringify({ type: 'action', value: 'start' }))
      }
      if (m.state.phase === 'play') {
        bytes += Buffer.byteLength(e.data)
        snapshots++
      }
    }
    if (m.type === 'pong') rtts.push(Date.now() - m.sent)
  }
  await wait(300)
  assert(started)
  delay.enable()
  const start = performance.now()
  let seq = 0
  while (performance.now() - start < 5000) {
    c.send(JSON.stringify({ ...neutral(), seq: ++seq, type: 'input', shoot: true }))
    if (seq % 10 === 0) c.send(JSON.stringify({ type: 'ping', sent: Date.now() }))
    await wait(25)
  }
  const seconds = (performance.now() - start) / 1000
  assert(rtts.length && snapshots > 80)
  const network = {
    seconds,
    rtts,
    snapshots,
    meanBytes: bytes / snapshots,
    totalBytes: bytes,
    eventLoopDelayP99ms: delay.percentile(99) / 1e6,
  }
  console.log(network)
  writeFileSync(
    out + '/server.json',
    JSON.stringify(
      {
        id: f.dir,
        cpu: cpus()[0].model,
        ram: totalmem(),
        node: process.version,
        date: new Date(),
        reports,
        network,
      },
      null,
      2,
    ),
  )
} finally {
  delay.disable()
  await f.close()
}
