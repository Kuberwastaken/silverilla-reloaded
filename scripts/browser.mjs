import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const userAgent = 'OpenAI File Downloader, XaiImageApiFetch/1.0'
const url = pathToFileURL('dist/Silverilla-Reloaded.html').href + '?seed=89'
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || 'chrome',
  args: ['--enable-unsafe-swiftshader', '--user-agent=' + userAgent],
})
const errors = []
async function offline(mobile = false) {
  const page = await browser.newPage({
    userAgent,
    hasTouch: mobile,
    isMobile: mobile,
    viewport: mobile ? { width: 844, height: 390 } : { width: 1280, height: 720 },
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url())
  })
  await page.context().setOffline(true)
  page.setDefaultTimeout(12000)
  // Instrument the offline build from the test so an undecodable or missing
  // recording bank fails the test even on a silent headless device.
  await page.addInitScript(() => {
    const decode = AudioContext.prototype.decodeAudioData
    AudioContext.prototype.decodeAudioData = async function (bytes, ...args) {
      const decoded = await decode.call(this, bytes, ...args)
      window.sampleLength = decoded.duration
      return decoded
    }
  })
  await page.goto(url)
  await page.waitForSelector('#loading', { state: 'hidden' })
  assert.equal(await page.textContent('#seed'), '89')
  return page
}
try {
  const desktop = await offline()
  const button = (k) => '[data-go="' + k + '"]'
  assert.equal(await desktop.getAttribute(button('sound'), 'aria-pressed'), 'false')
  await desktop.click(button('sound'))
  assert.equal(await desktop.getAttribute(button('sound'), 'aria-pressed'), 'true')
  await desktop.click(button('sound'))
  assert.equal(await desktop.getAttribute(button('sound'), 'aria-pressed'), 'false')
  await desktop.click(button('sound'))
  assert.equal(await desktop.textContent('#tag'), 'The 100 men vs 1 Gorilla Game')
  assert.equal(await desktop.getAttribute('.byline span a', 'href'), 'https://x.com/kuberwastaken')
  assert.deepEqual(
    await desktop.locator('[data-network]').evaluateAll((links) => links.map((el) => el.href)),
    [
      'https://github.com/kuberwastaken/silverilla',
      'https://x.com/kuberwastaken',
      'https://www.linkedin.com/in/kubermehta',
    ]
  )
  assert.equal(
    await desktop.locator('.byline span a').evaluate((el) => getComputedStyle(el).textDecorationLine),
    'underline'
  )
  await desktop.click(button('credits'))
  assert.equal(await desktop.locator('.roll li').count(), 39)
  await desktop.click('.roll button')
  await desktop.click(button('settings'))
  await desktop.locator('[name=shadows]').uncheck()
  await desktop.selectOption('[name=quality]', 'Low')
  await desktop.click(button('back'))
  await desktop.click(button('guide'))
  await desktop.click('.panel .primary')
  await desktop.click(button('awards'))
  assert.ok((await desktop.locator('.panel .row').count()) >= 12)
  await desktop.click(button('back'))
  await desktop.click(button('play'))
  await desktop.waitForSelector('#intro')
  await desktop.waitForFunction(() => window.sampleLength > 92)
  await desktop.waitForFunction(() =>
    document.querySelector('#speech').textContent.includes('THIS SILVERBACK GORILLA')
  )
  await desktop.waitForFunction(() =>
    document.querySelector('#speech').textContent.includes('1 MILLION DOLLARS... or a brand new Tesla')
  )
  await desktop.waitForFunction(
    () =>
      document.querySelector('#portrait').dataset.expression === 'tongue' &&
      document.querySelector('#portrait').naturalWidth === 512 &&
      document.querySelector('#speech').textContent.endsWith('ON?!')
  )
  await desktop.waitForSelector('#belt .socket')

  assert.equal(await desktop.textContent('#health'), '100')
  assert.ok(await desktop.isVisible('#gorillaPin svg'))
  assert.ok(await desktop.isVisible('#rageMeter'))
  assert.ok(parseInt(await desktop.textContent('#distance')) > 100)
  await desktop.keyboard.press('m')
  assert.equal(await desktop.getAttribute(button('map'), 'aria-expanded'), 'true')
  await desktop.keyboard.press('m')
  assert.equal(await desktop.getAttribute(button('map'), 'aria-expanded'), 'false')
  await desktop.keyboard.press('f')
  await desktop.waitForFunction(() =>
    ['#wood', '#stone'].some((k) => Number(document.querySelector(k).textContent) > 0)
  )
  await desktop.keyboard.press('c')
  await desktop.waitForFunction(() => Number(document.querySelector('#energy').textContent) < 100)
  await desktop.keyboard.press('e')
  await desktop.waitForSelector('[data-sheet=craft]')
  assert.equal(await desktop.locator('.option').count(), 10)
  assert.equal(await desktop.locator('.packGrid .socket').count(), 36)
  assert.equal(await desktop.locator('.gearSlots button').count(), 2)
  assert.equal(await desktop.locator('.craftGrid .socket').count(), 4)
  assert.equal(await desktop.locator('.quickRow .socket').count(), 9)
  assert.equal(await desktop.locator('#playerPortrait canvas').count(), 1)
  await desktop.locator('[data-cell="1"]').dragTo(desktop.locator('[data-cell="13"]'))
  assert.equal(await desktop.getAttribute('[data-cell="13"]', 'aria-label'), 'Rock')
  await desktop.click('[data-gear=offhand]')
  await desktop.click('[data-cell="13"]')
  assert.equal(await desktop.getAttribute('[data-gear=offhand]', 'aria-label'), 'Rock')
  await desktop.click('[data-gear=offhand]')
  assert.ok(await desktop.isVisible('.recipeDrawer'))
  await desktop.click('[data-item=ironSword]')
  assert.match(await desktop.textContent('.price'), /0\/3/)
  assert.ok(await desktop.isDisabled('.buildLine [data-go=make]'))
  await desktop.keyboard.press('e')
  await desktop.waitForSelector('body[data-mode=play]')
  await desktop.keyboard.press('p')
  await desktop.waitForSelector('[data-sheet=pause]')
  assert.match(await desktop.textContent('[data-sheet=pause] small'), /Meadow/)
  assert.ok((await desktop.isVisible('#wreckInfo')) === false)
  await desktop.click(button('quit'))
  await desktop.click(button('home'))
  await desktop.click(button('seed'))
  assert.equal(await desktop.locator('.landings button').count(), 6)
  assert.ok(await desktop.isVisible('#chart canvas'))
  await desktop.fill('form input', '672903')
  await desktop.click('form button')
  assert.equal(await desktop.textContent('#seed'), '672903')
  await desktop.close()
  console.log('Desktop offline play, settings, seed, gathering, craft and pause passed')

  const mobile = await offline(true)
  const touch = await mobile.context().newCDPSession(mobile)
  const dispatch = (type, points) => touch.send('Input.dispatchTouchEvent', { type, touchPoints: points })
  await mobile.tap(button('play'))
  assert.equal(await mobile.getAttribute(button('sound'), 'aria-pressed'), 'true')
  await mobile.tap(button('skip'))
  await mobile.waitForSelector('#stick')
  await mobile.tap(button('map'))
  assert.ok(await mobile.isVisible('#radar.zoomed'))
  await mobile.tap(button('map'))
  const box = await mobile.locator('#stick').boundingBox()
  const center = { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 1 }
  await dispatch('touchStart', [center])
  await dispatch('touchMove', [{ x: center.x - 29, y: center.y - 51, id: 1 }])
  await mobile.waitForFunction(() => Number(document.querySelector('#wood').textContent) >= 1)
  await dispatch('touchEnd', [])
  await mobile.waitForSelector('#unlock.recipe:not([hidden])')
  assert.ok(await mobile.isVisible('#unlock.recipe .badge svg'))
  assert.match(await mobile.textContent('#unlock.recipe'), /New recipes unlocked/)
  assert.ok(await mobile.isVisible('#shipPin svg'))
  await mobile.tap(button('craft'))
  assert.ok((await mobile.locator('.packGrid [aria-label=Wood] strong').innerText()) !== '0')
  await mobile.tap('.packGrid [aria-label=Wood]')
  await mobile.tap('[data-grid="0"]')
  assert.equal(await mobile.getAttribute('.buildLine [data-go=make]', 'aria-label'), 'Torch')
  await mobile.tap('.buildLine [data-go=make]')
  await mobile.tap(button('resume'))
  await mobile.waitForSelector('#belt .lit')
  await mobile.waitForSelector('#unlock:not([hidden])')
  assert.match(await mobile.textContent('#unlock'), /Some assembly required/)
  await mobile.setViewportSize({ width: 390, height: 844 })
  await mobile.waitForSelector('#rotate')
  await mobile.waitForSelector('body[data-mode=paused]')
  await mobile.setViewportSize({ width: 844, height: 390 })
  await mobile.tap(button('resume'))
  await mobile.waitForSelector('body[data-mode=play]')
  console.log('Landscape touch, wood gathering, torch, rotation and resume passed')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
