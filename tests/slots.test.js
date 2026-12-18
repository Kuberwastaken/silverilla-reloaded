import test from 'node:test'
import assert from 'node:assert/strict'
import {
  makePlayer,
  craft,
  selectSlot,
  heldItem,
  selectedSlot,
  hotbar,
  moveStack,
  offhand,
  selectWeapon,
} from '../src/rules.js'

test('all nine slots select tools and supplies while keeping valid combat stats', () => {
  const p = Object.assign(makePlayer(), { wood: 8, stone: 5, berries: 3, planks: 4, iron: 5 })
  p.owned.push('axe', 'spear')
  const items = hotbar(p)
  assert.ok(items.every(Boolean))
  for (const [i, key] of items.entries()) {
    assert.ok(selectSlot(p, i))
    assert.equal(heldItem(p), key)
    assert.equal(selectedSlot(p), i)
    assert.ok(p.owned.includes(p.weapon))
  }
  assert.ok(!selectSlot(p, 9))
  assert.ok(!selectSlot(p, -1))
})
test('empty keys, moved stacks, spending the last material and offhand swaps stay in sync', () => {
  const p = makePlayer()
  selectSlot(p, 8)
  assert.equal(selectedSlot(p), 8)
  assert.equal(heldItem(p), 'hand')
  p.wood = 2
  selectSlot(p, 2)
  moveStack(p, 2, 7)
  assert.equal(selectedSlot(p), 7)
  assert.equal(heldItem(p), 'wood')
  assert.ok(craft(p, 'planks'))
  hotbar(p)
  assert.equal(heldItem(p), 'hand')
  selectSlot(p, hotbar(p).indexOf('planks'))
  offhand(p, 'rock')
  selectWeapon(p, 'rock')
  assert.equal(p.offhand, null)
  assert.equal(heldItem(p), 'rock')
})
