import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, extname } from 'node:path'
import { WebSocketServer } from 'ws'
import { Repository } from '../../packages/database/index.ts'
import { Lobby, interval } from './lobby.ts'
import { initialized } from '../../packages/simulation/physics.ts'
import { VERSION } from '../../packages/game-config/index.ts'
const types: Record<string, string> = {
  '.txt': 'text/plain;charset=utf-8',
  '.html': 'text/html;charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.jpg': 'image/jpeg',
  '.hdr': 'application/octet-stream',
  '.glb': 'model/gltf-binary',
  '.png': 'image/png',
  '.wasm': 'application/wasm',
}
export async function serve(opts: {
  port: number
  host: string
  data: string
  sql: boolean
  dev?: boolean
  grace?: number
}) {
  await initialized
  const repo = new Repository(opts.data, opts.sql),
    lobby = new Lobby(repo, opts.grace)
  const root = resolve('apps/client')
  const vite = opts.dev
    ? await (await import('vite')).createServer({
        root,
        configFile: false,
        server: {
          middlewareMode: true,
          hmr: false,
          fs: {
            allow: [root, resolve('packages'), resolve('node_modules')],
            deny: ['**/.env*', '**/.runtime/**', '**/apps/server/**', '**/database/**'],
          },
        },
      })
    : undefined
  const http = createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    const path = req.url?.split('?')[0] ?? ''
    if (path === '/health') {
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ version: VERSION, rooms: lobby.rooms.size }))
      return
    }
    if (vite) {
      vite.middlewares(req, res)
      return
    }
    const file = path === '/' ? '/index.html' : path
    const mime = types[extname(file)]
    if (mime && /^\/(index\.html|notices\.txt|assets\/[a-zA-Z0-9_.-]+)$/.test(file)) {
      try {
        const content = await readFile(root + '/dist' + file)
        res.setHeader('Content-Type', mime)
        res.end(content)
        return
      } catch {}
    }
    res.writeHead(404).end()
  })
  const ws = new WebSocketServer({ noServer: true, maxPayload: 2048, clientTracking: true })
  http.on('upgrade', (req, socket, head) => {
    const origin = req.headers.origin
    if (
      req.url !== '/game' ||
      (origin &&
        origin !== 'http://' + req.headers.host &&
        origin !== 'https://' + req.headers.host &&
        !(opts.dev && origin === 'http://127.0.0.1:5173'))
    )
      return socket.destroy()
    ws.handleUpgrade(req, socket, head, (c) => lobby.open(c))
  })
  try {
    await new Promise<void>((ok, fail) => {
      http.once('error', fail)
      http.listen(opts.port, opts.host, ok)
    })
  } catch (e) {
    await vite?.close()
    ws.close()
    throw e
  }
  let next = performance.now() + interval
  const timer = setInterval(() => {
    const now = performance.now()
    for (let n = 0; next <= now && n < 5; n++) {
      lobby.step()
      next += interval
    }
    if (now - next > 200) next = now + interval
  }, 5)
  const retry = setInterval(() => {
    repo.flush().catch(() => console.error('Retry pending'))
  }, 5000)
  const address = http.address()
  return {
    lobby,
    port: typeof address === 'object' ? address?.port : 0,
    async close() {
      clearInterval(timer)
      clearInterval(retry)
      lobby.dispose()
      ws.close()
      http.closeAllConnections()
      await Promise.all([new Promise<void>((ok) => http.close(() => ok())), vite?.close(), repo.busy])
    },
  }
}
