import { build } from 'esbuild'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

// The exhibition's offline copy and the product site run the same demo.
// Pack its actual stylesheet, scripts and icons without modifying the source.
function timeglow(path) {
  const read = (name) => readFileSync(resolve(dirname(path), name.split('?')[0]), 'utf8')
  const icons = new Map()
  const icon = (name) => {
    if (!icons.has(name)) {
      const b = readFileSync(resolve(dirname(path), 'assets', name))
      icons.set(name, 'data:image/' + name.split('.').pop() + ';base64,' + b.toString('base64'))
    }
    return icons.get(name)
  }
  const scripts = []
  const doc = readFileSync(path, 'utf8')
    .replace(
      /<link rel="stylesheet" href="([^"]+)">/g,
      (_, href) =>
        '<style>' +
        read(href).replace(/assets\/cursor-arrow.png/g, () => icon('cursor-arrow.png')) +
        '</style>',
    )
    .replace(/<script defer src="([^"]+)"><\/script>/g, (_, src) => {
      scripts.push(read(src))
      return ''
    })
  for (const key of [
    'safe.webp',
    'warning.webp',
    'chrome.png',
    'wechat.png',
    'figma.png',
    'notion.png',
    'vscode.png',
    'timeglow.png',
  ])
    icon(key)
  // Resolve the demo's dynamic asset URLs as well as its literal image tags.
  const js = scripts
    .join('\n')
    .replace(/src="assets\/\$\{a.icon\}.png"/g, 'src="${art[a.icon+".png"]}"')
    .replace(
      /`assets\/\${warning\?'warning':'safe'\}.webp`/g,
      "art[warning?'warning.webp':'safe.webp']",
    )
    .replace(
      /src="assets\/([a-z]+\.(?:png|webp))(?:\?v=\w+)?"/g,
      (_, name) => 'src="${art["' + name + '"]}"',
    )
  if (js.includes('assets/')) throw new Error('Check Timeglow inline asset paths')
  return doc.replace(
    '</body>',
    () =>
      '<script>const art=' +
      JSON.stringify(Object.fromEntries(icons)) +
      ';\n' +
      js +
      '</script></body>',
  )
}

// Keep the existing self-contained Timeglow document, but fetch it when its
// chapter approaches. Version each independently of the rest of the site.
writeFileSync('timeglow-demo.html', timeglow('../../products/timeglow/demo.html'))
const assets = {
  repaste: '../embed-repaste.html',
  task: '../embed-wtd.html',
  timeglow: 'timeglow-demo.html',
  letter: 'art/letter.m4a',
}
for (const [key, file] of Object.entries(assets)) {
  const digest = createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 10)
  assets[key] = file + '?v=' + digest
}

await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  loader: { '.bin': 'binary', '.glsl': 'text' },
  outfile: 'atelier.js',
  target: 'es2020',
  minify: true,
  format: 'iife',
  legalComments: 'linked',
  define: { ATELIER_ASSETS: JSON.stringify(assets) },
})

await build({
  entryPoints: ['src/navigation.js'],
  outfile: 'navigation.js',
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2020',
})
