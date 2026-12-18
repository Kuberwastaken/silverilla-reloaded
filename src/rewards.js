import { sprite } from './sprites.js'
import { awards } from './rules.js'
import sources from '../CREDITS.md?raw'
import './rewards.css'

const badges = {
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
  let age = 0
  const progress = () => (count.textContent = earned.length + ' / ' + Object.keys(awards).length)
  const art = (key) => sprite(badges[key] || 'cup')
  progress()
  function tick(dt, mode) {
    const paused = mode === 'paused' || mode === 'craft'
    if (paused) return
    if (!toast.hidden) {
      age += dt
      if (age > 3.4) toast.classList.add('leaving')
      if (age > 3.74) toast.hidden = true
    }
    if (toast.hidden && pending.length) {
      const key = pending.shift()
      const heading = epic.has(key)
        ? 'Challenge cleared!'
        : goal.has(key)
          ? 'Island goal reached!'
          : 'Achievement unlocked!'
      toast.className = epic.has(key) ? 'challenge' : ''
      toast.innerHTML =
        '<div class="badge">' +
        art(key) +
        '</div><div><strong>' +
        heading +
        '</strong><div>' +
        awards[key][0] +
        '</div></div>'
      age = 0
      toast.hidden = false
      audio.fx('award', 0.84)
      if (epic.has(key)) audio.fx('blade', 0.38)
    }
  }
  return {
    tick,
    push(key) {
      progress()
      pending.push(key)
    },
    art,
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
    <h3>Music</h3>
    <p>8bit game menu by Suenobu<br>Game Over by MB Music</p>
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
