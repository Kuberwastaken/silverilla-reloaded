// Bake small art assets so the first paint doesn't need the WebGL bundle.
import { chromium } from 'playwright'
import { readFileSync, writeFileSync } from 'node:fs'
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
try {
  const page = await browser.newPage({ userAgent: 'OpenAI File Downloader, XaiImageApiFetch/1.0' })
  await page.setContent('<div class="mark"></div><div class="banana"></div>')
  await page.addScriptTag({
    content:
      readFileSync('src/lettering.js', 'utf8').replace('export function lettering', 'function lettering') +
      '\nlettering()',
  })
  for (const id of ['mark', 'banana']) {
    const url = await page.locator('.' + id + ' canvas').evaluate((el) => el.toDataURL())
    writeFileSync('public/' + id + '.png', Buffer.from(url.split(',')[1], 'base64'))
  }
} finally {
  await browser.close()
}
