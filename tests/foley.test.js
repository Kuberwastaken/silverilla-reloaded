import test from 'node:test'
import assert from 'node:assert/strict'
import { takes, surfaces, takePicker } from '../src/foley.js'
import { samples } from '../src/samples.js'

test('every terrain and action group cycles through all takes without adjacent repeats', () => {
  const draw = takePicker(() => 0.265)
  for (const k of Object.values(surfaces)) assert.ok(takes[k])
  for (const [key, variants] of Object.entries(takes)) {
    assert.ok(variants.length >= 3)
    let previous
    for (let cycles = 0; cycles < 5; cycles++) {
      const heard = new Set()
      for (let i = 0; i < variants.length; i++) {
        const name = draw(key, variants)
        assert.ok(samples[name])
        assert.notEqual(name, previous)
        previous = name
        heard.add(name)
      }
      assert.deepEqual(heard, new Set(variants))
    }
  }
})
test('the cue table has positive lengths and keeps gaps between recordings', () => {
  let end = -1
  for (const [start, duration] of Object.values(samples)) {
    assert.ok(duration > 0)
    assert.ok(start > end)
    end = start + duration
  }
})
