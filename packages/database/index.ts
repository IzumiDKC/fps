import { spawn } from 'node:child_process'
import { mkdirSync, readFileSync, existsSync, readdirSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Result, Summary } from '../shared/types.ts'
export class Repository {
  dir: string
  busy?: Promise<void>
  enabled: boolean
  constructor(dir: string, enabled: boolean) {
    this.dir = dir
    this.enabled = enabled
    mkdirSync(dir, { recursive: true })
  }
  read<T>(name: string, fallback: T): T {
    const path = join(this.dir, name + '.json')
    return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : fallback
  }
  write(name: string, data: unknown) {
    const path = join(this.dir, name + '.json')
    writeFileSync(path + '.part', JSON.stringify(data), { flush: true })
    renameSync(path + '.part', path)
  }
  save(result: Result) {
    if (!existsSync(join(this.dir, result.id + '.json'))) this.write(result.id, result)
  }
  history(id: string) {
    const list: Summary[] = []
    for (const f of readdirSync(this.dir).filter((f) => /^[a-f0-9-]{36}\.json$/.test(f))) {
      const { players, ...result } = this.read<Result>(f.slice(0, -5), {} as Result)
      const me = players?.find((p) => p.id === id)
      if (me) list.push({ ...me, ...result })
    }
    return list.sort((a, b) => b.endedAt.localeCompare(a.endedAt)).slice(0, 20)
  }
  async flush() {
    if (!this.enabled || this.busy) return this.busy
    this.busy = this.drain()
    try {
      await this.busy
    } finally {
      this.busy = undefined
    }
  }
  async drain() {
    for (const name of readdirSync(this.dir)) {
      if (!/^[a-f0-9-]{36}\.json$/.test(name) || existsSync(join(this.dir, name + '.sent'))) continue
      const data = readFileSync(join(this.dir, name))
      const sent = await new Promise<boolean>((resolve) => {
        const child = spawn(
          'powershell.exe',
          ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', 'database/scripts/db.ps1', 'record'],
          { windowsHide: true, stdio: ['pipe', 'ignore', 'ignore'], timeout: 145000 },
        )
        child.on('error', () => resolve(false))
        child.on('close', (code) => resolve(code === 0))
        child.stdin.on('error', () => {})
        child.stdin.end(data)
      })
      if (!sent) {
        console.error('SQL unavailable. Match queued for retry', name)
        break
      }
      writeFileSync(join(this.dir, name + '.sent'), '1')
    }
  }
}
