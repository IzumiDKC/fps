import { chromium, type BrowserContext } from 'playwright'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { fixture } from './resources.ts'
import assert from 'node:assert/strict'
const f = await fixture()
let ctx: BrowserContext | undefined
const close = () => void ctx?.close()
process.once('SIGINT', close)
process.once('SIGTERM', close)
try {
  ctx = await chromium.launchPersistentContext(join(f.dir, 'gallery'), {
    channel: 'chrome',
    headless: true,
    viewport: { width: 1180, height: 768 },
  })
  const p = ctx.pages()[0] ?? (await ctx.newPage())
  const errors: string[] = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(pathToFileURL(resolve('docs/visual-overhaul/BEFORE_AFTER.html')).href)
  const count = await p.locator('#scene option').count()
  assert.equal(count, 44)
  for (let i = 0; i < count; i++) {
    await p.locator('#scene').selectOption({ index: i })
    await p.evaluate(() =>
      Promise.all([...document.querySelectorAll<HTMLImageElement>('#frame img')].map((img) => img.decode())),
    )
  }
  await p.locator('#prev').click()
  await p.locator('#split').focus()
  await p.keyboard.press('ArrowRight')
  assert.equal(
    await p.locator('#frame').evaluate((el) => (el as HTMLElement).style.getPropertyValue('--p')),
    '46%',
  )
  await p.evaluate(() => Promise.all([...document.images].map((img) => img.decode())))
  await p.waitForFunction(
    () => Array.from(document.querySelectorAll('video')).every((v) => v.readyState >= 1 && v.videoWidth > 0),
    null,
    { timeout: 6000 },
  )
  assert.deepEqual(errors, [])
  console.log('Verified comparisons', count, 'and videos', await p.locator('video').count())
  if (process.argv.includes('--preview')) {
    await p.evaluate(async () => {
      const gallery = document.createElement('div')
      gallery.className = 'gallery'
      gallery.id = 'screens'
      document.body.append(gallery)
      for (const id of [
        'menu',
        'lobby',
        'browser',
        'settings',
        'score',
        'shop',
        'pause',
        'map1',
        'map2',
        'scope',
        'fire',
        'reload',
        'side1',
        'side2',
        'ground',
      ]) {
        const img = new Image()
        img.src = 'after/' + id + '.jpg'
        gallery.append(img)
        await img.decode()
      }
    })
    for (const selector of ['#arms', '#more', '#tactical', '#screens'].filter(
      (id) => !process.argv[3] || process.argv[3] === id.slice(1),
    ))
      console.log(
        'VIEW ' + (await p.locator(selector).screenshot({ type: 'jpeg', quality: 87 })).toString('base64'),
      )
  }
} finally {
  try {
    await ctx?.close()
  } finally {
    await f.close()
  }
}
