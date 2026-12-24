import { title } from './title.js'
import { hintDelta, pivot, hintFeedback } from './input.js'
import { adviceText, openingTip } from './advice.js'
import { task, remaining, liveTask, shortTask, credit } from './objectives.js'
import { icon, starsHTML } from './icons.js'
import { attemptLimit, levels, chapters, MAIN, PER_CHAPTER, dateKey } from './levels.js'
import {
  total,
  runFor,
  scarfStars,
  scarves,
  allDone,
  bestNext,
  unlocked,
  finished,
  rescued,
  countStars,
} from './store.js'
import { scarfColors } from './birds.js'
import { clockString, pad } from './math.js'
import { shotPoints, frozen } from './physics.js'
import { photoFor } from './album.js'

const iceAction = { fish: '물고기를 챙겨 봐.', jets: '바람을 타 봐.', gates: '빛의 문을 지나 봐.' }
function iceKey({ need }) {
  return `<div class="ice-key ${need}" hidden>${icon(need)}<b></b>${icon('ok')}</div>`
}

function attempts(a) {
  return `<span>${a.attemptsLeft === 1 ? '마지막 도전' : '남은 도전'}</span><b>${a.attemptsLeft}<small> / ${attemptLimit(a.L)}</small></b>`
}
const attemptLine = (a) =>
  `<div class="attempt-line ${a.attemptsLeft === 1 ? 'last' : ''}">${attempts(a)}</div>`
const payButton = (cmd, symbol, text) =>
  btn(
    cmd,
    icon(symbol) + '<span class="try-cost" aria-hidden="true">도전 −1</span>',
    'circle milk spend',
    text,
  )
const goalTitles = (L) => [L.kids.length + '마리와 집으로', '물고기와 함께 도착', task(L)]
const chickCounter = (L) =>
  icon('chick') + '<b id="kids">0/' + L.kids.length + '</b><b id="joining" hidden></b>'
function missionBar(L, mask) {
  const labels = goalTitles(L)
  const narrow = [labels[0], '물고기와 도착', shortTask(L)]
  const status = [
    chickCounter(L),
    icon('fish') + '<span id="fishInfo"></span>',
    '<span id="objective"></span>',
  ]
  return (
    '<div class="missions" role="group" aria-label="이번 코스 별 조건">' +
    labels
      .map(
        (label, i) =>
          `<div class="mission${mask & (1 << i) ? ' collected' : ''}" title="${label}${mask & (1 << i) ? ' · 이미 획득한 별' : ''}">
      <div class="mission-name">${icon('targetStar')}<span class="long-title">${label}</span><span class="short-title">${narrow[i]}</span></div>
      <div class="mission-info"${i === 1 ? ' id="fish"' : ''}>${status[i]}${icon('ok', 'result-check')}</div>
    </div>`,
      )
      .join('') +
    '</div>'
  )
}
const maxStars = levels.length * 3
const points = (n) => (n == null ? '—' : n.toLocaleString('ko-KR') + '점')
const scores = (first, best) => `<div class="daily-records">
  <div><small>첫 기록</small><b>${points(first)}</b></div>
  <div><small>오늘 최고</small><b>${points(best)}</b></div>
</div>`
const btn = (cmd, label, c = 'milk', text = '', off = false) =>
  `<button class="btn ${c}" data-act="${cmd}" aria-label="${text || label.replace(/<[^>]*>/g, '')}" ${off ? 'disabled' : ''}>${label}</button>`
const round = (cmd, symbol, title, off = false, c = '') =>
  btn(cmd, icon(symbol), 'circle milk ' + c, title, off)
const pill = (i, text, extra = '') =>
  '<div class="meter ' + extra + '">' + icon(i) + '<b>' + text + '</b></div>'
const bad = (name, cond) => name + (cond ? ' done' : '')
const elapsed = (t) =>
  t == null ? '—' : (t >= 3600 ? Math.floor(t / 3600) + ':' : '') + clockString(Math.floor(t % 3600))
const goalList = (L, mask, earned) =>
  goalTitles(L)
    .map((text, i) => {
      let won = (mask & (1 << i)) !== 0
      let symbol = won
        ? earned != null && !(earned & (1 << i))
          ? '<small>이전에 획득</small>'
          : icon('ok')
        : earned == null
          ? ''
          : '<small>다음 기회에</small>'
      return (
        '<div class="' +
        (won ? 'lit' : '') +
        '">' +
        icon(won ? 'star' : 'targetStar') +
        '<span>' +
        text +
        '</span>' +
        symbol +
        '</div>'
      )
    })
    .join('')
const screen = (tag, content, cls = '') =>
  '<div class="screen ' + cls + '" data-page="' + tag + '">' + content + '</div>'
const heading = (text, tag = '', help = '') =>
  `<div class="panel-title">${tag ? '<div class="overline">' + tag + '</div>' : ''}<h2>${text}</h2>${help ? '<p>' + help + '</p>' : ''}</div>`
const modal = (body, cls = '', close = 'back') =>
  `<div class="shade${cls === 'success' ? ' winning' : ''}">${close ? '<div class="dimmer" data-act="' + close + '"></div>' : ''}<section class="panel ${cls}" role="dialog" aria-modal="true">${close ? round(close, 'close', '닫기', false, 'exit') : ''}${body}</section></div>`
