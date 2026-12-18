import { sprite } from './sprites.js'
import { armorSprite, showPortrait } from './portrait.js'
import {
  labels,
  selectedSlot,
  hotbar,
  syncPack,
  moveStack,
  weapons,
  recipes,
  relics,
  supplies,
  canMake,
} from './rules.js'
import './inventory.css'

const artwork = (k) => (k === 'chestplate' || k === 'offhand' ? armorSprite(k) : sprite(k))
const patterns = {
  torch: ['', '', 'wood', ''],
  axe: ['stone', 'wood', '', 'wood'],
  pickaxe: ['stone', 'stone', '', 'wood'],
  woodSword: ['wood', '', 'wood', ''],
  spear: ['', 'stone', 'wood', ''],
  bow: ['wood', 'stone', 'wood', 'wood'],
  stoneSword: ['stone', '', 'wood', ''],
  ironSword: ['iron', '', 'wood', ''],
  chestplate: ['iron', 'iron', 'iron', 'iron'],
  planks: ['wood', 'wood', '', ''],
}
function layout(k) {
  if (!k) return Array(4).fill(null)
  const [wood, stone, , iron = 0] = recipes[k],
    remaining = { wood, stone, iron }
  return patterns[k].map((key, i, all) => {
    if (!key) return null
    const n = Math.ceil(remaining[key] / all.slice(i).filter((v) => v === key).length)
    remaining[key] -= n
    return { key, n }
  })
}
function match(grid) {
  const sum = (k) => grid.reduce((a, c) => a + (c?.key === k ? c.n : 0), 0)
  return Object.keys(recipes).find((k) => {
    const [wood, stone, , iron = 0] = recipes[k]
    return wood === sum('wood') && stone === sum('stone') && iron === sum('iron')
  })
}
function tile(k, count, attrs = '', style = '') {
  const title = labels[k] || 'Empty'
  return (
    '<button class="socket ' +
    style +
    (k ? '' : ' empty') +
    (relics.includes(k) ? ' magical' : '') +
    '" title="' +
    title +
    '" aria-label="' +
    title +
    '" ' +
    attrs +
    '>' +
    (k ? artwork(k) : '') +
    (count > 0 ? '<strong>' + count + '</strong>' : '') +
    '</button>'
  )
}
export function belt(p) {
  const extra = p.offhand ? tile(p.offhand, 0, 'data-press="swap"', 'second ' + (p.lit ? 'lit' : '')) : ''
  return (
    extra +
    hotbar(p)
      .map((k, i) =>
        tile(
          k,
          p[k],
          'data-press="slot" data-index="' + i + '"',
          (selectedSlot(p) === i ? 'selected ' : '') + (supplies.includes(k) ? 'material' : '')
        ).replace('</button>', '<small>' + (i + 1) + '</small></button>')
      )
      .join('')
  )
}

