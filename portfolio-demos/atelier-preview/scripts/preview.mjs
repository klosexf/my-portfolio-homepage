// Local file preview. Keep the gallery linked to its original demos in this checkout.
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve, extname } from 'node:path'
import { pathToFileURL } from 'node:url'
const file = process.argv[2]
if (!file || extname(file) !== '.html' || resolve(file) === resolve('index.html'))
  throw new Error('请指定一个新的 HTML 文件名')
const text = (path) => readFileSync(path, 'utf8')
const types = { '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' }
const data = (path) =>
  'data:' + types[extname(path)] + ';base64,' + readFileSync(path).toString('base64')
const dir = pathToFileURL(process.cwd() + '/').href
const inline = (path) => '<script>' + text(path).replace(/<\/script/gi, '<\\/script') + '</script>'
const css = text('style.css').replace(/art\/[a-z0-9._-]+\.(woff2|svg)/gi, data)
// A stand-alone file cannot fetch adjacent documents under file://.
const offline = {
  repaste: text('../embed-repaste.html'),
  task: text('../embed-wtd.html'),
  timeglow: text('timeglow-demo.html'),
  letter: 'data:audio/mp4;base64,' + readFileSync('art/letter.m4a').toString('base64'),
}
const files = '<script>window.atelierFiles=' + JSON.stringify(offline).replace(/</g, '\\u003c') + '</script>'
const html = text('index.html')
  .replace('<html ', '<html data-source="' + dir + '" ')
  .replace(/<link rel="preload"[^>]+>/g, '')
  .replace(/<script defer[^>]*><\/script>/g, '')
  .replace(/<link rel="stylesheet" href="style\.css(?:\?[^"]*)?">/, () => '<style>' + css + '</style>')
  .replace(/art\/[a-z]+\.(jpg|svg)/g, data)
  .replace(/href="(\.\.\/\.\.\/[^"]+)"/g, (_, relative) => 'href="' + new URL(relative, dir).href + '"')
  .replace('</body>', () => files + inline('../gallery/products.js') + inline('navigation.js') + inline('atelier.js') + '</body>')
writeFileSync(file, html, { flag: 'wx' })
console.log(resolve(file))
