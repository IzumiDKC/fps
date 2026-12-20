import { chromium, firefox, type BrowserContext, type Page } from 'playwright'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { PNG } from 'pngjs'
import assert from 'node:assert/strict'
import { fixture } from './resources.ts'

const output = 'docs/testing/evidence'
mkdirSync(output, { recursive: true })
const f = await fixture(process.env.WEBFPS_TEST_DEV === '1')
const reports: unknown[] = []
const failures: string[] = []
let interrupted = false
const openContexts = new Set<BrowserContext>()
function cancel() {
  interrupted = true
  for (const ctx of openContexts) void ctx.close().catch(() => failures.push('browser interrupted'))
}
process.once('SIGINT', cancel)
process.once('SIGTERM', cancel)
async function run(name: string) {
  if (!['chrome', 'msedge', 'firefox'].includes(name)) throw Error('Unknown browser')
  const contexts: BrowserContext[] = []
  const errors: string[] = []
  const launch = async (id: number) => {
    const firefoxRun = name === 'firefox'
    const type = firefoxRun ? firefox : chromium
    const ctx = await type.launchPersistentContext(join(f.dir, name + id), {
      headless: true,
      channel: firefoxRun ? undefined : name,
      args: firefoxRun ? [] : ['--enable-unsafe-swiftshader', '--no-first-run'],
      firefoxUserPrefs: { 'webgl.force-enabled': true },
      viewport: { width: 1366, height: 768 },
      locale: 'vi-VN',
    })
    contexts.push(ctx)
    openContexts.add(ctx)
    if (interrupted) throw Error('Interrupted')
    const page = ctx.pages()[0] ?? (await ctx.newPage())
    page.setDefaultTimeout(12000)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push('HTTP ' + r.status())
    })
    await page.goto(f.url)
    await page
      .getByText(/Đã kết nối/)
      .first()
      .waitFor()
    return page
  }
  const click = async (p: Page, t: string) => p.getByRole('button', { name: t, exact: true }).click()
  const capture = async (p: Page, label: string) => {
    const buffer = await p.screenshot({ type: 'png' })
    const img = PNG.sync.read(buffer),
      colors = new Set<number>()
    let lit = 0,
      n = 0
    for (let y = (img.height * 0.24) | 0; y < img.height * 0.75; y += 7)
      for (let x = (img.width * 0.23) | 0; x < img.width * 0.77; x += 7) {
        const offset = 4 * (x + y * img.width)
        colors.add(img.data.readUInt32BE(offset))
        n++
        if (img.data[offset] + img.data[offset + 1] + img.data[offset + 2] > 65) lit++
      }
    assert(colors.size > 36 && lit / n > 0.33, 'Black or uniform frame ' + label)
    if (name === 'chrome' && ['menu', 'game'].includes(label)) {
      const signature: number[] = []
      for (let y = 0; y < 8; y++)
        for (let x = 0; x < 12; x++) {
          const sums = [0, 0, 0]
          let total = 0
          for (let i = Math.floor((y * img.height) / 8); i < ((y + 1) * img.height) / 8; i += 4)
            for (let j = Math.floor((x * img.width) / 12); j < ((x + 1) * img.width) / 12; j += 4) {
              for (let ch = 0; ch < 3; ch++) sums[ch] += img.data[(i * img.width + j) * 4 + ch]
              total++
            }
          signature.push(...sums.map((v) => Math.round(v / total)))
        }
      const path = 'tests/regression/' + label + '.json'
      if (process.env.WEBFPS_UPDATE_VISUAL === '1') writeFileSync(path, JSON.stringify(signature))
      const reference: number[] = JSON.parse(readFileSync(path, 'utf8'))
      const deviation =
        signature.reduce((sum, v, k) => sum + Math.abs(v - reference[k]), 0) / signature.length
      assert(deviation < 6, 'Visual regression ' + label + ' mean error ' + deviation)
    }
    if (
      process.env.WEBFPS_TEST_DEV !== '1' &&
      name === 'chrome' &&
      ['menu', 'game', 'room', 'result'].includes(label)
    )
      await p.screenshot({ path: join(output, label + '.jpg'), type: 'jpeg', quality: 85 })
    return { w: img.width, h: img.height, colors: colors.size }
  }
  try {
    const page = await launch(1)
    await page.evaluate(() => document.fonts.ready)
    const menu = await capture(page, 'menu')
    const version = page.context().browser()?.version()
    const load = await page.evaluate(() => performance.getEntriesByType('navigation')[0].duration)
    await click(page, 'Cài đặt')
    await click(page, 'Lưu cài đặt')
    await click(page, 'Quay lại')
    await click(page, 'Tạo phòng')
    await page.locator('select[name=map]').selectOption('0')
    await page.locator('[name=bots]').fill('0')
    await page.locator('[name=limit]').fill('1')
    await click(page, 'Tạo phòng')
    await page.locator('.roster').first().waitFor()
    const room = await capture(page, 'room')
    const code = await page.locator('strong').innerText()
    const other = await launch(2)
    await click(other, 'Tìm phòng')
    await other.locator('input[placeholder=A1B2C3]').fill(code)
    await click(other, 'Vào bằng mã')
    await click(other, 'Sẵn sàng')
    await page.waitForFunction(
      () =>
        document.querySelectorAll('.roster').length === 2 && !document.body.textContent.includes('Đang chờ'),
    )
    await click(page, 'Bắt đầu')
    const ready = async (p: Page) => p.waitForFunction(() => !!document.querySelector('canvas')?.dataset.tick)
    await Promise.all([ready(page), ready(other)])
    await page.bringToFront()
    await page.locator('.hint').waitFor()
    const game = await capture(page, 'game')
    await page.locator('canvas').click()
    await page.waitForFunction(() => !!document.pointerLockElement)
    await page.keyboard.down('w')
    await page.waitForFunction(() => Number(document.querySelector('canvas')?.dataset.pos) < 16)
    await page.keyboard.up('w')
    await page.keyboard.down('Tab')
    await page.locator('table').waitFor()
    await page.keyboard.up('Tab')
    const sizes = []
    for (const [width, height] of name === 'chrome'
      ? [
          [1920, 1080],
          [2560, 1440],
          [3440, 1440],
        ]
      : [[1920, 1080]]) {
      await page.setViewportSize({ width, height })
      await page.waitForTimeout(450)
      sizes.push(await capture(page, 'size' + width))
    }
    await page.setViewportSize({ width: 1920, height: 1080 })
    const measure = async (width: number, height: number) => {
      await page.setViewportSize({ width, height })
      await page.waitForTimeout(550)
      return page.evaluate(async () => {
        const canvas = document.querySelector('canvas') as HTMLCanvasElement
        const gl = canvas.getContext('webgl2')
        const ext = gl?.getExtension('WEBGL_debug_renderer_info')
        const gpu = ext ? gl?.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown'
        const frames: number[] = []
        const start = performance.now()
        let prev = start
        const rendered: number[] = []
        const sampleFrame = (e: Event) => rendered.push((e as CustomEvent<number>).detail)
        canvas.dataset.measure = '1'
        canvas.addEventListener('render-time', sampleFrame)
        await new Promise<void>((resolve) => {
          function sample(now: number) {
            if (now > prev) frames.push(now - prev)
            prev = now
            if (now - start < 2000) requestAnimationFrame(sample)
            else resolve()
          }
          requestAnimationFrame(sample)
        })
        canvas.removeEventListener('render-time', sampleFrame)
        delete canvas.dataset.measure
        rendered.sort((a, b) => a - b)
        const slowest = rendered.slice(-Math.ceil(rendered.length * 0.01))
        const avg = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length
        const q = (p: number) => rendered[Math.floor(rendered.length * p)]
        return {
          width: innerWidth,
          height: innerHeight,
          gpu,
          glError: gl?.getError(),
          renders: canvas.dataset.fps,
          draw: canvas.dataset.draw,
          triangles: canvas.dataset.triangles,
          raf: (1000 * frames.length) / (prev - start),
          p95: q(0.95),
          p99: q(0.99),
          low: 1000 / avg(slowest),
          average: 1000 / avg(rendered),
          samples: rendered.length,
        }
      })
    }
    const metrics = await measure(1920, 1080)
    const qhd = await measure(2560, 1440)
    assert.equal(qhd.glError, 0)
    assert(qhd.samples > 10 && metrics.samples > 10)
    assert.equal(metrics.glError, 0)
    await page.mouse.down({ button: 'right' })
    const m = f.server.lobby.rooms.get(code)?.game

    await page.mouse.down()
    try {
      await page.getByText(/Kết quả/).waitFor({ timeout: 7000 })
    } finally {
      await page.mouse.up()
    }
    assert(m && m.s.players[0].shot > 0, 'server confirmed fire')
    await page.mouse.up({ button: 'right' })
    await other.getByText(/Kết quả/).waitFor()
    await capture(page, 'result')
    for (const participant of [page, other]) {
      await participant.bringToFront()
      await participant.locator('button.back').focus()
      await participant.keyboard.press('Enter')
      await participant.locator('button.quick').waitFor()
    }
    await page.bringToFront()
    assert(!f.server.lobby.rooms.has(code))
    await click(page, 'Lịch sử đấu')
    await page.locator('.result').first().waitFor()
    await click(page, 'Quay lại')
    await page.setViewportSize({ width: 1366, height: 768 })
    await page.locator('button.quick').click()
    await ready(page)
    await page.locator('.hint').waitFor()
    await page.locator('canvas').click()
    await page.waitForFunction(() => !!document.pointerLockElement)
    await page.keyboard.press('b')
    await page.waitForFunction(() => !document.pointerLockElement)
    await page.getByRole('button', { name: /Orion/ }).click()
    await page.waitForFunction(() => !!document.pointerLockElement)
    await page.waitForFunction(() => document.querySelector('.ammo')?.textContent?.includes('Orion'))
    await page.evaluate(() => document.exitPointerLock())
    await click(page, 'Rời phòng')
    await page.locator('button.quick').waitFor()
    assert.equal(errors.length, 0, errors.join(', '))
    const report = { name, version, menu, load, room, game, sizes, metrics, qhd, errors }
    reports.push(report)
    console.log(JSON.stringify(report))
  } catch (e) {
    console.error(name, (e as Error).stack, errors.slice(0, 5))
    for (const ctx of contexts)
      for (const page of ctx.pages())
        console.log(
          await page
            .evaluate(() => ({
              screen: document.body.textContent?.slice(0, 230),
              lock: !!document.pointerLockElement,
            }))
            .catch(() => null),
        )
    failures.push(name)
    reports.push({ name, errors, failed: String(e).slice(0, 450) })
  } finally {
    const closed = await Promise.allSettled(contexts.reverse().map((ctx) => ctx.close()))
    for (const ctx of contexts) openContexts.delete(ctx)
    if (closed.some((c) => c.status === 'rejected')) failures.push(name + ' browser cleanup')
  }
}
try {
  for (const name of process.argv.slice(2).length ? process.argv.slice(2) : ['chrome', 'msedge', 'firefox'])
    if (!interrupted) await run(name)
} finally {
  try {
    writeFileSync(
      join(output, process.env.WEBFPS_TEST_DEV === '1' ? 'dev.json' : 'browsers.json'),
      JSON.stringify({ session: f.dir, date: new Date(), reports }, null, 2),
    )
  } finally {
    await f.close()
  }
}
if (interrupted) throw Error('Interrupted')
if (failures.length) throw Error('Browser checks failed ' + failures.join(', '))
