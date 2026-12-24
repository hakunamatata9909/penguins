import { WebGLRenderTarget } from 'three'
import { chapters, MAIN, PER_CHAPTER } from './levels.js'
import { pad } from './math.js'
import { icon } from './icons.js'

function panel(ctx, x, y, w, h, r, color) {
  ctx.beginPath()
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r)
  else ctx.rect(x, y, w, h)
  ctx.fillStyle = color
  ctx.fill()
}
function text(ctx, x, y, line, font, color, align = 'center', width = 890) {
  ctx.font = font
  ctx.textAlign = align
  ctx.fillStyle = color
  ctx.fillText(line, x, y, width)
}
function sparkle(ctx, x, y, r, color) {
  ctx.beginPath()
  ctx.moveTo(x, y - r)
  ctx.quadraticCurveTo(x, y, x + r * 0.8, y)
  ctx.quadraticCurveTo(x, y, x, y + r)
  ctx.quadraticCurveTo(x, y, x - r * 0.8, y)
  ctx.quadraticCurveTo(x, y, x, y - r)
  ctx.fillStyle = color
  ctx.fill()
}

// A commemorative print that can be understood without a link, a backend
// or account details. The date is the Seoul course key frozen at launch.
function raceCard(ctx, r) {
  const number = (n) => (n == null ? '—' : n.toLocaleString('ko-KR') + '점')
  panel(ctx, 64, 63, 284, 73, 36, '#10325deb')
  ctx.save()
  ctx.strokeStyle = '#96ffec'
  ctx.lineWidth = 5.7
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.arc(107, 99, 18, 0, 2 * Math.PI)
  ctx.moveTo(107, 87)
  ctx.lineTo(107, 100)
  ctx.lineTo(115, 105)
  ctx.stroke()
  ctx.restore()
  text(ctx, 141, 113, '오늘의 도전', '39px Jua', '#fff', 'left')
  panel(ctx, 681, 63, 254, 73, 36, '#10325deb')
  text(ctx, 808, 112, r.key.replaceAll('-', '.'), '900 34px Nuni,Jua', '#e1faff')
  const winner = r.score > 0 && r.best === r.score
  const mint = winner ? '#87ffe2' : '#abdeff'
  for (const [x, y, size] of [
    [125, 804, 26],
    [183, 767, 12],
    [827, 830, 17],
    [869, 771, 28],
    [122, 872, 9],
    [922, 856, 10],
  ])
    sparkle(ctx, x, y, size, mint)
  text(ctx, 500, 818, number(r.score), '900 106px Nuni,Jua', mint, 'center', 596)
  text(ctx, 500, 894, '아기 ' + r.kids + '마리  ·  ' + r.courses + '코스 완주', '44px Jua', '#f2fbff')
  panel(ctx, 64, 938, 872, 134, 35, '#6fbcff2b')
  ctx.fillStyle = '#8dc4fa70'
  ctx.fillRect(499, 965, 2, 78)
  for (let [x, label, value] of [
    [282, '첫 기록', r.first],
    [718, '오늘 최고', r.best],
  ]) {
    text(ctx, x, 984, label, '30px Jua', '#afcff3')
    text(ctx, x, 1042, number(value), '900 45px Nuni,Jua', '#ffffff', 'center', 391)
  }
  text(ctx, 65, 1152, '펭귄은 뭉쳐야 산다', '40px Jua', '#fff', 'left')
  text(ctx, 935, 1152, '02:30', '900 38px Nuni,Jua', '#abdcff', 'right')
}

const papers = [
  ['#d3edff', '#fbfdff', '#133d66', '#356787'],
  ['#dcebfd', '#f7fbff', '#203c71', '#455e9c'],
  ['#273e7a', '#121f46', '#fafcff', '#96e7ff'],
  ['#d2f5f5', '#f7ffff', '#0f4354', '#2c7776'],
  ['#dddbff', '#faf9ff', '#473272', '#63528e'],
  ['#cfedfc', '#f7fcff', '#113760', '#397190'],
  ['#483471', '#141942', '#fffaff', '#adbfff'],
]
function souvenirCard(ctx, p) {
  const [, , ink, accent] = papers[p.id]
  // A postmark over the sky leaves both the family and their reflections clear.
  ctx.save()
  ctx.translate(152, 151)
  ctx.rotate(-0.178)
  ctx.strokeStyle = '#fff'
  ctx.fillStyle = '#132f6299'
  ctx.lineWidth = 3
  for (let r of [87, 77]) {
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    if (r === 87) ctx.fill()
    ctx.stroke()
  }
  text(ctx, 0, -21, p.chapter ? '빙하 엽서' : p.full ? '모든 별' : '첫 여행', '25px Jua', '#f6fcff')
  text(ctx, 0, 35, p.chapter ? '0' + (1 + p.id) : p.full ? '75' : '15', '900 57px Nuni,Jua', '#fff')
  for (const sign of [-1, 1]) sparkle(ctx, sign * 51, 13, 10, '#ddfbff')
  ctx.restore()
  const span = Math.min(373, 71 + p.title.length * 34)
  for (const side of [-1, 1]) {
    sparkle(ctx, 500 + side * span, 933, 20, accent)
    sparkle(ctx, 500 + side * (span + 22), 916, 8, accent)
  }
  text(ctx, 500, 958, p.title, '68px Jua', ink, 'center', 686)
  text(ctx, 500, 1029, p.line, '37px Jua', accent, 'center', 915)
  footer(ctx, ink, accent, '아기 ' + p.kids + '마리   ·   별 ' + p.stars + '개')
}
function footer(ctx, ink, accent, record) {
  ctx.save()
  ctx.setLineDash([6, 10])
  ctx.lineCap = 'round'
  ctx.strokeStyle = accent
  ctx.globalAlpha = 0.421
  ctx.lineWidth = 2.79
  ctx.beginPath()
  ctx.moveTo(58, 1087)
  ctx.lineTo(942, 1087)
  ctx.stroke()
  ctx.restore()
  text(ctx, 59, 1156, '펭귄은 뭉쳐야 산다', '38px Jua', ink, 'left')
  text(ctx, 941, 1156, record, '900 35px Nuni,Jua', accent, 'right')
}

