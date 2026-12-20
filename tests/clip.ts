import { chromium, type BrowserContext } from 'playwright'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { fixture } from './resources.ts'
import { setTimeout as delay } from 'node:timers/promises'
const phase = process.argv[2]
if (phase !== 'before' && phase !== 'after') throw Error('Invalid phase')
const out = join('docs/visual-overhaul', phase, 'clip.webm')
if (phase === 'before' && existsSync(out)) throw Error('Protected baseline')
const f = await fixture()
let ctx: BrowserContext | undefined
const stop = () => void ctx?.close()
process.once('SIGINT', stop)
process.once('SIGTERM', stop)
try {
  const size = { width: 960, height: 540 }
  ctx = await chromium.launchPersistentContext(join(f.dir, 'chrome'), {
    channel: 'chrome',
    headless: true,
    viewport: size,
    recordVideo: { dir: f.dir, size },
  })
  const page = ctx.pages()[0] ?? (await ctx.newPage())
  page.setDefaultTimeout(18000)
  await page.goto(f.url)
  await page
    .getByText(/Đã kết nối/)
    .first()
    .waitFor()
  await page.locator('button.quick').click()
  await page.locator('.hint').waitFor()
  await page.bringToFront()
  await delay(500)
  await page.locator('canvas').click()
  await page.waitForFunction(() => !!document.pointerLockElement)
  await delay(500)
  await page.keyboard.down('w')
  await page.mouse.down()
  await delay(800)
  await page.mouse.up()
  await page.keyboard.down('r')
  await delay(120)
  await page.keyboard.up('r')
  await delay(420)
  await page.keyboard.up('w')
  await delay(1750)
  await page.keyboard.press('Space')
  await delay(700)
  await page.keyboard.press('2')
  await delay(650)
  await page.mouse.down({ button: 'right' })
  await delay(600)
  await page.mouse.up({ button: 'right' })
  await page.keyboard.press('3')
  await delay(700)
  await page.mouse.click(460, 260)
  await delay(500)
  const video = page.video()
  await page.close()
  await video?.saveAs(out)
} finally {
  try {
    await ctx?.close()
  } finally {
    await f.close()
  }
}