const wishes = ['첫 발자국', '겨울 소풍', '따뜻한 집', '다시 만난 우리', '함께라서 용감해']
export class UI {
  constructor(app) {
    this.a = app
    this.el = document.getElementById('ui')
    this.body = document.createElement('div')
    this.dialog = document.createElement('div')
    this.toast = document.createElement('div')
    this.toast.className = 'toast'
    this.toast.role = 'status'
    this.toast.ariaLive = 'polite'
    this.el.append(this.body, this.dialog, this.toast)
    this.el.addEventListener('click', (e) => {
      const target = e.target.closest('[data-act]')
      if (!target || target.disabled) return
      if (target.matches('button') && e.detail) target.blur()
      this.a.handle(target.dataset.act)
    })
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab' || !this.dialog.childNodes.length) return
      const buttons = this.dialog.querySelectorAll('button:not(:disabled)')
      const [first, last] = [buttons[0], buttons[buttons.length - 1]]
      if (
        !this.dialog.contains(document.activeElement) ||
        (!e.shiftKey && document.activeElement === last) ||
        (e.shiftKey && document.activeElement === first)
      ) {
        e.preventDefault()
        ;(e.shiftKey ? last : first)?.focus()
      }
    })
  }
  notice(text, duration = 1900) {
    clearTimeout(this.deadline)
    this.toast.textContent = text
    this.toast.classList.add('show')
    this.deadline = setTimeout(() => this.toast.classList.remove('show'), duration)
  }
  panel(content = '') {
    this.body.inert = !!content
    this.dialog.innerHTML = content
  }
  home() {
    const d = this.a.data,
      id = bestNext(d),
      done = finished(d),
      first = !d.clears.some(Boolean) && !d.resume
    let start = first ? '모험 시작' : allDone(d) ? '다시 미끄러지기' : '이어하기'
    let tag =
      (d.resume?.moves.length && id === d.resume.id ? '계속 · ' : '') +
      (id >= MAIN
        ? chapters[Math.floor(id / PER_CHAPTER)].name + ' ' + pad((id % PER_CHAPTER) + 1)
        : 'STAGE ' + pad(id + 1))
    this.body.innerHTML = screen(
      'home',
      `
            <div class="top home-top"><button data-act="stats" class="pair stats-btn" aria-label="내 기록 보기">${pill('star', total(d) + ' <small>/ ' + maxStars + '</small>')}${rescued(d) ? pill('chick', rescued(d), 'rescues') : ''}</button>
            <div class="row">${round('options', 'gear', '설정')}</div></div>
            ${title()}
            <div class="home-cta">
              ${btn('start', icon('play') + '<span>' + start + '</span>' + (!first && !allDone(d) ? '<em>' + tag + '</em>' : ''), 'coral major', start)}
              <div class="home-links">
              ${btn('map', icon('map') + '빙하 지도', 'milk minor')}
              ${btn('daily', icon('clock') + '오늘의 도전', 'milk minor daily-btn')}
              ${btn('wardrobe', icon('scarf') + '목도리', 'milk minor')}
              </div>
            </div>
            ${!this.a.save.available ? '<div class="nosave">이 환경에서는 진행 기록이 창을 닫으면 사라져요.</div>' : ''}
            `,
      done ? 'twilight' : '',
    )
    this.panel()
  }
  level() {
    const a = this.a,
      d = a.data,
      L = a.L,
      daily = a.daily
    let theme = L.theme
    const badge = daily
      ? `<b class="ticker" id="time">${clockString(Math.ceil(daily.left))}</b>`
      : '<b>' + (L.id >= MAIN ? 'EX ' + pad(L.id - MAIN + 1) : 'STAGE ' + pad(L.id + 1)) + '</b>'
    this.body.innerHTML = screen(
      'play',
      `
           <div class="top game-top">
             ${daily ? '<div class="pair"><div class="meter kid-meter">' + chickCounter(L) + '</div></div>' : ''}
             <button class="stage-plate" data-act="pause" aria-label="${daily ? '도전 잠시 멈추기' : '코스 목표 확인'}">${badge}<span>${daily ? '<span id="score">0</span>점' : L.name}</span></button>
             ${daily ? '' : missionBar(L, d.clears[L.id])}
             <div class="pair">${daily ? '<div class="meter fish-meter" id="fish">' + icon('fish') + '</div>' : '<div id="attempts" class="attempt-counter" role="status" aria-atomic="true"></div>'}${round('pause', 'pause', '일시정지')}</div>
           </div>
           <div class="goal-note" id="note"></div>
           <div class="goal-note guide-strip" id="helper" hidden>${icon('undoArrow')}<span></span></div>
           <button class="goal-note help-reset" data-act="showhint" id="reroute" hidden>${icon('reset')}처음부터 길 안내받기</button>
           <div class="finger-guide" id="ghost" hidden><div class="ghost-hand">${icon('glove')}</div></div>
           ${L.ice.map(iceKey).join('')}
           <div class="sleep-bubble" id="sleep" aria-label="잠든 아기" hidden>${icon('sleep')}</div>
           <div class="tutorial" id="tutorial" aria-hidden="true">${icon('glove')}</div>
           <div class="pull-origin" id="anchor" hidden aria-hidden="true"></div>
           <div class="game-controls">
             <div class="pair">${daily ? round('reset', 'reset', '처음부터 다시') : payButton('reset', 'reset', '처음부터 다시') + payButton('undo', 'undo', '한 수 되돌리기')}</div>
             <div class="pips" id="pips"><div class="shot-track" aria-hidden="true"><i></i><i></i><i></i></div><div class="shot-caption">${icon('flight')}<span>남은 발사</span><b id="shots"></b></div><span id="power" hidden></span></div>
             <div class="pair right">${daily ? round('skip', 'next', '다음 빙하로') : round('hint', 'bulb', '길잡이')}</div>
           </div>
       `,
      (theme === 2 ? 'twilight ' : '') + (daily ? 'racing' : ''),
    )
    this.panel()
    this.get = (id) => document.getElementById(id)
    this.parts = Object.fromEntries(
      [
        'tutorial',
        'anchor',
        'kids',
        'joining',
        'attempts',
        'shots',
        'power',
        'fishInfo',
        'fish',
        'pips',
        'time',
        'score',
        'note',
        'sleep',
        'objective',
        'helper',
        'ghost',
        'reroute',
      ].map((id) => [id, this.get(id)]),
    )
    this.parts.missions = Array.from(this.body.querySelectorAll('.mission'))
    this.parts.ice = Array.from(this.body.querySelectorAll('.ice-key'))
    this.parts.bulb = this.body.querySelector('[data-act=hint]')
    this.parts.reset = this.body.querySelector('[data-act=reset]')
    this.parts.undo = this.body.querySelector('[data-act=undo]')
    this.parts.skip = this.body.querySelector('[data-act=skip]')
    this.last = {}
    this.hud()
  }
  // The glove's actual animation also drives the pouch on the first ice sheet.
  demoPull() {
    const hand = this.parts?.tutorial
    if (!hand || hand.hidden || !hand.isConnected) return null
    const r = hand.getBoundingClientRect()
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
  }
  updateMissions(L, s, preview) {
    const el = this.parts,
      rows = el.missions
    const third = liveTask(L, s)
    const now = this.a.state
    const prior = preview ? liveTask(L, now) : third
    const expected = preview && s.done
    const fishText = s.fish ? (preview && !now.fish ? '확보 예상' : '확보 완료') : '찾는 중'
    const thirdText = third.missed
      ? preview && !prior.missed
        ? s.walls > now.walls && third.avoidBounce
          ? '반사 예정'
          : '미달성 예상'
        : '조건 미달'
      : third.ready
        ? preview && !prior.ready
          ? '달성 예상'
          : '조건 달성'
        : third.detail
    const modes = [
      s.done ? 'met' : s.kids.length === L.kids.length ? 'ready' : '',
      s.fish ? 'met' : '',
      third.missed ? 'miss' : third.ready ? 'met' : '',
    ]
    if (preview) {
      if (expected) modes[0] = 'forecast'
      else if (s.kids.length > now.kids.length) modes[0] = 'ready'
      if (s.fish && (!now.fish || s.done)) modes[1] = 'forecast'
      if (third.ready && (!prior.ready || s.done)) modes[2] = 'forecast'
    }
    rows.forEach((row, i) => {
      if (row.dataset.mode !== modes[i]) row.dataset.mode = modes[i]
    })
    const text = expected && s.fish ? '도착 예상' : fishText
    if (el.fishInfo.textContent !== text) el.fishInfo.textContent = text
    if (el.objective.textContent !== thirdText) el.objective.textContent = thirdText
  }
  hud(force) {
    const a = this.a,
      L = a.L,
      daily = a.daily,
      el = this.parts,
      d = a.data
    const cursor = !a.input.keyboard && a.canAim()
    const origin = a.input.origin
    if (origin !== this.last.origin) {
      this.last.origin = origin
      if (origin) {
        el.anchor.style.left = origin.x + 'px'
        el.anchor.style.top = origin.y + 'px'
      }
    }
    el.anchor.hidden = !(origin && a.input.drag?.active && !a.preview)
    el.anchor.classList.toggle('cancel', !!(a.input.drag?.active && !a.preview))
    if (cursor !== this.last.cursor) {
      this.last.cursor = cursor
      a.world.canvas.classList.toggle('pointing', cursor)
    }
    let state = a.state,
      kids = state.kids.length,
      jets = state.jets,
      gates = state.gates,
      fish = state.fish,
      awake = state.awake
    let moves = state.move + (a.shot ? 1 : 0)
    if (a.shot)
      for (let i = 0; i < a.eventIndex; i++) {
        if (a.shot.events[i].type === 'jet') jets++
        if (a.shot.events[i].type === 'out') gates++
        if (a.shot.events[i].type === 'kid') kids++
        if (a.shot.events[i].type === 'fish') fish = true
        if (a.shot.events[i].type === 'wake') awake = true
      }
    for (const [n, rule] of L.ice.entries()) {
      const tag = el.ice[n]
      const left = rule.count - Number(rule.need === 'fish' ? fish : rule.need === 'jets' ? jets : gates)
      tag.hidden = left <= 0
      if (tag.hidden) continue
      const k = L.kids[rule.i],
        pos = a.world.sample(k.x, k.z, 1.38)
      tag.style.transform = 'translate(' + pos.x + 'px,' + pos.y + 'px) translate(-50%,-95%)'
      const text = rule.count > 1 ? String(left) : ''
      if (tag.children[1].textContent !== text) tag.children[1].textContent = text
      const ready = !!a.preview && !frozen(rule, a.preview.after)
      tag.classList.toggle('ready', ready)
      const label = ready ? '얼음이 녹을 예정' : iceAction[rule.need] + ' ' + left + '회 남음'
      if (tag.getAttribute('aria-label') !== label) tag.setAttribute('aria-label', label)
    }
    if (L.sleep >= 0) {
      const k = L.kids[L.sleep],
        pos = a.world.sample(k.x, k.z, 1.18)
      el.sleep.hidden = awake
      el.sleep.style.transform = 'translate(' + pos.x + 'px,' + pos.y + 'px)'
    }
    if (this.last.done !== state.done) {
      this.last.done = state.done
      this.body.firstElementChild?.classList.toggle('arrived', state.done && !daily)
    }
    const count = kids + '/' + L.kids.length
    if (count !== this.last.kids) {
      el.kids.textContent = count
      if (d.motion && this.last.kids && a.shot)
        el.kids.animate?.([{ transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 290 })
      this.last.kids = count
    }
    const together = !!(a.shot && kids > state.kids.length && a.shotTime < a.shot.t)
    if (together !== this.last.together) {
      this.last.together = together
      el.kids.parentElement.classList.toggle('together', together)
    }
    if (fish !== this.last.fish) {
      this.last.fish = fish
      el.fish.classList.toggle('caught', fish)
    }
    const next = a.preview?.after
    const joining = next ? next.kids.length - state.kids.length : 0
    if (this.last.joining !== joining) {
      el.joining.hidden = !joining
      el.joining.textContent = joining ? '+' + joining : ''
      this.last.joining = joining
    }
    el.fish.classList.toggle('nearby', !!next?.fish && !fish)
    if (moves !== this.last.moves) {
      this.last.moves = moves
      el.shots.innerHTML = Math.max(0, L.max - moves) + '<small> / ' + L.max + '</small>'
      el.pips.classList.toggle('last-shot', moves === L.max - 1)
      el.pips.dataset.left = String(Math.max(0, L.max - moves))
      ;[...el.pips.firstElementChild.children].forEach((p, i) => p.classList.toggle('used', i >= 3 - moves))
    }
    if (el.attempts) {
      if (this.last.attempts !== a.attemptsLeft) {
        el.attempts.innerHTML = attempts(a)
        el.attempts.classList.toggle('last', a.attemptsLeft === 1)
        el.attempts.dataset.left = String(a.attemptsLeft)
        this.last.attempts = a.attemptsLeft
      }
      const active = a.midAttempt && !a.shot
      const last = a.attemptsLeft === 1
      const price = active && !last
      for (const control of [el.reset, el.undo]) {
        const undo = control === el.undo
        const action = undo ? '한 수 되돌리기' : '처음부터 다시'
        const name = price
          ? action + ' · 도전 1회 사용'
          : active && last
            ? undo
              ? '마지막 도전에는 되돌리기 불가'
              : '마지막 도전 끝내기'
            : action
        if (control.title !== name) {
          control.title = name
          control.setAttribute('aria-label', name)
          control.classList.toggle('costs', price)
        }
        control.disabled =
          !!a.shot || state.done || !a.attemptsLeft || state.move === L.max || (undo && (!state.move || last))
      }
    }
    if (el.skip) el.skip.disabled = !!a.shot || state.done
    // Use just the physics trail on the ice. The finger can start anywhere.
    const power = a.preview ? Math.round(100 * a.preview.aim.power) : null
    const recall = a.guided ? null : a.recall
    if (this.last.recall !== recall) {
      el.pips.classList.toggle('comparing', !!recall)
      if (recall) el.pips.style.setProperty('--last', Math.round(recall.path.aim.power * 100) + '%')
      this.last.recall = recall
    }
    if (power !== this.last.power) {
      el.pips.classList.toggle('aiming', power !== null)
      el.pips.classList.toggle('charged', power === 100)
      el.pips.style.setProperty('--power', (power ?? 0) + '%')
      el.power.hidden = power === null
      el.power.textContent = power === null ? '' : '세기 ' + power + '%'
      this.last.power = power
    }
    const tutor =
      L.id === 0 &&
      !state.move &&
      !a.shot &&
      !a.preview &&
      !a.hints &&
      !a.input?.origin &&
      !daily &&
      !d.clears[0] &&
      !recall
    el.tutorial.hidden = !tutor
    if (tutor) {
      const pos = pivot(a.world, state)
      const delta = hintDelta(a.world, state, { angle: 0, power: 0.66 })
      el.tutorial.style.setProperty('--dx', delta.x + 'px')
      el.tutorial.style.setProperty('--dy', delta.y + 'px')
      el.tutorial.style.left = pos.x + 'px'
      el.tutorial.style.top = pos.y + 'px'
    }
    let note = '',
      forecast = 0
    const help = a.hints?.[0],
      matched = !!help && help === a.preview
    if (el.bulb) {
      el.bulb.setAttribute('aria-pressed', String(a.guided))
      el.bulb.disabled = !!a.shot || state.done
    }
    el.reroute.hidden = !(a.guided && !help && !a.shot && !a.preview && !state.done && state.move < L.max)
    if (!el.reroute.hidden && this.last.backGuide !== a.backGuide) {
      this.last.backGuide = a.backGuide
      const last = a.midAttempt && a.attemptsLeft === 1
      el.reroute.dataset.act = last ? 'reset' : a.backGuide ? 'undo' : 'showhint'
      el.reroute.innerHTML = last
        ? '길을 못 찾았어. 도전을 끝낼까?'
        : (a.backGuide ? icon('undo') + '한 수 되돌려 길 찾기' : icon('reset') + '처음부터 길 안내받기') +
          (a.midAttempt ? ' · 도전 −1' : '')
    }
    el.helper.hidden = !help
    el.ghost.hidden = !help || !!a.preview || !!origin
    if (help) {
      const delta = hintDelta(a.world, state, help.aim)
      const angle = Math.atan2(delta.y, delta.x)
      let percent = Math.round(help.aim.power * 100)
      const label = matched
        ? a.input.keyboard
          ? '딱 맞았어! Space로 출발!'
          : '딱 맞았어! 지금 놓아 봐.'
        : a.input.keyboard
          ? '← → 방향  ·  ↑ ↓ 세기  ·  목표 ' + percent + '%'
          : a.preview
            ? hintFeedback(a.world, state, help.aim, a.intent ?? a.preview.aim)
            : state.move + 1 + '번째 당기기  ·  세기 ' + percent + '%'
      if (el.helper.lastElementChild.textContent !== label) el.helper.lastElementChild.textContent = label
      el.helper.firstElementChild.style.transform = 'rotate(' + (angle + Math.PI * 0.5) + 'rad)'
      el.helper.classList.toggle('matched', matched)
      const stable = a.view.since > 0.59
      if (
        !a.preview &&
        (!stable ||
          this.last.ghost !== help ||
          this.last.width !== a.world.width ||
          this.last.height !== a.world.height)
      ) {
        const origin = pivot(a.world, state)
        el.ghost.style.setProperty('--gx', delta.x + 'px')
        el.ghost.style.setProperty('--gy', delta.y + 'px')
        el.ghost.style.left = origin.x + 'px'
        el.ghost.style.top = origin.y + 'px'
        this.last.ghost = stable ? help : null
        this.last.width = a.world.width
        this.last.height = a.world.height
      }
    } else if (!el.reroute.hidden) {
      note = ''
    } else if (a.preview) {
      const p = a.preview
      const blocked = p.events.find((e) => e.type === 'bounce' && e.i >= 0)
      const melts = p.events.filter((e) => e.type === 'thaw')
      if (p.fail) note = '얼음 구멍을 조심해!'
      else if (p.done && daily)
        note = '이대로 도착하면 +' + shotPoints(L, p.after).toLocaleString('ko-KR') + '점!'
      else if (p.done) {
        forecast = credit(L, p.after)
        note =
          L.id === 0 && !d.clears[0] && p.arc > p.soloArc + 0.07 ? '힘을 모아 집까지!' : '이대로 놓으면 도착!'
      } else if (p.events.some((e) => e.type === 'wake') && !p.after.kids.includes(L.sleep))
        note = '잠에서 깰 거야! 한 번 더 만나 줘.'
      else if (!daily && p.after.move === L.max) {
        const missing = L.kids.length - p.after.kids.length
        note = missing ? '마지막 기회! 아기 ' + missing + '마리가 남아.' : '마지막 기회! 이글루를 겨냥해 봐.'
      } else if (melts.length && !d.clears[L.id])
        note = melts.some((e) => p.after.kids.includes(e.i))
          ? '얼음을 녹이고 바로 구할 수 있어!'
          : '체크 표시가 뜬 얼음이 녹아!'
      else if (blocked) note = '얼음에 튕겨! ' + iceAction[L.ice.find((r) => r.i === blocked.i).need]
      else if (a.input.keyboard) note = '← → 방향  ·  ↑ ↓ 세기  ·  Space 출발'
      else if (p.events[0]?.type === 'bounce' && p.events[0].arc < 2.1)
        note = '흰 화살표에서 튕겨 하늘색 길로!'
      else if (!state.move && L.id === 0) {
        const straight = Math.abs(p.aim.angle) < 0.105
        note =
          straight && p.aim.power < 0.71
            ? '조금 더 길게 당겨 봐!'
            : (a.world.bearing ? '왼쪽으로' : '아래로') + ' 당겨 아기 둘을 한 줄로 맞춰 봐!'
      }
    } else if (origin && a.input.drag?.active) note = '지금 놓으면 취소!'
    else if (recall && state.move < L.max) note = adviceText(a.world, recall)
    else if (together && !daily && L.id === 0 && !d.clears[0]) note = '힘을 모아 더 멀리!'
    else if (!a.shot && kids === L.kids.length && !state.done) note = '다 모였어! 이글루로 가자.'
    else if (!a.shot && awake && !state.kids.includes(L.sleep)) note = '잠에서 깼어! 한 번 더 만나러 가자.'
    else if (!a.shot && !moves && !daily && !d.clears[L.id]) {
      note =
        L.id === 0
          ? (a.world.bearing ? '왼쪽으로' : '아래로') + ' 고무줄을 당겼다 놓아 봐!'
          : openingTip(L, a.tries)
    } else if (!a.shot && !state.done && !d.clears[L.id] && L.ice.some((r) => frozen(r, state))) {
      const r = L.ice.find((r) => frozen(r, state))
      note = '얼음을 녹이려면 ' + iceAction[r.need]
    } else if (daily && !moves && !daily.running) note = '출발하거나 넘기면 2분 30초 시작!'
    else if (!a.shot && moves && !state.done && L.id < 2 && kids < L.kids.length)
      note = '남은 아기들을 모두 데려가자.'
    if (note !== this.last.note || forecast !== this.last.forecast) {
      el.note.hidden = !note
      el.note.classList.toggle('forecast', !!forecast)
      if (forecast) el.note.innerHTML = note + starsHTML(forecast)
      else el.note.textContent = note
      this.last.forecast = forecast
      el.note.classList.toggle('together', !!note && together)
      el.note.classList.toggle('danger', !!(a.preview?.fail || (!a.preview && recall?.path.fail)))
      this.last.note = note
    }
    if (
      el.objective &&
      (this.last.goalState !== (next || state) ||
        this.last.goalEvent !== a.eventIndex ||
        this.last.glide !== a.shot)
    ) {
      this.last.goalState = next || state
      this.last.goalEvent = a.eventIndex
      this.last.glide = a.shot
      let live = next || state
      if (a.shot) {
        const events = a.shot.events.slice(0, a.eventIndex)
        const picked = events.filter((e) => e.type === 'kid')
        live = {
          ...state,
          move: moves,
          inFlight: true,
          fish,
          jets,
          gates,
          awake,
          kids: state.kids.concat(picked.map((e) => e.i)),
          chain: Math.max(state.chain, picked.length),
          walls: state.walls + events.filter((e) => e.type === 'bounce').length,
          shortcut: state.shortcut || (jets > state.jets && gates > state.gates),
          roused: state.roused || (!state.awake && awake && picked.some((e) => e.i === L.sleep)),
          done: events.some((e) => e.type === 'home'),
        }
      }
      this.updateMissions(L, live, !!next)
    }
    if (daily) {
      const remain = Math.ceil(daily.left)
      if (this.last.sec !== remain) {
        el.time.textContent = clockString(remain)
        el.time.classList.toggle('urgent', remain <= 10)
        this.last.sec = remain
      }
      if (this.last.score !== daily.score) {
        el.score.textContent = daily.score.toLocaleString('ko-KR')
        this.last.score = daily.score
      }
    }
  }
  map(page) {
    const a = this.a,
      d = a.data
    let start = page * PER_CHAPTER
    const c = chapters[page]
    const photo = photoFor(d, page)
    const earned = photo.stars
    const suggested = allDone(d) && !d.resume ? -1 : bestNext(d)
    const cards = levels
      .slice(start, start + PER_CHAPTER)
      .map((L, i) => {
        const locked = !unlocked(d, L.id),
          has = d.clears[L.id],
          on = suggested === L.id
        let title = L.name
        const run = runFor(d, L)
        const paused = run?.moves.length
        const lost = run?.lost ?? 0
        const missing = remaining(L, has)
        const status =
          lost >= attemptLimit(L)
            ? '도전 종료 · 새로 시작'
            : lost
              ? '도전 ' +
                (attemptLimit(L) - lost) +
                '/' +
                attemptLimit(L) +
                ' · 발사 ' +
                (L.max - run.moves.length) +
                '회'
              : paused
                ? '이어하기 · ' + (L.max - run.moves.length) + '번 남음'
                : missing || (has && d.best[L.id] ? '최단 ' + d.best[L.id] + '회' : on ? '여기서 출발' : '')
        return btn(
          'choose-' + L.id,
          `<b>${pad(L.id >= MAIN ? L.id - MAIN + 1 : L.id + 1)}</b><span class="stage-name">${title}${status ? '<small>' + status + '</small>' : ''}</span>${locked ? icon('lock', 'locked') : starsHTML(has)}`,
          'stage-row ' + (on ? 'recommended' : '') + (has ? ' achieved' : ''),
          title +
            (locked
              ? ' 잠김'
              : ' 별 ' + countStars(has) + '개 ' + (missing && !paused ? '남은 목표 ' : '') + status),
          locked,
        )
      })
      .join('')
    const hunt = d.clears.every(Boolean) && !allDone(d)
    let help = hunt
      ? '마지막 엔딩까지 별 ' + (maxStars - total(d)) + '개'
      : page >= 3 && !finished(d)
        ? '세 챕터를 마치면 열려요'
        : c.tag
    this.panel(
      modal(
        `<div class="map-title">
            ${heading(c.name, page >= 3 ? 'BONUS 0' + (page - 2) : 'CHAPTER 0' + (page + 1), help)}
            ${pill('star', earned + ' / ' + PER_CHAPTER * 3)}
            </div><div class="chapters">
            ${chapters.map((v, j) => btn('tab-' + j, icon(v.icon) + (j >= 3 ? 'EX' + (j - 2) : pad(j + 1)), page === j ? 'selected' : 'tab', v.name)).join('')}
            </div><div class="routes">${cards}</div>
            <div class="memory-links">
            ${btn('album-' + page, icon(photo.open ? 'album' : 'lock') + (photo.open ? '기념 엽서' : '엽서 ' + photo.cleared + ' / ' + PER_CHAPTER), 'link', c.name + ' 기념 엽서' + (photo.open ? ' 열기' : ', 다섯 코스 완료하면 열림'), !photo.open)}
            ${finished(d) ? btn('replay', icon('play') + '엔딩 보기', 'link') : ''}</div>`,
        'map-panel',
      ),
    )
  }
  wardrobe(chosen) {
    const d = this.a.data,
      earned = scarfStars(d)
    if (chosen == null) {
      this.body.innerHTML = screen(
        'wardrobe',
        `<div class="top">${round('home', 'prev', '돌아가기')}<h2>목도리</h2>${pill('star', total(d))}</div>
          <div class="dressing">
          <div class="turn-caption">‹　좌우로 돌려 보기　›</div>
          <div class="fabric-box">
            <div class="fitting" role="status"></div>
            <div class="swatches">${scarves.map((s, i) => btn('dress-' + i, '', 'swatch', s.name)).join('')}</div>
          </div></div>`,
      )
      this.panel()
      chosen = d.scarf
    }
    const item = scarves[chosen]
    const missing = item.unlock > earned ? item.unlock - total(d) : 0
    this.body.querySelector('.fitting').innerHTML =
      '<strong>' + item.name + '</strong> ' + (missing ? '미리 보기 · 별 ' + missing + '개 더' : '착용 중')
    this.body.querySelectorAll('.swatch').forEach((el, i) => {
      const s = scarves[i],
        locked = s.unlock > earned
      el.classList.toggle('locked', locked)
      el.classList.toggle('wearing', chosen === i)
      el.setAttribute('aria-pressed', String(chosen === i))
      el.setAttribute(
        'aria-label',
        s.name +
          (locked ? ' 미리 보기, 별 ' + s.unlock + '개로 열림' : d.scarf === i ? ' 착용 중' : ' 착용하기'),
      )
      el.innerHTML = `<span class="paint" style="--paint:#${scarfColors[i].toString(16).padStart(6, '0')}">${d.scarf === i ? icon('ok') : locked ? icon('lock') : ''}</span><span>${locked ? icon('star') + s.unlock : s.name}</span>`
    })
  }
  pause() {
    const a = this.a
    this.panel(
      modal(
        `${heading('잠깐 쉬어 가자', a.daily ? '오늘의 도전' : a.L.name)}
         ${a.daily ? '' : '<div class="pause-summary">' + attemptLine(a) + '<p class="try-help">' + (a.attemptsLeft === 1 ? '마지막 도전은 되돌릴 수 없어.' : '한 번에 세 번까지 발사할 수 있어. 발사 후 되돌리거나 다시 시작하면 도전이 한 번 줄어.') + '</p><div class="objectives">' + goalList(a.L, a.data.clears[a.L.id]) + '</div></div>'}
         <div class="menu">
         ${btn('resume', icon('play') + '계속하기', 'coral')}
         ${btn('options', icon('gear') + '설정')}
         ${btn('guide', icon('info') + '놀이 방법')}
         ${
           a.daily
             ? btn('home', icon('home') + '도전 그만두기')
             : '<div class="pause-links">' +
               btn('map', icon('map') + '빙하 지도') +
               btn('home', icon('home') + '마을로') +
               '</div>'
         }
         </div>`,
        a.daily ? 'pause-panel daily-pause' : 'pause-panel',
        'resume',
      ),
    )
  }
  stats() {
    const d = this.a.data,
      today = d.daily[dateKey()],
      towards = total(d),
      done = d.clears.filter(Boolean).length
    const story = levels.reduce((n, l) => n + l.kids.length, 0)
    const row = (i, s, v) => '<div>' + icon(i) + s + '<b>' + v + '</b></div>'
    this.panel(
      modal(
        `${heading('나의 발자국', 'MY JOURNEY')}
        <div class="reward-list">
        ${row('flag', '완료한 코스', done + ' / ' + levels.length)}${row('star', '모은 별', towards + ' / ' + maxStars)}
        ${row('chick', '함께한 아기', rescued(d) + ' / ' + story)}${row('scarf', '목도리', scarves.filter((s) => scarfStars(d) >= s.unlock).length + ' / ' + scarves.length)}
        </div>
        <div class="reward-list">
        ${row('clock', '모험 시간', elapsed(d.playtime))}${row('home', '첫 엔딩까지', elapsed(d.firstTime))}
        ${row('aurora', '모든 별까지', elapsed(d.fullTime))}${row('sun', '오늘의 최고 기록', today === undefined ? '—' : today.toLocaleString('ko-KR') + '점')}
        </div>
        <p class="fine">모험 시간은 빙판에서 보낸 시간만 더해요.<br>일시정지, 메뉴, 오늘의 도전은 빠져요.</p>
        ${btn('map', icon('map') + '빙하 지도', 'milk wide')}`,
        'stats',
      ),
    )
  }
  options() {
    const a = this.a,
      d = a.data
    const opt = (k, title, i) =>
      btn(
        'toggle-' + k,
        icon(i) + title + '<span class="switch ' + (d[k] ? 'on' : '') + '"></span>',
        'option',
        title + (d[k] ? ' 끄기' : ' 켜기'),
      )
    this.panel(
      modal(
        `${heading('설정')}
             <div class="opts">
             ${opt('music', '배경 음악', 'music')}${opt('sound', '효과음', 'speaker')}${opt('motion', '카메라 연출과 눈발', 'wind')}
             <div class="option">${icon('snow')}그래픽<div class="choice">${['auto', 'high', 'low'].map((k, i) => btn('quality-' + k, ['자동', '정밀', '절전'][i], d.quality === k ? 'selected' : 'tab')).join('')}</div></div>
             </div>
             <p class="fine">${a.save.available ? '진행 기록은 이 브라우저에 저장돼요.' : '저장소를 쓸 수 없어요. 창을 닫으면 기록이 사라져요.'}</p>
             ${btn('guide', icon('info') + '놀이 방법', 'milk wide')}
             <div class="row fine-line">${btn('credits', '만든 이야기', 'link')}${document.fullscreenEnabled ? btn('fullscreen', document.fullscreenElement ? '전체 화면 끄기' : '전체 화면', 'link') : ''}</div>`,
        'preferences',
      ),
    )
  }
  guide() {
    this.panel(
      modal(
        `${heading('함께 집으로!', '', '아기를 모두 모아 이글루에 닿으면 성공이에요.')}
        <ul class="instructions">
          <li>${icon('glove')}<div><strong>가려는 방향과 반대로 당겼다 놓기</strong>왼쪽으로 당기면 엄마가 오른쪽으로 출발해요. 세기는 100%가 최대예요. 새총 가운데로 돌아와 놓거나 우클릭하면 취소돼요.</div></li>
          <li>${icon('chick')}<div><strong>한 번에 세 번 발사</strong>아기들이 밀어 준 만큼 점선 끝이 민트색으로 늘어나요. 눈더미에선 튕기고 물에 빠지면 발사 한 번을 써요.</div></li>
          <li>${icon('reset')}<div><strong>남은 도전과 발사 횟수</strong>세 번 발사해도 집에 못 가거나, 쏜 뒤 되돌리기나 다시 시작을 쓰면 도전이 한 번 줄어요. 모두 쓰면 그 코스를 처음부터 다시 시작해요.</div></li>
          <li>${icon('wind')}<div><strong>화살표와 빛의 문</strong>화살표는 방향을 바꿔 주고, 보라색 문은 반대쪽 문으로 이어져요. 한 번 출발하면 문은 한 번만 탈 수 있어요.</div></li>
          <li>${icon('fish')}<div><strong>얼음에 갇힌 아기</strong>머리 위 그림과 숫자만큼 물고기를 챙기거나 바람이나 문을 타세요. 얼음이 녹는 순간부터 구할 수 있어요.</div></li>
          <li>${icon('sleep')}<div><strong>잠든 아기는 두 번 만나기</strong>꿈꾸는 섬에선 아기를 먼저 깨워야 해요. 한 번에 튕겨서 다시 만나도 따라와요.</div></li>
          <li>${icon('star')}<div><strong>별은 코스마다 세 개</strong>위쪽에 별 조건 세 가지가 떠요. 조준 중에는 달성 예상을, 발사 후에는 진행 상황을 보여 줘요. 별은 집에 도착한 뒤 받아요.</div></li>
        </ul>
        <p class="fine">방향키로 조준 · Space로 출발 · Esc로 취소<br>R로 재시작 · Z로 한 수 취소 · H로 길잡이</p>`,
        'how',
      ),
    )
  }
  credits() {
    this.panel(
      modal(`${heading('만든 이야기')}
          <p class="blurb">얼음 위에서 홀로 길을 잃은 아기 하나가<br>어느새 긴 행렬이 되는 순간을 담았어요.</p>
          <div class="credit">${icon('chick')}<p>게임 설계 · 3D 모델 · 물리 · 음악<br><strong>Codex와 함께 만든 오리지널 게임</strong></p>
          <p>펭귄 모델링 · Blender<br>하늘과 먼 산 · ImageGen<br>3D 렌더링 · Three.js<br>글꼴 · 배민 주아체와 Nunito</p></div>
          <p class="fine">라이선스 원문은 HTML 안에 들어 있어요.</p>`),
    )
  }

  dailyInfo() {
    let key = dateKey(),
      d = this.a.data,
      best = d.daily[key]
    this.panel(
      modal(
        `<div class="brief">${heading('오늘의 도전', key.split('-').join(' · '))}
        <div class="clockface">${icon('clock')}<b>02:30</b></div>
        <p class="blurb">시간 안에 최대한 많은 가족을 구해 줘!<br>한국 시간 자정에 코스가 바뀌어.</p>
        ${best != null ? scores(d.firstDaily[key], best) : ''}</div>
        <div class="rules"><div class="reward-list">
         <div>${icon('chick')}아기 한 마리<b>100</b></div>
         <div>${icon('fish')}물고기 한 마리<b>150</b></div>
         <div>${icon('home')}집에 도착하기<b>250</b></div>
        </div><p class="fine">도착해야 점수를 받아. 남은 발사 한 번당 75점 추가!</p>
        ${btn('race', icon('play') + (best == null ? '도전 시작' : '기록에 도전'), 'coral wide')}
        <p class="record">처음 출발하거나 넘기면 시간이 흘러.</p></div>`,
        'daily-panel briefing',
      ),
    )
  }
  dailyResult() {
    const r = this.a.daily
    const highlight =
      r.score === 0
        ? '다음엔 첫 가족을 집까지 데려가자!'
        : r.newRecord
          ? '내 최고 기록을 ' + points(r.score - r.previous) + ' 넘었어!'
          : r.previous == null
            ? '오늘의 첫 기록이야!'
            : r.score === r.best
              ? '오늘 최고 기록과 동점이야!'
              : '최고 기록까지 ' + points(r.best - r.score) + ' 남았어!'
    this.panel(
      modal(
        `${heading('오늘의 구조 기록', r.key.split('-').join(' · '))}
        <div class="big-score"><b>${r.score.toLocaleString('ko-KR')}</b>점</div>
        <div class="recap">${pill('chick', r.kids + '마리')}${pill('flag', r.courses + '코스')}</div>
        ${scores(r.first, r.best)}
        <p class="daily-cheer">${highlight}</p>
        ${btn('race', icon('reset') + '한 번 더', 'coral wide')}
        <div class="row fine-line">${btn('home', icon('home') + '마을로', 'link')}${btn('card', icon('save') + '기록 카드 저장', 'link')}</div>`,
        'daily-panel scoreboard',
        null,
      ),
    )
  }
  wearing(id) {
    const b = this.dialog.querySelector('[data-act="wear-' + id + '"]')
    if (!b) return
    b.disabled = true
    b.classList.add('worn')
    b.lastElementChild.textContent = '착용 중'
    b.setAttribute('aria-label', scarves[id].name + ' 목도리 착용 중')
  }
  surrender() {
    this.panel(
      modal(
        `${heading('마지막 도전이야', this.a.L.name, '여기서 멈추면 이 코스를 처음부터 다시 해야 해.')}
    <div class="menu">${btn('resume', icon('play') + '계속하기', 'coral')}${btn('forfeit', icon('reset') + '이번 도전 끝내기')}</div>`,
        'retry',
        'resume',
      ),
    )
  }
  exhausted() {
    const a = this.a
    this.panel(
      modal(
        `${heading('이번 도전은 여기까지!', a.L.name)}${attemptLine(a)}
      <p class="try-help">이 코스의 첫 발부터 다시 도전해 봐.<br>모아 둔 별과 목도리는 그대로야.</p>
      <div class="menu">${btn('newrun', icon('reset') + '다시 시작 · 도전 ' + attemptLimit(a.L) + '회', 'coral')}${btn('home', icon('home') + '마을로')}</div>`,
        'retry exhausted',
        null,
      ),
    )
  }
  result() {
    let a = this.a,
      d = a.data,
      s = a.state,
      L = a.L,
      r = a.award
    const achieved = s.done,
      unlock = r?.prizes.length
    if (!achieved) {
      const correction = !!a.recall?.tryAim
      const title = correction
        ? '한 번만 고쳐 볼까?'
        : s.kids.length === L.kids.length
          ? '집이 코앞이야!'
          : '조금만 더!'
      const hint = correction
        ? adviceText(a.world, a.recall)
        : s.kids.length === L.kids.length
          ? '아기를 다 모았어. 마지막은 이글루로!'
          : '아기 ' + (L.kids.length - s.kids.length) + '마리가 더 기다리고 있어.'
      this.panel(
        modal(
          `${heading(title, L.name, hint)}${attemptLine(a)}
              <p class="try-help">마지막 발사를 다시 해도 도전 횟수는 더 줄지 않아.</p>
              <div class="menu">
                ${
                  correction
                    ? btn('undo', icon('undo') + '한 수 되돌리기', 'coral') +
                      btn('reset', icon('reset') + '다시 도전')
                    : btn('reset', icon('reset') + '다시 도전', 'coral') +
                      btn('undo', icon('undo') + '한 수 되돌리기')
                }
                ${btn('showhint', icon('bulb') + '길잡이와 다시 시작')}
              </div>
              ${btn('home', icon('home') + '마을로', 'link')}`,
          'retry',
          null,
        ),
      )
      return
    }
    let mask = d.clears[L.id]
    const reward = unlock ? scarves.findIndex((s) => s.name === r.prizes.at(-1)) : -1
    const ch = Math.floor(L.id / PER_CHAPTER)
    const completed = !r.prev && photoFor(d, ch).open
    const hunt = d.clears.every(Boolean) && !allDone(d)
    const message = unlock
      ? btn(
          'wear-' + reward,
          `<i style="--thread:#${scarfColors[reward].toString(16).padStart(6, '0')}"></i>${scarves[reward].name} 획득! <strong>둘러 보기</strong>`,
          'try-on',
          scarves[reward].name + ' 목도리 둘러 보기',
        )
      : hunt
        ? '마지막 엔딩까지 별 ' + (maxStars - total(d)) + '개!'
        : completed
          ? '지도에 ' + chapters[ch].name + ' 엽서가 생겼어!'
          : r.improved
            ? '최단 기록 갱신! ' + r.previousBest + '회 → ' + s.move + '회'
            : r.previousBest
              ? '이번 ' + s.move + '회  ·  최단 ' + d.best[L.id] + '회'
              : '발사 횟수 ' + s.move + ' / ' + L.max
    const label = a.endPending
      ? '엔딩 보기'
      : hunt
        ? '남은 별 찾기'
        : L.id === levels.length - 1
          ? '빙하 지도'
          : L.id === MAIN - 1
            ? '숨은 빙하로'
            : '다음 코스'
    this.panel(
      modal(
        `<button type="button" data-act="card" class="btn milk circle exit souvenir" title="이번 구조 사진 저장" aria-label="이번 구조 사진 저장">${icon('camera')}</button>
        ${heading(r.bits === 7 ? '완벽한 구조!' : '모두 집에 도착!', L.name + ' · ' + (a.tries + 1) + '번째 도전')}
        ${starsHTML(r.bits)}
        <div class="objectives">
          ${goalList(L, mask, r.bits)}
        </div>
        <div class="prize">${message}</div>
        <div class="result-actions">
           ${round('reset', 'reset', '다시 도전')}${btn('next', label + icon('next'), 'coral next')}${round('map', 'map', '빙하 지도')}
        </div>`,
        'success',
        null,
      ),
    )
  }
  ending(master) {
    const p = this.a.picture
    this.body.innerHTML = screen(
      'ending',
      `
         <div class="final-content">
         <div class="final-title"><div class="overline">${p.label}</div>
         <h2>${p.title}</h2><p>${p.line}</p></div>
         <div class="final-actions">
          <div class="recap">${pill('chick', p.kids + '마리')}${pill('star', p.stars + ' / ' + p.count * 3)}</div>
          ${btn(master ? 'wardrobe' : 'bonus', master ? '목도리 보러 가기' : '보너스 ' + (levels.length - MAIN) + '코스 탐험하기', 'coral wide')}
          <div class="row">${btn('home', icon('home') + '<span>마을로</span>', 'milk minor')}${btn('card', icon('save') + '<span>사진 저장</span>', 'milk minor')}</div>
         </div></div>`,
      'twilight',
    )
    this.panel()
  }
  album(pages, at) {
    const p = pages[at],
      single = pages.length === 1
    this.body.innerHTML = screen(
      'album',
      `
      <div class="final-content">
        <div class="final-title">
          <div class="overline">${p.label}</div>
          <h2>${p.title}</h2><p>${p.line}</p>
        </div>
        <div class="final-actions">
          <div class="recap">${pill('chick', p.kids + '마리')}${pill('star', p.stars + ' / ' + p.count * 3)}</div>
          <div class="book-nav">${single ? '' : round('page-0', 'prev', '이전 사진')}
            <b>${at + 1} / ${pages.length}</b>
            ${single ? '' : round('page-1', 'next', '다음 사진')}
          </div>
          <div class="row">
            ${btn('back', icon('map') + '<span>빙하 지도</span>', 'milk minor')}
            ${btn('card', icon('save') + '<span>사진 저장</span>', 'coral minor')}
          </div>
        </div>
      </div>`,
      p.theme === 2 ? 'twilight' : 'day-print',
    )
    this.panel()
  }
}
