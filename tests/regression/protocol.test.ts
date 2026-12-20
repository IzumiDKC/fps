import { it, expect } from 'vitest'
import { packet } from '../../packages/protocol/index.ts'
import { neutral } from '../../packages/shared/types.ts'
it('rejects client hits, invalid axes, old clients and privileged arguments', () => {
  for (const m of [
    { type: 'input', ...neutral(), seq: 1, damage: 99 },
    { type: 'input', ...neutral(), seq: 1, x: 2 },
    { type: 'hello', v: 0, name: 'A', token: '' },
    { type: 'action', value: 'start', host: true },
  ])
    expect(packet.safeParse(m).success).toBe(false)
})
