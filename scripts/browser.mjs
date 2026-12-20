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
const tall = { width: 390, height: 844 }
const wide = { width: 844, height: 390 }
async function offline(mobile = false, coldPortrait = false) {
  const page = await browser.newPage({
    userAgent,
    hasTouch: mobile,
    isMobile: mobile || coldPortrait,
    viewport: coldPortrait ? tall : mobile ? wide : { width: 1280, height: 720 },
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
    const source = AudioContext.prototype.createMediaElementSource
    AudioContext.prototype.createMediaElementSource = function (el) {
      window.score = el
      const node = source.call(this, el)
      window.meter = this.createAnalyser()
      node.connect(window.meter)
      return node
    }
    const decode = AudioContext.prototype.decodeAudioData
    AudioContext.prototype.decodeAudioData = async function (bytes, ...args) {
      const decoded = await decode.call(this, bytes, ...args)
      window.sampleLength = decoded.duration
      return decoded
    }
  })
  if (coldPortrait && mobile) {
    // Simulate a browser that refuses orientation requests even in fullscreen.
    await page.addInitScript(() => {
      window.lockAttempts = []
      Object.defineProperty(screen.orientation, 'lock', {
        value: async (direction) => {
          window.lockAttempts.push(direction)
          throw new DOMException('Cannot lock', 'NotSupportedError')
        },
      })
    })
  }
  await page.goto(url)
  await page.waitForFunction(() => document.querySelector('#loading').hidden)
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

  await desktop.waitForFunction(() => {
    const levels = new Uint8Array(window.meter.frequencyBinCount)
    window.meter.getByteFrequencyData(levels)
    return window.score.duration > 180 && !window.score.paused && Math.max(...levels) > 12
  })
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
  // Use both the number row and keypad, including a stack and empty hand.
  for (const key of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Numpad3']) {
    await desktop.keyboard.press(key)
    await desktop.waitForSelector('#belt .selected[data-index="' + (Number(key.at(-1)) - 1) + '"]')
  }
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
  assert.ok(await desktop.evaluate(() => window.score.paused))
  await desktop.hover('[data-cell="13"]')
  await desktop.keyboard.press('9')
  assert.equal(await desktop.getAttribute('[data-cell="8"]', 'aria-label'), 'Rock')
  await desktop.click('[data-gear=offhand]')
  await desktop.click('[data-cell="8"]')
  assert.equal(await desktop.getAttribute('[data-gear=offhand]', 'aria-label'), 'Rock')
  await desktop.click('[data-gear=offhand]')
  assert.ok(await desktop.isVisible('.recipeDrawer'))
  await desktop.click('[data-item=ironSword]')
  assert.match(await desktop.textContent('.price'), /0\/3/)
  assert.ok(await desktop.isDisabled('.buildLine [data-go=make]'))
  await desktop.keyboard.press('e')
  await desktop.waitForSelector('body[data-mode=play]')
  const checkLook = async () => {
    await desktop.waitForFunction(() => document.activeElement === document.querySelector('#view'))
    // The stationary ship bearing changes only when the player moves or turns.
    await desktop.mouse.move(330, 330)
    await desktop.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
    )
    const before = await desktop.locator('#wreckDir').evaluate((el) => el.style.transform)
    await desktop.mouse.move(760, 360, { steps: 4 })
    await desktop.waitForFunction(
      (bearing) => document.querySelector('#wreckDir').style.transform !== bearing,
      before
    )
  }
  await checkLook()
  await desktop.keyboard.press('i')
  await desktop.click('[data-item=torch]')
  await desktop.click('.buildLine [data-go=make]')
  await desktop.waitForSelector('[data-gear=offhand][aria-label=Torch]')
  await desktop.evaluate(() => {
    document.querySelector('#view').requestPointerLock = () =>
      Promise.reject(new DOMException('Denied', 'NotAllowedError'))
  })
  await desktop.keyboard.press('Escape')
  await desktop.waitForSelector('body[data-mode=play]')
  await checkLook()
  await desktop.evaluate(() => {
    delete document.querySelector('#view').requestPointerLock
  })
  await desktop.keyboard.press('e')
  await desktop.click('.packClose')
  await checkLook()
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

  // A mobile viewport can report a mouse before the first touch.
  for (const touchSupport of [false, true]) {
    const entry = await offline(touchSupport, true)
    await entry.waitForSelector('#rotate')
    assert.equal(await entry.isVisible(button('play')), false)
    assert.equal(await entry.isVisible('#view'), false)
    await entry.keyboard.press('Enter')
    await entry.evaluate(() => document.querySelector('[data-go=play]').click())
    assert.equal(await entry.getAttribute('body', 'data-mode'), 'menu')
    if (touchSupport) {
      assert.deepEqual(await entry.evaluate(() => window.lockAttempts), ['landscape'])
      if (await entry.isVisible('#turnScreen')) {
        await entry.tap('#turnScreen')
        await entry.waitForSelector('#turnScreen', { state: 'hidden' })
        assert.equal(await entry.isVisible('#rotate'), true)
        assert.equal(await entry.isVisible(button('play')), false)
      }
    }
    await entry.setViewportSize(wide)
    await entry.waitForSelector(button('play'))
    assert.equal(await entry.isVisible('#rotate'), false)
    assert.equal(await entry.getAttribute('body', 'data-mode'), 'menu')
    await entry.close()
  }
  console.log('Portrait entry blocked with and without touch support, including rejected native lock')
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
  await mobile.tap('#belt [aria-label="Wood"]')
  await mobile.waitForSelector('#belt .selected[aria-label="Wood"]')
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
  await mobile.setViewportSize(tall)
  await mobile.waitForSelector('#rotate')
  await mobile.waitForSelector('body[data-mode=paused]')
  assert.equal(await mobile.isVisible(button('resume')), false)
  const frozen = await mobile.textContent('#clock')
  await mobile.keyboard.press('Escape')
  await mobile.evaluate(() => document.querySelector('[data-go=resume]').click())
  await mobile.waitForTimeout(1200)
  assert.equal(await mobile.textContent('#clock'), frozen)
  assert.equal(await mobile.getAttribute('body', 'data-mode'), 'paused')
  await mobile.setViewportSize(wide)
  await mobile.tap(button('resume'))
  await mobile.waitForSelector('body[data-mode=play]')
  console.log('Landscape touch, wood gathering, torch, rotation and resume passed')
  // Exercise the maximum mobile footprint without relying on a particular
  // loot roll. Size the real HUD with every conditional slot visible.
  for (const [width, height, inset] of [
    [568, 320, 18],
    [667, 375, 18],
    [740, 360, 18],
    [844, 390, 53],
    [896, 414, 53],
    [932, 430, 53],
    [1024, 768, 18],
  ]) {
    await mobile.setViewportSize({ width, height })
    const problems = await mobile.evaluate((safe) => {
      const by = (s) => document.querySelector(s)
      const rect = (s) => by(s).getBoundingClientRect()
      document.body.style.setProperty('--safeL', safe + 'px')
      document.body.style.setProperty('--safeR', safe + 'px')
      document.body.style.setProperty('--safeB', safe > 18 ? '21px' : '9px')
      const belt = by('#belt')
      belt.classList.add('crowded')
      belt.style.setProperty('--count', 10)
      belt.querySelectorAll('.empty').forEach((el) => el.classList.remove('empty'))
      while (belt.childElementCount < 10) belt.append(belt.firstElementChild.cloneNode(true))
      for (const b of document.querySelectorAll('#touch button')) b.hidden = false
      const issues = []
      const selectors = [
        '#stick',
        '#belt',
        '#boss',
        '#radar',
        '.statusDock',
        '#hud .tools',
        '#touch [data-go=craft]',
        ...['jump', 'use', 'throw', 'dash', 'heal', 'attack'].map((key) => '#touch [data-press=' + key + ']'),
      ]
      const all = selectors.map((s) => [s, rect(s)])
      for (const [i, [key, r]] of all.entries()) {
        if (
          r.width === 0 ||
          r.left < safe - 0.5 ||
          r.right > innerWidth - safe + 0.5 ||
          r.top < 0 ||
          r.bottom > innerHeight
        )
          issues.push(key + ' outside safe area')
        if (key.startsWith('#touch') && Math.min(r.width, r.height) < 43.9) issues.push(key + ' too small')
        for (const [other, q] of all.slice(i + 1))
          if (q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top)
            issues.push(key + ' overlaps ' + other)
      }
      const hp = rect('.topLeft'),
        wreck = rect('#wreckInfo')
      if (hp.left !== wreck.left || hp.right !== wreck.right || hp.bottom >= wreck.top)
        issues.push('misaligned left panels')
      if (rect('.hp .bar').left !== rect('#stamina .bar').left) issues.push('misaligned meters')
      return issues
    }, inset)
    assert.deepEqual(problems, [], width + 'x' + height + ' ' + problems.join(', '))
  }
  console.log('Seven landscape HUD layouts passed with full inventory and all touch actions')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
