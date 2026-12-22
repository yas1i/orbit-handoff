import { readFileSync, writeFileSync } from 'node:fs'
const read = (file) => readFileSync(file, 'utf8')
const body = ['challenge.mjs', 'src/engine.mjs', 'src/ui.js']
  .map((f) => read(f).replace(/^export /gm, ''))
  .join('\n')
const code =
  "'use strict';\nconst rows=" +
  read('reference.json') +
  ';\nconst vendor=' +
  read('vendor-example.json') +
  ';\n' +
  body
writeFileSync(
  'index.html',
  read('src/shell.html').replace('/*APP*/', () => code.replace(/<\/script/gi, '<\\/script')),
)