// Draw the three accomplishments of this run only, in the same order as
// the result sheet. A filled star is distinguishable even in grayscale.
function seal(ctx, x, y, r, won, tilt, ink) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(tilt)
  ctx.lineJoin = 'round'
  ctx.lineWidth = 8
  ctx.strokeStyle = won ? '#eb7728' : ink
  ctx.fillStyle = won ? '#ffdd7e' : '#c0daed'
  if (!won) ctx.globalAlpha = 0.42
  const points = Array.from({ length: 10 }, (_, i) => {
    const angle = 0.2 * Math.PI * i - Math.PI * 0.5
    const d = r * (i % 2 ? 0.588 : 1)
    return [d * Math.cos(angle), d * Math.sin(angle)]
  })
  ctx.beginPath()
  for (let [x, y] of points) ctx.lineTo(x, y)
  ctx.closePath()
  ctx.stroke()
  ctx.fill()
  if (won) {
    ctx.scale(0.85, 0.85)
    ctx.lineWidth = 3
    ctx.strokeStyle = '#fff8e5'
    ctx.beginPath()
    for (let [x, y] of points) ctx.lineTo(x, y)
    ctx.closePath()
    ctx.stroke()
  }
  ctx.restore()
}
function rescueCard(ctx, item) {
  const [, , ink, accent] = papers[item.id]
  const { L, bits, move, best } = item
  const stage = L.id >= MAIN ? 'EX ' + pad(L.id - MAIN + 1) : 'STAGE ' + pad(L.id + 1)
  text(ctx, 500, 785, chapters[item.id].name + '  ·  ' + stage, '900 34px Nuni,Jua', accent)
  text(ctx, 500, 856, L.name, '68px Jua', ink)
  for (let i = 0; i < 3; i++) {
    seal(
      ctx,
      500 + (i - 1) * 114,
      i === 1 ? 937 : 951,
      i === 1 ? 56 : 42,
      !!(bits & (1 << i)),
      (i - 1) * 0.134,
      accent,
    )
  }
  text(
    ctx,
    500,
    1046,
    '아기 ' + L.kids.length + '마리 구조   ·   ' + move + '번 만에 도착',
    '900 39px Nuni,Jua',
    ink,
  )
  footer(ctx, ink, accent, '최단 기록  ' + best + '회')
}

// The camera and render target belong to the photograph only. The screen
// keeps its own aspect ratio and never flickers through a temporary resize.
function portrait(app, width, height, rescue) {
  width = Math.round(width)
  height = Math.round(height)
  const view = app.view,
    world = app.world,
    r = world.renderer
  const ratio = world.aspect
  const resolution = world.shared.resolution.value
  const oldRes = resolution.clone()
  const particles = view.fx.particles.obj
  const visible = particles.visible
  // Render the print with its own reflection, independent of screen aspect
  // and economy mode. The small, temporary buffers are released right away.
  const savedMirror = world.mirror,
    savedLight = world.shadowMap
  const reflect = world.shared.reflectionOn.value
  const mirror = new WebGLRenderTarget(Math.ceil(width / 2), Math.ceil(height / 2))
  const light = savedLight.width === 768 ? savedLight : new WebGLRenderTarget(768, 768)
  const output = new WebGLRenderTarget(width, height, { depthBuffer: true, samples: 2 })
  const raw = new Uint8Array(width * height * 4)
  try {
    // Keep the family facing the lens, without burst effects over their faces.
    world.camera.aspect = world.aspect = width / height
    resolution.set(width, height)
    particles.visible = false
    world.mirror = mirror
    world.shadowMap = light
    world.shared.mirror.value = mirror.texture
    world.shared.shadow.value = light.texture
    world.shared.reflectionOn.value = 1
    if (rescue) {
      // Photograph the actual finishing group, in their current outfits.
      // Recenter the optical axis without moving anyone to a different set.
      const halfWidth = 2.272 + app.L.kids.length * 0.139
      const d = world.camera.position.distanceTo(world.target)
      const fov = (360 / Math.PI) * Math.atan(halfWidth / (d * world.aspect))
      world.look(world.target, world.camera.position, fov, 0.5, 0.51)
      for (const b of view.birds) b.u.gaze.value.z = 1
    } else view.frameHome(0.348, false, true)
    world.render(rescue ? view.clock : 0.348, output)
    r.readRenderTargetPixels(output, 0, 0, width, height, raw)
  } finally {
    r.setRenderTarget(null)
    world.mirror = savedMirror
    world.shadowMap = savedLight
    world.shared.mirror.value = savedMirror.texture
    world.shared.shadow.value = savedLight.texture
    world.shared.reflectionOn.value = reflect
    mirror.dispose()
    if (light !== savedLight) light.dispose()
    output.dispose()
    world.camera.aspect = world.aspect = ratio
    resolution.copy(oldRes)
    particles.visible = visible
    view.tick(0)
    view.draw()
  }
  const image = document.createElement('canvas')
  image.width = width
  image.height = height
  const ctx = image.getContext('2d')
  ctx.putImageData(new ImageData(new Uint8ClampedArray(raw.buffer), width, height), 0, 0)
  return image
}

