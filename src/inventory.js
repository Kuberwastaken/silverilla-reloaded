import { sprite } from './sprites.js'
import { weapons, recipes, labels, canMake, hotbar, charms, relics } from './rules.js'
import './inventory.css'
export const supplies = ['wood', 'stone', 'iron', 'berries']
const pattern = {
  torch: '....w....',
  axe: 'ss.sww.w.',
  pickaxe: 'sss.w..w.',
  spear: '..s.w.w..',
  bow: '.wsw.w.w.',
  woodSword: '.w..w..w.',
  stoneSword: '.s..s..w.',
  ironSword: '.i..i..w.',
  boat: 'w.wsssw.w',
}
const material = { w: 'wood', s: 'stone', i: 'iron' }
export function tile(k, count, attributes = '', extra = '') {
  if (!k) return '<div class="socket empty"></div>'
  const tag = attributes ? 'button' : 'div'
  return (
    '<' +
    tag +
    ' class="socket ' +
    extra +
    (relics.includes(k) ? ' magical' : '') +
    '" title="' +
    labels[k] +
    '" aria-label="' +
    labels[k] +
    '" ' +
    attributes +
    '>' +
    sprite(k) +
    (count !== undefined ? '<strong>' + count + '</strong>' : '') +
    '</' +
    tag +
    '>'
  )
}
export function belt(p) {
  const tools = hotbar(p)
  const slots = [...tools]
  while (slots.length < 6) slots.push(null)
  return (
    slots
      .map((k, i) =>
        tile(
          k,
          undefined,
          'data-press="slot" data-index="' + i + '"',
          k === p.weapon ? 'selected' : ''
        ).replace('</button>', '<small>' + (i + 1) + '</small></button>')
      )
      .join('') +
    supplies
      .filter((k) => p[k] > 0)
      .map((k) => tile(k, p[k], k === 'berries' ? 'data-press="heal"' : 'data-go="craft"', 'material'))
      .join('') +
    ['torch', 'boat']
      .filter((k) => p.owned.includes(k))
      .map((k) =>
        tile(
          k,
          undefined,
          'data-press="' + (k === 'torch' ? 'torch' : 'use') + '"',
          k === 'torch' && p.lit ? 'lit' : ''
        )
      )
      .join('')
  )
}
export function bag(p, selected) {
  const list = Object.keys(recipes)
  const k = selected || list.find((k) => canMake(p, k)) || list.find((k) => !p.owned.includes(k)) || 'axe'
  const [wood, stone, description, iron = 0] = recipes[k]
  const cost = { wood, stone, iron }
  const amounts = Object.entries(cost)
    .filter(([, n]) => n)
    .map(
      ([s, n]) =>
        '<span class="' +
        (p[s] >= n ? 'met' : 'missing') +
        '">' +
        sprite(s) +
        labels[s] +
        ' ' +
        p[s] +
        '/' +
        n +
        '</span>'
    )
    .join('')
  const items = supplies.map((k) => tile(k, p[k], '', p[k] ? '' : 'faint'))
  const tools = [...hotbar(p), ...p.owned.filter((i) => !hotbar(p).includes(i))]
  for (const key of tools)
    items.push(
      tile(key, undefined, 'data-go="equip" data-kind="' + key + '"', key === p.weapon ? 'selected' : '')
    )
  while (items.length < 20) items.push(tile())
  const made = p.owned.includes(k)
  const available = canMake(p, k)
  const recipesView = list
    .map(
      (key) =>
        '<button class="option ' +
        (key === k ? 'chosen' : '') +
        '" data-go="choose" data-item="' +
        key +
        '">' +
        sprite(key) +
        '<span>' +
        labels[key] +
        '</span><i class="' +
        (canMake(p, key) ? 'met' : '') +
        '">' +
        (p.owned.includes(key) ? '✓' : canMake(p, key) ? 'Craft' : '–') +
        '</i></button>'
    )
    .join('')
  const grid = Array(9).fill('')
  // Place every resource unit in a visible stack within its recipe silhouette.
  for (const [key, total] of Object.entries(cost)) {
    let remaining = total
    const cells = [...pattern[k]].flatMap((v, i) => (material[v] === key ? [i] : []))
    if (total)
      cells.slice(0, total).forEach((cell, i) => {
        const amount = Math.ceil(remaining / (cells.length - i))
        grid[cell] = tile(key, amount > 1 ? amount : undefined)
        remaining -= amount
      })
  }
  const detail =
    p.weapon === 'hand'
      ? 'Punch wood or chests'
      : (relics.includes(p.weapon) ? 'Enchanted • ' : '') + weapons[p.weapon].damage + ' damage'
  return `<div class="workbench">
 <div class="backpack"><h3>Backpack</h3><div class="packGrid">${items.join('')}</div>
 <div class="equipped">${sprite(p.weapon)}<div>${labels[p.weapon]}<span>${detail}</span></div></div>
 <div class="buffs">${p.charms.map((key) => '<span title="' + charms[key][1] + '">✦ ' + charms[key][0] + '</span>').join(' ')}</div></div>
 <div class="bookList"><h3>Recipes</h3>${recipesView}</div>
 <div class="work"><h3>${labels[k]}</h3>
 <div class="formula"><div>${grid.map((g) => g || tile()).join('')}</div>➜ ${tile(k)}</div>
 <div class="needs">${amounts}</div>
 <p>${description}</p>
 <button class="action primary" data-go="make" data-kind="${k}" ${available ? '' : 'disabled'}>${made ? 'In backpack' : available ? 'Craft ' + labels[k] : 'Need supplies'}</button></div>
 </div>`
}
