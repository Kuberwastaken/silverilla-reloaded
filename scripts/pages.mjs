import { copyFileSync, readFileSync, writeFileSync } from 'node:fs'

// Publish only the project-path build and the fully inlined download.
copyFileSync('dist/Silverilla-Reloaded.html', 'dist/pages/Silverilla-Reloaded.html')
const notices = ['three', 'nipplejs'].map((name) => readFileSync('node_modules/' + name + '/LICENSE', 'utf8'))
writeFileSync('dist/pages/THIRD-PARTY-NOTICES.txt', notices.join('\n\n'))
