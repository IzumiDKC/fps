import {
  mkdirSync,
  mkdtempSync,
  realpathSync,
  writeFileSync,
  readFileSync,
  existsSync,
  rmSync,
  lstatSync,
} from 'node:fs'
import { resolve, dirname, join } from 'node:path'
import { serve } from '../apps/server/server.ts'
export const base = resolve('.test-runs')
export function cleanup(dir: string) {
  if (dirname(dir) !== base || realpathSync(dir) !== dir || lstatSync(dir).isSymbolicLink())
    throw Error('unsafe directory')
  const marker = JSON.parse(readFileSync(join(dir, 'owner.json'), 'utf8'))
  if (marker.pid !== process.pid || marker.dir !== dir || marker.status !== 'closed')
    throw Error('unverified session')
  rmSync(dir, { recursive: true, maxRetries: 5, retryDelay: 150 })
  if (existsSync(dir)) throw Error('cleanup failed')
  console.log('Removed', dir)
}
export async function fixture(dev = false) {
  mkdirSync(base, { recursive: true })
  if (realpathSync(base) !== base) throw Error('unsafe base')
  const dir = mkdtempSync(join(base, 'fps-'))
  const mark = (status: string) =>
    writeFileSync(join(dir, 'owner.json'), JSON.stringify({ pid: process.pid, status, dir }))
  try {
    mark('active')
  } catch (e) {
    rmSync(dir, { recursive: true })
    throw e
  }
  let server: Awaited<ReturnType<typeof serve>> | undefined
  const clients: WebSocket[] = []
  const close = async () => {
    for (const c of clients) c.close()
    await server?.close()
    mark('closed')
    cleanup(dir)
  }
  try {
    server = await serve({ host: '127.0.0.1', port: 0, data: dir, sql: false, dev, grace: 350 })
    const url = 'http://127.0.0.1:' + server.port
    console.log('Test session', dir, 'pid', process.pid, url)
    return { server, url, dir, close, clients }
  } catch (e) {
    await close()
    throw e
  }
}
