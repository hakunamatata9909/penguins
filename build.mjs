import { build, transform } from 'esbuild'
import fs from 'node:fs/promises'
import subsetFont from 'subset-font'
import { meshPlugin } from './tools/pack.mjs'

const trial = process.argv.includes('--trial')
const dev = process.argv.includes('--dev')
const read = (p) => fs.readFile(p, 'utf8')
const dir = 'dist'
await fs.mkdir(dir, { recursive: true })
const jua = 'node_modules/@fontsource/jua',
  nunito = 'node_modules/@fontsource/nunito'
const base64 = (buf) => buf.toString('base64')
const [js, style, licenses] = await Promise.all([
  build({
    plugins: [meshPlugin],
    entryPoints: ['src/main.js'],
    bundle: true,
    write: false,
    format: 'iife',
    charset: 'utf8',
    legalComments: 'none',
    target: ['chrome100', 'safari16', 'firefox106'],
    minify: !dev,
    define: { __LAB__: String(dev), __TRIAL__: String(trial) },
    loader: { '.webp': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.glsl': 'text', '.svg': 'text' },
  }),
  read('src/style.css'),
  Promise.all(['node_modules/three', jua, nunito].map((p) => read(p + '/LICENSE'))),
])
const code = js.outputFiles[0].text.replaceAll(/<\/script/gi, '<\\/script')
const mark = 'data:image/svg+xml;base64,' + base64(await fs.readFile('assets/mark.svg'))
const slogan = '빙하를 깨우는 중'
const text = code + style + slogan + '펭귄은 뭉쳐야 산다 모든 아기를 데리고 집으로 돌아오세요'
const glyphs = [...new Set(text.match(/[\uac00-\ud7a3\u1100-\u11ff\u3130-\u318f]/g))].join('')
const kr = await subsetFont(await fs.readFile(jua + '/files/jua-korean-400-normal.woff2'), glyphs, {
  targetFormat: 'woff2',
})
const num = await fs.readFile(nunito + '/files/nunito-latin-900-normal.woff2')
const css = (await transform(style, { loader: 'css', minify: !dev, charset: 'utf8' })).code
const html = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">
<meta name="theme-color" content="#122747"><meta name="color-scheme" content="dark">
<title>펭귄은 뭉쳐야 산다</title>
<meta name="description" content="빨간 목도리의 엄마 펭귄과 함께 빙판을 미끄러져 아기들을 집으로 데려다주세요.">
<link rel="icon" type="image/svg+xml" href="${mark}">
<style>
@font-face{font-family:Jua;src:url(data:font/woff2;base64,${base64(kr)}) format('woff2');font-display:swap}
@font-face{font-family:Nuni;src:url(data:font/woff2;base64,${base64(num)}) format('woff2');font-weight:900;font-display:swap}
${css}
</style>
</head>
<body><main id="root" aria-label="펭귄은 뭉쳐야 산다"><canvas id="world" aria-label="아기 펭귄이 기다리는 빙판"></canvas><div id="ui"></div><div id="veil"></div><section id="load" role="status"><div class="loader" aria-hidden="true"><img src="${mark}" width="72" height="72" alt=""></div>${slogan}</section></main>
<script>${code}</script>
<script type="text/plain" id="third-party-notices">
${licenses.join('\n')}
</script>
</body></html>`
const size = Buffer.byteLength(html)
if (!dev && size > 4e6) throw Error('Size exceeds HTML budget: ' + size)
await fs.writeFile(dir + (trial ? '/trial.html' : dev ? '/dev.html' : '/index.html'), html)
console.log(
  trial ? 'playtest' : dev ? 'local test build' : 'offline release',
  size + ' bytes,',
  glyphs.length,
  'Korean glyphs',
)