// Sandboxed game portals may prohibit automatic downloads. In that case
// keep a real, accessible image on screen and give the player a close button.
function showPrint(link, url) {
  document.querySelector('dialog.print-view')?.close()
  const box = document.createElement('dialog')
  box.className = 'print-view'
  box.setAttribute('aria-label', '기념사진 미리 보기')
  const photo = document.createElement('img')
  photo.src = url
  photo.alt = '펭귄은 뭉쳐야 산다 기념사진'
  const controls = document.createElement('div')
  const help = document.createElement('p')
  help.textContent = '저장이 안 되면 사진을 길게 누르거나 마우스 오른쪽 버튼으로 눌러 봐.'
  const exit = document.createElement('button')
  exit.className = 'btn milk'
  exit.textContent = '닫기'
  exit.addEventListener('click', () => box.close())
  link.className = 'btn coral'
  link.innerHTML = icon('save') + 'PNG 저장'
  controls.append(help, link, exit)
  box.append(photo, controls)
  box.addEventListener('keydown', (e) => e.stopPropagation())
  box.addEventListener('click', (e) => {
    if (e.target === box) box.close()
  })
  box.addEventListener(
    'close',
    () => {
      box.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1100)
    },
    { once: true },
  )
  document.body.append(box)
  box.showModal()
}
export function postcard(app) {
  const r = app.daily
  const rescue = app.page === 'play' && app.popup === 'result' && app.state.done && !r
  const item = rescue
    ? {
        id: Math.floor(app.L.id / PER_CHAPTER),
        L: app.L,
        open: true,
        bits: app.award.bits,
        best: app.data.best[app.L.id],
        move: app.state.move,
        file: 'penguins-rescue-' + pad(app.L.id + 1),
      }
    : app.picture
  if (!r && !item?.open) return
  const c = document.createElement('canvas')
  c.width = 1000
  c.height = 1200
  const ctx = c.getContext('2d')
  const b = 936,
    h = r ? 660 : rescue ? 690 : 826,
    x = 32,
    y = 32
  const paper = ctx.createLinearGradient(0, 0, 0, 1200)
  paper.addColorStop(0, r ? '#115073' : papers[item.id][0])
  if (r) paper.addColorStop(0.68, '#143969')
  paper.addColorStop(1, r ? '#11284f' : papers[item.id][1])
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, 1000, 1200)
  ctx.save()
  ctx.beginPath()
  if (ctx.roundRect) ctx.roundRect(x, y, b, h, 40)
  else ctx.rect(x, y, b, h)
  ctx.clip()
  let photo
  try {
    photo = portrait(app, b * 1.5, h * 1.5, rescue)
  } catch (error) {
    if (__LAB__) console.warn('Card portrait fallback', error)
    // Some embedded WebGL contexts restrict offscreen multisampling.
    app.view.draw()
    const canvas = app.world.canvas
    const k = Math.max(b / canvas.width, h / canvas.height)
    ctx.drawImage(
      canvas,
      x + (b - canvas.width * k) / 2,
      y + (h - canvas.height * k) / 2,
      canvas.width * k,
      canvas.height * k,
    )
  }
  if (photo) {
    ctx.translate(x, y + h)
    ctx.scale(1, -1)
    ctx.drawImage(photo, 0, 0, b, h)
  }
  ctx.restore()
  if (r) raceCard(ctx, r)
  else if (rescue) rescueCard(ctx, item)
  else souvenirCard(ctx, item)
  c.toBlob((blob) => {
    if (!blob) return app.ui.notice('사진을 만들지 못했어. 다시 시도해 줘.')
    const u = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.download = r ? 'penguins-' + r.key + '-' + r.score + '.png' : item.file + '.png'
    link.href = u
    if (
      window.self !== window.top &&
      typeof HTMLDialogElement !== 'undefined' &&
      HTMLDialogElement.prototype.showModal
    ) {
      showPrint(link, u)
      return
    }
    document.body.append(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(u), 45000)
  })
}
