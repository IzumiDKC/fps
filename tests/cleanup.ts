import { existsSync, readdirSync, realpathSync, rmdirSync, lstatSync } from 'node:fs'
import { base } from './resources.ts'
const pending = existsSync(base) ? readdirSync(base) : []
if (pending.length) {
  console.error('Retained runs require ownership and inactivity review', pending)
  process.exitCode = 1
} else {
  if (existsSync(base)) {
    if (realpathSync(base) !== base || lstatSync(base).isSymbolicLink()) throw Error('Unexpected test root')
    rmdirSync(base)
    if (existsSync(base)) throw Error('Test root remains')
  }
  console.log('Verified no pending resource directories in', base)
}
