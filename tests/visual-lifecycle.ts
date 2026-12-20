import { chromium, type BrowserContext } from 'playwright'
import { fixture } from './resources.ts'
import { join } from 'node:path'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { setTimeout as delay } from 'node:timers/promises'
// Exercise abort while assets are in flight, a missing file and clean re-entry.
const f = await fixture()
const results: string[] = []
let context: BrowserContext | undefined
const close = () => void context?.close()
process.once('SIGINT', close)
process.once('SIGTERM', close)
try {
  context = await chromium.launchPersistentContext(join(f.dir, 'lifecycle'), {
    channel: 'chrome',
    headless: true,
    viewport: { width: 1366, height: 768 },
  })
  const page = context.pages()[0] ?? (await context.newPage())
  page.setDefaultTimeout(15000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(f.url)
  const enter = () => page.locator('button.quick').click()
  const leave = async () => {
    await page.getByRole('button', { name: 'Rời phòng', exact: true }).click()
    await page.locator('button.quick').waitFor()
    await delay(250)
    assert.equal(f.server.lobby.rooms.size, 0)
    assert.equal(await page.locator('canvas').count(), 0)
  }
  const pattern = '**/assets/operator.glb'
  let hold = () => {}
  const pending = new Promise<void>((resolve) => {
    hold = resolve
  })
  try {
    await page.route(
      pattern,
      async (route) => {
        await pending
        await route.continue()
      },
      { times: 1 },
    )
    const request = page.waitForRequest(pattern)
    await enter()
    await request
    await leave()
    results.push('left during GLB load')
  } finally {
    hold()
  }
  await delay(850)
  await page.route(pattern, (route) => route.fulfill({ status: 404, body: 'simulated unavailable asset' }), {
    times: 1,
  })
  await enter()
  await page.getByText('Không tải được cảnh 3D').waitFor()
  await leave()
  results.push('recovered after deliberate GLB 404')
  await page.unroute(pattern)
  for (let i = 0; i < 3; i++) {
    await enter()
    await page.locator('.hint').waitFor()
    await page.waitForFunction(() => !!document.querySelector('canvas')?.dataset.tick)
    await page.locator('canvas').evaluate((canvas, id) => {
      canvas.addEventListener('webglcontextlost', () => {
        document.body.dataset.closed = String(id)
      })
    }, i)
    await page.bringToFront()
    await delay(420)
    await page.locator('canvas').click()
    await page.waitForFunction(() => !!document.pointerLockElement)
    await page.evaluate(() => document.exitPointerLock())
    await leave()
    await page.waitForFunction((id) => document.body.dataset.closed === String(id), i)
    results.push('context ' + i + ' released')
  }
  assert.deepEqual(errors, [])
  console.log(results)
  writeFileSync(
    'docs/visual-overhaul/lifecycle.json',
    JSON.stringify({ session: f.dir, date: new Date(), results, errors }, null, 2),
  )
} finally {
  try {
    await context?.close()
  } finally {
    await f.close()
  }
}
