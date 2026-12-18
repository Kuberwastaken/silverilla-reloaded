import { armorSprite } from './portrait.js'
import { sprite } from './sprites.js'
import { awards, labels } from './rules.js'
import sources from '../CREDITS.md?raw'
import './rewards.css'

const badges = {
  shipwright: 'boat',
  navigator: 'boat',
  diy: 'axe',
  timber: 'wood',
  loot: 'cup',
  night: 'torch',
  bite: 'berry',
  drum: 'gorilla',
  spear: 'spear',
  shark: 'ironSword',
  last: 'man',
  boom: 'torch',
  escape: 'boat',
  ghost: 'boat',
  lucky: 'heart',
  scavenger: 'enchantedBow',
  eco: 'wood',
  flint: 'rock',
  clutch: 'boat',
  solo: 'stoneSword',
  smash: 'hand',
  miner: 'pickaxe',
  relic: 'enchantedAxe',
  king: 'gorilla',
}
const epic = new Set(['solo', 'relic', 'king', 'flint', 'ghost', 'eco', 'clutch', 'lucky', 'scavenger'])
const goal = new Set(['shark', 'last', 'escape', 'loot', 'miner'])
export function awardFeed(earned, audio) {
  const toast = document.querySelector('#unlock')
  const count = document.querySelector('#trophyCount span')
  const pending = []
  let age = 0,
    active = null,
    lastItem = -1
  const progress = () => (count.textContent = earned.length + ' / ' + Object.keys(awards).length)
  const art = (key) => sprite(badges[key] || 'cup')
  progress()
  function hide() {
    active = null
    toast.hidden = true
    toast.replaceChildren()
  }
  function reset() {
    hide()
    pending.length = 0
  }
  function tick(dt, mode) {
    if (mode === 'paused' || mode === 'craft') return
    // Reserve the alert lane until the immediate danger has passed.
    if (
      mode === 'play' &&
      document.body.classList.contains('mobile') &&
      (document.getElementById('alert').textContent || !document.getElementById('radio').hidden)
    )
      return
    if (active) {
      age += dt
      if (age > active.duration) toast.classList.add('leaving')
      if (age > active.duration + 0.34 || active.valid?.() === false) hide()
    }
    while (!active && pending.length) {
      const message = pending.shift()
      if (message.valid?.() === false) continue
      active = message
      age = 0
      lastItem = -1
      toast.className = message.kind
      toast.innerHTML = '<div class="badge"></div><div><strong></strong><div class="toastText"></div></div>'
      toast.querySelector('strong').textContent = message.title
      toast.hidden = false
      if (message.kind === 'recipe') audio.fx('recipe', 0.7)
      else if (message.kind !== 'tip') {
        audio.fx('award', 0.84)
        if (message.kind === 'challenge') audio.fx('blade', 0.38)
      }
    }
    if (!active) return
    const index = Math.floor(age / 0.95) % active.items.length
    if (index === lastItem) return
    lastItem = index
    const key = active.items[index]
    toast.querySelector('.badge').innerHTML = sprite(key) || armorSprite(key)
    toast.querySelector('.toastText').textContent =
      active.kind === 'recipe'
        ? labels[key] +
          '  ·  ' +
          (document.body.classList.contains('mobile') ? 'Tap the backpack' : 'Press E to craft')
        : active.text
  }
  return {
    tick,
    reset,
    art,
    push(key) {
      progress()
      // Never hold an achievement behind a hint for an item just crafted.
      if (active?.kind === 'tip' || active?.kind === 'recipe') hide()
      pending.unshift({
        title: epic.has(key)
          ? 'Challenge cleared!'
          : goal.has(key)
            ? 'Island goal reached!'
            : 'Achievement unlocked!',
        text: awards[key][0],
        kind: epic.has(key) ? 'challenge' : 'award',
        items: [badges[key] || 'cup'],
        duration: 3.4,
      })
    },
    recipes(keys, player) {
      if (!keys.length) return
      const queued = pending.find((m) => m.kind === 'recipe')
      if (queued) {
        queued.items.push(...keys)
        queued.duration = Math.max(3, queued.items.length * 0.95)
        return
      }
      const items = [...keys]
      pending.push({
        title: 'New recipes unlocked!',
        items,
        duration: Math.max(3, items.length * 0.95),
        kind: 'recipe',
        valid: () => items.some((k) => !player.owned.includes(k)),
      })
    },
    tip(item, title, text, valid) {
      pending.push({ title, text, kind: 'tip', items: [item], duration: 4.2, valid })
    },
    clearHints() {
      if (['tip', 'recipe'].includes(active?.kind)) hide()
      for (let i = pending.length - 1; i >= 0; i--)
        if (['tip', 'recipe'].includes(pending[i].kind)) pending.splice(i, 1)
    },
  }
}

export function showCredits(sheet) {
  const field = Array.from(
    sources.matchAll(/^- \[(.+?)\]\((https:\/\/freesound\.org\/people\/[^)]+)\) by (.+)$/gm),
    ([, title, url, by]) =>
      '<li><a target="_blank" rel="noopener noreferrer" href="' +
      url +
      '">' +
      title +
      '</a> · ' +
      decodeURIComponent(by) +
      '</li>'
  )
  sheet(
    'credits',
    'Credits',
    `<div class="roll">
    <h3>Created by</h3>
    <a href="https://x.com/kuberwastaken" target="_blank" rel="noopener noreferrer">Kuber Mehta</a>
    <h3>Built for</h3>
    <p>YC Astra Games<br>OpenAI Astra Worlds</p>
    <h3>Music</h3>
    <p>8bit game menu by Suenobu<br>Game Over by MB Music<br>Donkey Kong Bananza Chiptune Remix by FusionTunes<br>
    <a target="_blank" rel="noopener noreferrer" href="https://incompetech.com/">Volatile Reaction by Kevin MacLeod</a>
    · <a target="_blank" rel="noopener noreferrer" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · chase edit</p>
    <h3>Code assistance</h3>
    <p>Codex by OpenAI</p>
    <h3>Engine & controls</h3>
    <p>Three.js and nipplejs</p>
    <details><summary>Sound • ${field.length} CC0 recordings</summary>
      <ul>${field.join('')}</ul>
    </details>
    <p class="thanks">And thanks to the internet for asking what would happen if 100 men fought one gorilla.</p>
    <button class="action primary" data-go="back">Close</button>
  </div>`,
    false
  )
}
