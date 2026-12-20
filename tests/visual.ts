import { chromium, firefox, type Page, type BrowserContext } from 'playwright'
import { mkdirSync, writeFileSync, existsSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { cpus, totalmem } from 'node:os'
import { fixture } from './resources.ts'
import { neutral } from '../packages/shared/types.ts'
import { trade } from '../packages/simulation/combat.ts'
import { PROTOCOL, guns } from '../packages/game-config/index.ts'
import { setTimeout as delay } from 'node:timers/promises'
import assert from 'node:assert/strict'
const phase = process.argv[2]
if (!['before', 'after', 'review', 'reference', 'states', 'bench'].includes(phase))
  throw Error('Invalid visual run')
const preset = process.argv[3] ?? 'High'
if (!['Low', 'Medium', 'High', 'Ultra'].includes(preset)) throw Error('Unknown preset')
const scenarios = phase === 'states'
if (scenarios && preset !== 'Medium') throw Error('Use node tests/visual.ts states Medium')
const quick = phase === 'reference' || scenarios,
  bench = phase === 'bench'
const root = resolve('docs/visual-overhaul', phase)
const gecko = bench && process.argv[4] === 'firefox'
const output = join(root, (gecko ? 'firefox-' : '') + preset + '.json')
if (phase === 'before' && existsSync(join(root, 'map2.jpg'))) throw Error('Protected baseline')
mkdirSync(root, { recursive: true })
const f = await fixture()
let context: BrowserContext | undefined
const errors: string[] = []
const metrics: unknown[] = []
const cancel = () => void context?.close()
process.once('SIGINT', cancel)
process.once('SIGTERM', cancel)
async function measure(p: Page, map: number, width: number, height: number) {
  await p.setViewportSize({ width, height })
  await delay(700)
  const data = await p.evaluate(async () => {
    const canvas = document.querySelector('canvas') as HTMLCanvasElement
    const gl = canvas.getContext('webgl2')
    const ext = gl?.getExtension('WEBGL_debug_renderer_info')
    const gpu = ext ? gl?.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown'
    const samples: number[] = []
    canvas.dataset.measure = '1'
    const onFrame = (e: Event) => samples.push((e as CustomEvent).detail)
    canvas.addEventListener('render-time', onFrame)
    await new Promise((r) => setTimeout(r, 2500))
    canvas.removeEventListener('render-time', onFrame)
    delete canvas.dataset.measure
    samples.sort((a, b) => a - b)
    const rate = (a: number[]) => (1000 * a.length) / a.reduce((s, t) => s + t, 0)
    return {
      gpu,
      avg: rate(samples),
      low: rate(samples.slice(-Math.ceil(samples.length * 0.01))),
      p95: samples[Math.floor(samples.length * 0.95)],
      p99: samples[Math.floor(samples.length * 0.99)],
      frames: samples.length,
      glError: gl?.getError(),
      bufferBytes: canvas.dataset.bufferBytes,
      heap: (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize,
      draw: canvas.dataset.draw,
      triangles: canvas.dataset.triangles,
      textures: canvas.dataset.textures,
      geometries: canvas.dataset.geometries,
      bytes: performance
        .getEntriesByType('resource')
        .reduce((s, v) => s + (v as PerformanceResourceTiming).encodedBodySize, 0),
      load: performance.getEntriesByType('navigation')[0].duration,
    }
  })
  metrics.push({ map, width, height, ...data })
  assert(data.frames > 12 && data.glError === 0)
}
try {
  context = await (gecko ? firefox : chromium).launchPersistentContext(
    join(f.dir, gecko ? 'firefox' : 'chrome'),
    {
      channel: gecko ? undefined : 'chrome',
      firefoxUserPrefs: { 'webgl.force-enabled': true },
      headless: true,
      viewport: { width: 1366, height: 768 },
      locale: 'vi-VN',
    },
  )
  const page = context.pages()[0] ?? (await context.newPage())
  page.setDefaultTimeout(15000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
  })
  await page.addInitScript(
    (preset) => localStorage.setItem('settings', JSON.stringify({ name: 'Atlas', preset })),
    preset,
  )
  await page.goto(f.url)
  const btn = (name: string) => page.getByRole('button', { name, exact: true }).click()
  const snap = async (name: string, ms = 250) => {
    await delay(ms)
    await page.screenshot({ path: join(root, name + '.jpg'), type: 'jpeg', quality: 89 })
  }
  const lock = async () => {
    await page.bringToFront()
    await delay(500)
    await page.locator('canvas').click()
    await delay(250)
    if (!(await page.evaluate(() => !!document.pointerLockElement)))
      console.log(await page.evaluate(() => [document.hasFocus(), document.body.textContent?.slice(0, 256)]))
    await page.waitForFunction(() => !!document.pointerLockElement)
  }
  const look = async (x: number, y: number) =>
    page.evaluate(
      ([movementX, movementY]) =>
        document.dispatchEvent(new MouseEvent('mousemove', { movementX, movementY })),
      [x, y],
    )
  await page
    .getByText(/Đã kết nối/)
    .first()
    .waitFor()
  await page.evaluate(() => document.fonts.ready)
  if (scenarios) {
    await btn('Cài đặt')
    await btn('Medium')
    const fov = page.getByLabel(/Góc nhìn/)
    await fov.focus()
    await fov.press('End')
    await btn('Lưu cài đặt')
    await btn('Quay lại')
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('settings') ?? '{}').fov), 100)
  }
  if (!bench && !scenarios) {
    await snap('menu')
    await btn('Cài đặt')
    await snap('settings')
    await btn('Quay lại')
    await btn('Tìm phòng')
    await snap('browser')
    await btn('Quay lại')
  }
  for (let map = 0; map < (quick ? 1 : 3); map++) {
    await btn('Tạo phòng')
    if (scenarios) await page.locator('form select').first().selectOption('3')
    await page.locator('[name=map]').selectOption(String(map))
    await page.locator('[name=bots]').fill('0')
    if (!bench && !map) await snap('create')
    await btn('Tạo phòng')
    await page.locator('.roster').first().waitFor()
    const code = await page.locator('strong').innerText()
    const room = f.server.lobby.rooms.get(code)
    assert(room)
    const game = room.game
    for (const name of ['Kilo', 'Rio']) {
      const ws = new WebSocket(f.url.replace('http', 'ws') + '/game')
      f.clients.push(ws)
      const send = (m: unknown) => ws.send(JSON.stringify(m))
      ws.onopen = () => send({ type: 'hello', v: PROTOCOL, name, token: '' })
      let ready = false
      ws.onmessage = (e) => {
        const msg = JSON.parse(e.data)
        if (msg.type === 'hello') send({ type: 'join', code, password: '' })
        if (msg.type === 'state' && !ready) {
          ready = true
          send({ type: 'action', value: 'ready' })
        }
      }
      for (let i = 0; i < 150 && !(ready && game.s.players.find((p) => p.name === name)?.ready); i++)
        await delay(20)
      assert(ready)
    }
    if (!bench && !map) await snap('lobby')
    if (scenarios) {
      const team = game.s.players[0].team
      for (let j = 0; j < 2; j++) {
        await btn('Đổi đội')
        await delay(180)
        assert.equal(game.s.players[0].team, j ? team : 1 - team)
      }
    }
    const begin = Date.now()
    await btn('Bắt đầu')
    await page.locator('.hint').waitFor()
    await lock()
    await page.waitForFunction(() => !!document.querySelector('canvas')?.dataset.tick)
    metrics.push({ map, playableMs: Date.now() - begin })
    const [p, enemy, ally] = game.s.players
    if (scenarios) {
      assert.equal(game.s.mode, 3)
      assert.equal(ally.team, p.team)
      await page.locator('canvas').evaluate((el) =>
        el.addEventListener('webglcontextlost', () => {
          document.body.dataset.lost = '1'
        }),
      )
      await snap('objective')
      game.s.time = 80
      p.money = 5000
      trade(game.s, p, 7)
      const weapon = p.bag[2]
      assert(weapon)
      weapon.ammo = 0
      await page.keyboard.down('d')
      await snap('empty-moving', 715)
      assert(p.load > 0)
      await page.keyboard.up('d')
      await page.keyboard.down('2')
      await delay(140)
      await page.keyboard.up('2')
      assert.equal(p.load, 0)
      assert.equal(p.hand, 1)
      Object.assign(p, { x: 5, z: 13.36, vx: 0, vz: 0 })
      await page.mouse.down({ button: 'right' })
      await snap('wall', 510)
      await page.mouse.up({ button: 'right' })
      assert(p.z >= 13.29)
      p.flash = 1
      await snap('flash', 120)
      p.flash = 0
      game.combat.damage(enemy, p, 500, 7)
      await page.locator('.dead').waitFor()
      assert((await page.locator('.dead').innerText()).includes(ally.name))
      await snap('team-spectator', 550)
      await page.evaluate(() => document.exitPointerLock())
      await btn('Rời phòng')
      await page.waitForFunction(() => document.body.dataset.lost === '1')
      await page.locator('button.quick').waitFor()
      metrics.push({
        swap: true,
        emptyReloadCancelled: true,
        spectator: ally.name,
        fov: 100,
        contextLost: true,
      })
      break
    }
    Object.assign(enemy, { x: -1.5, z: 11, yaw: Math.PI - 0.25 })
    Object.assign(ally, { x: -3.8, z: 12, yaw: 0.4 })
    await delay(950)
    if (!bench) await snap('map' + map)
    if (!quick) {
      await measure(page, map, 1920, 1080)
      await measure(page, map, 2560, 1440)
      await page.setViewportSize({ width: 1366, height: 768 })
      await delay(300)
    }
    if (!bench) {
      Object.assign(enemy, { x: -0.63, z: 14.6 })
      if (!map) {
        await snap('character')
        if (!quick) {
          const ws = f.clients[0]
          const crouch = (on: boolean) =>
            ws.send(
              JSON.stringify({ type: 'input', ...neutral(), seq: on ? 1 : 2, crouch: on, yaw: enemy.yaw }),
            )
          crouch(true)
          await snap('crouched-target', 335)
          crouch(false)
        }
        await page.keyboard.down('Tab')
        await snap('score')
        await page.keyboard.up('Tab')
        await page.keyboard.press('b')
        await snap('shop')
        await btn('Quay lại')
        await page.waitForFunction(() => !!document.pointerLockElement)
        for (const id of quick ? [7, 1, 11, 0, 15] : guns.keys()) {
          trade(game.s, p, id)
          await snap('gun' + id, 530)
          if (id === 7) {
            await page.mouse.down({ button: 'right' })
            await snap('ads', 450)
            await page.mouse.up({ button: 'right' })
          }
          if (id === 11) {
            await page.mouse.down({ button: 'right' })
            await snap('scope')
            await page.mouse.up({ button: 'right' })
          }
        }
        trade(game.s, p, 7)
        await delay(550)
        await look(550, 80)
        await snap('container')
        await look(-550, -80)
        await look(0, 490)
        await snap('ground')
        await look(0, -490)
        await page.mouse.down()
        await snap('fire', 140)
        await page.mouse.up()
        await page.keyboard.down('r')
        await delay(90)
        await page.keyboard.up('r')
        await snap('reload', 650)
        await page.keyboard.down('c')
        await snap('crouch')
        await page.keyboard.up('c')
        await page.keyboard.down('w')
        await snap('move', 475)
        await page.keyboard.up('w')
        await page.keyboard.down('Space')
        await snap('jump', 260)
        await page.keyboard.up('Space')
        if (!quick) {
          await delay(620)
          await page.keyboard.down('Shift')
          await page.keyboard.down('a')
          await snap('walk', 390)
          await page.keyboard.up('a')
          await page.keyboard.up('Shift')
          trade(game.s, p, 'drop')
          await look(0, 540)
          await snap('drop')
          trade(game.s, p, 'pickup')
          await look(0, -540)
          assert.equal(p.bag[p.hand]?.gun, 7)
          Object.assign(enemy, { x: p.x - 0.66, z: p.z - 3.4, yaw: Math.PI - 0.25 })
          await delay(420)
          game.combat.damage(p, enemy, 400, 7, true)
          await snap('death', 285)
          game.combat.damage(enemy, p, 400, 7)
          await page.locator('.dead').waitFor()
          await snap('spectator')
          await page.locator('.dead').waitFor({ state: 'hidden' })
          await snap('respawn', 600)
          assert(p.hp > 0)
          for (const [kind, name] of [
            [15, 'explosion'],
            [16, 'smoke'],
          ] as const) {
            if (kind === 16) await delay(810)
            game.s.objects.push({ kind, life: kind === 16 ? 9 : 0.4, x: p.x + 1.5, y: 1.3, z: p.z - 8 })
            await snap(name, kind === 15 ? 130 : 300)
          }
        }
        await page.evaluate(() => document.exitPointerLock())
        await snap('pause')
      } else {
        await look(600, 0)
        await snap('side' + map)
        await look(-600, -230)
        await snap('sky' + map)
        await look(0, 230)
        await page.evaluate(() => document.exitPointerLock())
      }
    } else await page.evaluate(() => document.exitPointerLock())
    await btn('Rời phòng')
    await page.locator('button.quick').waitFor()
    for (const ws of f.clients) ws.close()
    console.log('Captured map', map, errors.slice(0, 1))
  }
  assert.equal(errors.length, 0, errors.join(', '))
} finally {
  try {
    writeFileSync(
      output,
      JSON.stringify(
        {
          session: f.dir,
          time: new Date(),
          preset,
          cpu: cpus()[0].model,
          ram: totalmem(),
          browser: context?.browser()?.version(),
          metrics,
          errors,
        },
        null,
        2,
      ),
    )
  } finally {
    try {
      await context?.close()
    } finally {
      await f.close()
    }
  }
}
