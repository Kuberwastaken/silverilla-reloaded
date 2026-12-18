import { recipes, canMake } from './rules.js'

// Discover once per run, not once per pickup. A cache can reveal several
// tools at once; the UI rotates their illustrations within a single notice.
export function discovery() {
  const seen = new Set()
  let previous = ''
  return (p) => {
    const stock = [p.wood, p.stone, p.iron].join('/')
    if (stock === previous) return []
    previous = stock
    const unlocked = Object.keys(recipes).filter((k) => !seen.has(k) && canMake(p, k))
    unlocked.forEach((k) => seen.add(k))
    return unlocked
  }
}
