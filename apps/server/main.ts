import { serve } from './server.ts'
import { writeFileSync, unlinkSync, existsSync, readFileSync } from 'node:fs'
const dev = process.argv.includes('--dev')
const host = dev ? '127.0.0.1' : (process.env.WEBFPS_HOST ?? '127.0.0.1')
const server = await serve({
  port: Number(process.env.PORT ?? 3100),
  host,
  data: '.runtime/store',
  sql: true,
  dev,
})
console.log('WebFPS http://' + host + ':' + server.port)
const path = '.runtime/server-' + server.port
writeFileSync(path + '.pid', String(process.pid))
const watch = setInterval(() => {
  if (existsSync(path + '.stop') && readFileSync(path + '.stop', 'utf8') === String(process.pid)) {
    unlinkSync(path + '.stop')
    void stop()
  }
}, 500)
async function stop() {
  clearInterval(watch)
  await server.close()
  if (existsSync(path + '.pid')) unlinkSync(path + '.pid')
}
process.once('SIGINT', stop)
process.once('SIGTERM', stop)
