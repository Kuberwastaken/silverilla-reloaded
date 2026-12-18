import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

// A second, entirely offline build alongside the cacheable web version.
// Only local build artifacts are ever substituted. Inline modules still
// execute after the document has been parsed.
const root = resolve('dist')
const data = (url, type) => 'data:' + type + ';base64,' + readFileSync(root + url).toString('base64')
const read = (url) => readFileSync(root + url, 'utf8')
const licenses = [
  '/fonts/jersey-10-LICENSE',
  '/fonts/permanent-marker-LICENSE',
  '/fonts/silkscreen-LICENSE',
].map(read)
for (const name of ['three', 'nipplejs']) {
  licenses.push(readFileSync('node_modules/' + name + '/LICENSE', 'utf8'))
}
let html = read('/index.html')
  .replace(
    /<script type="module" crossorigin src="(\/assets\/[^"]+.js)"><\/script>/g,
    (_, url) => '<script type="module">' + read(url).replace(/<\/script/gi, '<\\/script') + '</script>'
  )
  .replace(
    /<link rel="stylesheet" crossorigin href="(\/assets\/[^"]+.css)">/g,
    (_, url) => '<style>' + read(url) + '</style>'
  )
  .replace(/\/fonts\/[\w-]+\.woff2/g, (url) => data(url, 'font/woff2'))
  .replace(/\/island-fx\.mp3/g, (url)=>data(url,'audio/mpeg'))
  .replace(/\/game-(end|menu)\.mp3/g, (url) => data(url, 'audio/mpeg'))
  .replace(/\/(?:m[oc]|to)\.png/g, (url) => data(url, 'image/png'))
if (/(?:src|href)="\/|url\(\//.test(html)) throw new Error('Unexpected external asset in offline build')
html += '\n<!--\n' + licenses.join('\n\n').replaceAll('--', '- -') + '\n-->\n'
writeFileSync(root + '/Silverilla-Reloaded.html', html)
console.log('Standalone build saved to dist/Silverilla-Reloaded.html')