export function inventory(panel, game, resume, audio) {
  const p = game.p
  let recipe,
    guided = false,
    grid = layout(),
    material,
    assign = false,
    drag,
    feedback = ''
  const wrap = document.createElement('div')
  wrap.className = 'inventoryShell'
  panel.append(wrap)
  function render() {
    const slots = syncPack(p)
    function cell(k, i) {
      return tile(
        k,
        p[k],
        'data-cell="' + i + '"',
        selectedSlot(p) === i ? 'selected' : k && k === material ? 'marked' : ''
      )
    }
    const cells = slots.map(cell)
    const needed = recipe ? recipes[recipe] : null,
      made = p.owned.includes(recipe)
    const enough = canMake(p, recipe)
    const amounts = needed
      ? [
          ['wood', needed[0]],
          ['stone', needed[1]],
          ['iron', needed[3]],
        ].filter(([, n]) => n)
      : []
    const price = amounts
      .map(
        ([s, n]) =>
          '<span class="' + (p[s] >= n ? 'met' : 'short') + '">' + artwork(s) + p[s] + '/' + n + '</span>'
      )
      .join('')
    const gridView = grid
      .map((c, i) =>
        tile(c?.key, c?.n > 1 ? c.n : 0, 'data-grid="' + i + '"', c && p[c.key] < c.n ? 'short' : '')
      )
      .join('')
    const gear = (k, held) =>
      tile(
        held || k,
        0,
        'data-gear="' + k + '"',
        (held ? '' : 'ghost ') + (k === 'offhand' && assign ? 'marked' : '')
      )
    const output = tile(
      recipe,
      recipe === 'planks' ? 4 : 0,
      'data-go="make" ' + (enough ? '' : 'disabled'),
      enough ? 'ready' : ''
    )
    const choices = Object.keys(recipes)
      .map(
        (k) =>
          `<button data-item="${k}" class="option ${k === recipe ? 'chosen' : ''}">${artwork(k)}<span>${labels[k]}</span><i>${p.owned.includes(k) ? '✓' : canMake(p, k) ? '◆' : ''}</i></button>`
      )
      .join('')
    const fail = assign
      ? 'Select a tool for your off hand'
      : material
        ? 'Place ' + labels[material].toLowerCase() + ' in the grid'
        : feedback
    wrap.innerHTML = `<div class="inventoryWindow">
    <button data-go="resume" class="packClose" aria-label="Close inventory">×</button>
    <div class="worktop">
     <div class="gearSlots">${gear('chestplate', p.armor ? 'chestplate' : null)}${gear('offhand', p.offhand)}</div>
     <div id="playerPortrait" aria-label="Character portrait"></div>
     <div class="bench">
      <div class="benchLabel">Crafting</div>
      <div class="buildLine"><div class="craftGrid">${gridView}</div>
       <svg viewBox="0 0 16 16" fill="currentColor" shape-rendering="crispEdges"><path d="M1 6h7V2h1v1h1v1h1v1h1v1h1v1h1v2h-1v1h-1v1h-1v1h-1v1H9v1H8v-4H1z"/></svg>
       ${output}</div>
      <div class="benchHelp">${recipe ? labels[recipe] : 'Pick a recipe →'}</div>
     </div>
    </div>
    <div class="packGrid">${cells.slice(9).join('')}</div>
    <div class="packGrid quickRow">${cells.slice(0, 9).join('')}</div>
    </div>
    <div class="recipeDrawer">
     <div class="drawerTitle">Recipes</div>
     <div class="choiceList">${choices}</div>
     <div class="notes">${
       recipe
         ? `<div>${labels[recipe]}</div><div class="price">${price}</div>
        <p>${needed[2]}</p><button class="make" data-go="make" ${enough ? '' : 'disabled'}>${made ? 'Made' : enough ? 'Craft' : 'Need supplies'}</button>`
         : 'Choose a recipe to fill the grid.'
     }</div>
    </div>
    <div class="packHint">${fail || (recipe ? labels[recipe] + (enough ? ' • Take the result' : made ? ' • Made' : ' • Need supplies') : 'Drag to move  •  Tap to equip')}</div>
    <div class="packTip" hidden></div>`
    showPortrait(wrap.querySelector('#playerPortrait'), p)
  }
  function select(k) {
    recipe = k
    guided = !!k
    grid = layout(k)
    assign = false
    material = null
    feedback = ''
  }
  function equip(k) {
    if (k === 'chestplate') {
      p.armor = !p.armor
      feedback = p.armor ? 'Chestplate • 25% protection' : 'Chestplate removed'
    } else if (k === 'torch') {
      game.interact('secondary', k)
      feedback = 'Torch in off hand'
    } else if (k === 'planks') {
      feedback = 'Carry these to the wreck on the coast'
    } else if (k === 'berries') {
      game.interact('heal')
      feedback = p.hp === 100 ? 'Full health' : 'Food restores 30 HP'
    } else if (weapons[k]) {
      game.interact('equip', k)
      feedback = labels[k] + ' • ' + weapons[k].damage + ' damage'
    } else if (supplies.includes(k)) {
      if (guided) select()
      material = material === k ? null : k
    }
  }
  function assignOff(k) {
    assign = false
    if (!k || k === 'hand' || (!weapons[k] && k !== 'torch')) {
      feedback = 'Choose a weapon or torch'
      return
    }
    game.interact('secondary', k)
    feedback = labels[k] + ' • Off hand'
  }
  function place(i, key) {
    if (guided && key) select()
    guided = false
    if (!key) {
      grid[i] = null
    } else if (['wood', 'stone', 'iron'].includes(key)) {
      const used = grid.reduce((n, c, j) => (j !== i && c?.key === key ? n + c.n : n), 0)
      if (used >= p[key]) return
      const n = grid[i]?.key === key ? grid[i].n + 1 : 1
      grid[i] = n > p[key] - used ? null : { key, n }
    }
    recipe = match(grid)
    material = null
  }
  function refresh(cue = 'slot') {
    if (cue) audio.fx(cue, 0.6)
    render()
  }
  wrap.addEventListener('slot', ({ detail: index }) => {
    if (drag) return
    const from = Number(wrap.querySelector('[data-cell]:hover')?.dataset.cell)
    if (from >= 9 && p.slots[from]) {
      moveStack(p, from, index)
      audio.fx('slot', 0.6)
    } else game.interact('slot', index)
    feedback = labels[p.slots[index]] || 'Empty hand'
    refresh(null)
  })
  wrap.addEventListener('click', (e) => {
    if (e.target.closest('[data-go=resume]')) return
    e.stopPropagation()
    const button = e.target.closest('button')
    if (!button) return
    const d = button.dataset
    feedback = ''
    if (d.item) select(d.item)
    else if (d.go === 'make') {
      if (recipe && game.make(recipe)) feedback = 'Crafted ' + labels[recipe]
    } else if (d.gear === 'chestplate') {
      if (p.owned.includes('chestplate')) equip('chestplate')
      else select('chestplate')
    } else if (d.gear === 'offhand') {
      if (p.offhand) {
        game.interact('secondary', null)
        feedback = 'Off hand cleared'
      } else {
        assign = !assign
        material = null
      }
    } else if (d.grid !== undefined) place(+d.grid, material)
    else if (d.cell !== undefined) {
      const k = p.slots[+d.cell]
      if (assign || e.shiftKey) assignOff(k)
      else if (k) equip(k)
    }
    if (wrap.isConnected) refresh(d.go === 'make' ? null : d.item ? 'recipe' : 'slot')
  })
  wrap.addEventListener('contextmenu', (e) => {
    e.preventDefault()
    const el = e.target.closest('[data-cell]')
    if (el) {
      assignOff(p.slots[+el.dataset.cell])
      refresh()
    }
  })
  function tip(e) {
    const label = wrap.querySelector('.packTip')
    const el = e.target.closest('[data-cell],[data-gear],[data-grid],[data-go=make]')
    if (!el || drag?.ghost) {
      label.hidden = true
      return
    }
    const d = el.dataset,
      k = d.gear || p.slots[d.cell] || grid[d.grid]?.key || (d.go === 'make' ? recipe : null)
    if (!k) {
      label.hidden = true
      return
    }
    label.hidden = false
    label.textContent =
      d.gear === 'offhand' && p.offhand
        ? 'Off hand • ' + labels[p.offhand]
        : labels[k] + (weapons[k] ? '  •  ' + weapons[k].damage + ' damage' : '')
    const rect = wrap.getBoundingClientRect()
    label.style.left = Math.min(innerWidth - label.offsetWidth - 10, e.clientX + 11) - rect.left + 'px'
    label.style.top = e.clientY - rect.top - label.offsetHeight - 10 + 'px'
  }
  wrap.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('[data-cell],[data-gear]')
    if (!el || e.button !== 0) return
    const { gear, cell } = el.dataset
    const k = gear === 'offhand' ? p.offhand : gear ? p.armor && 'chestplate' : p.slots[cell]
    if (k) drag = { id: e.pointerId, key: k, x: e.clientX, y: e.clientY, gear, cell }
  })
  wrap.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) {
      if (e.pointerType === 'mouse') tip(e)
      return
    }
    if (!drag.ghost && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) {
      wrap.setPointerCapture(e.pointerId)
      drag.ghost = document.createElement('div')
      drag.ghost.className = 'dragItem'
      drag.ghost.innerHTML = artwork(drag.key)
      wrap.append(drag.ghost)
      wrap.querySelector('.packTip').hidden = true
    }
    if (drag.ghost) {
      const rect = wrap.getBoundingClientRect()
      drag.ghost.style.left = e.clientX - rect.left + 'px'
      drag.ghost.style.top = e.clientY - rect.top + 'px'
    }
  })
  wrap.addEventListener('pointerleave', () => {
    wrap.querySelector('.packTip').hidden = true
    if (!drag?.ghost) drag = null
  })
  wrap.addEventListener('pointercancel', () => {
    drag?.ghost?.remove()
    drag = null
  })
  wrap.addEventListener('pointerup', (e) => {
    if (!drag || e.pointerId !== drag.id) return
    const { key, gear, ghost } = drag
    drag = null
    if (!ghost) return
    const d = document.elementFromPoint(e.clientX, e.clientY)?.closest('button')?.dataset
    if (d?.cell !== undefined) {
      if (gear === 'offhand') game.interact('secondary', null)
      else if (gear) p.armor = false
      moveStack(p, syncPack(p).indexOf(key), +d.cell)
    } else if (d?.gear === 'offhand') assignOff(key)
    else if (d?.gear === 'chestplate' && key === 'chestplate') p.armor = true
    else if (d?.grid !== undefined) place(+d.grid, key)
    refresh()
  })
  render()
}
