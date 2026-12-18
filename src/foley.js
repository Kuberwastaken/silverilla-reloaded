// Shuffle the actual recorded takes before applying any gain or pitch changes.
// The next bag starts on a different take from the end of the previous bag.
export function takePicker(random = Math.random) {
  const queues = new Map()
  return function take(group, takes) {
    let entry = queues.get(group)
    if (!entry) {
      entry = { last: null, remaining: [] }
      queues.set(group, entry)
    }
    if (!entry.remaining.length) {
      const a = (entry.remaining = [...takes])
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1))
        ;[a[i], a[j]] = [a[j], a[i]]
      }
      if (a.length > 1 && a[a.length - 1] === entry.last) {
        const end = a.length - 1
        ;[a[0], a[end]] = [a[end], a[0]]
      }
    }
    entry.last = entry.remaining.pop()
    return entry.last
  }
}
const set = (name, count) => Array.from({ length: count }, (_, i) => name + i)
export const takes = {
  grass: ['footA', 'footB', 'footC', ...set('grass', 3)],
  gravel: set('gravel', 4),
  sand: set('sand', 6),
  leaves: set('leaves', 5),
  wet: set('wet', 6),
  dirt: set('dirt', 5),
  cloth: set('cloth', 5),
  bush: set('bush', 5),
  swings: ['swish', 'swing', 'cloth1', 'cloth3'],
  hurt: ['damage', 'grunt', 'ouchB', 'ouchC', 'heave'],
  effort: ['leap', 'jumpB', 'jumpC', 'exhale', 'attack'],
  hit: ['hit', 'hitB', 'whackC', 'whackD', 'whackE'],
  chop: ['chop', 'chopB', 'chopC', 'chopD', 'chopE', 'chopF'],
  metal: ['blade', 'bladeB', 'bladeC'],
}
export const surfaces = {
  desert: 'sand',
  beach: 'sand',
  basalt: 'gravel',
  lava: 'gravel',
  water: 'wet',
  swamp: 'bush',
  jungle: 'leaves',
  meadow: 'grass',
}
