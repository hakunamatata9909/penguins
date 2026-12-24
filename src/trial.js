import { levels, MAIN } from './levels.js'
import { load } from './store.js'
import { pad } from './math.js'

// This toolbar and memory-only save are compiled only for the separate
// playtest file. A player can compare any two boards without a live profile.
export const temporarySave = () => ({ data: load(), available: true, save() {} })
export function trial(game) {
  const help = document.createElement('nav')
  document.title = '난이도 체험 · 펭귄은 뭉쳐야 산다'
  help.id = 'playtest'
  help.setAttribute('aria-label', '라운드 바로 가기')
  const groups = [
    ['입문', 0, 3],
    ['중급', 3, 10],
    ['고급', 10, MAIN],
  ]
  help.innerHTML = `
    <style>
    :root{--test-height:clamp(42px,7.5vh,60px)}
    #root{height:calc(100% - var(--test-height))}
    #root .panel{max-height:calc(100dvh - var(--test-height) - var(--safe-top) - var(--safe-bottom) - 10px)}
    #playtest{position:fixed;inset:auto 0 0;display:flex;justify-content:center;align-items:center;gap:clamp(6px,1vw,14px);background:#0d223f;height:var(--test-height);border-top:1px solid #70cbea55;font-size:clamp(13px,2.2vmin,18px)}
    #playtest span{color:#94efe4}
    #playtest small{color:#b1c9e6}
    #playtest button,#playtest select{font:inherit;cursor:pointer;border-radius:1.2em;border:1px solid #517aa3;padding:.35em .78em;background:#153455;color:white;white-space:nowrap}
    #playtest button:hover,#playtest button:focus-visible{background:#235783}
    #playtest button.selected,#playtest button.selected:hover,#playtest button.selected:focus-visible{color:#09304d;background:#89f1df;border-color:#c6fffc}
    #playtest select{font-size:1em;color:#0f2849;background:white;max-width:42vw}
    @media(max-width:700px){#playtest small{display:none}#playtest button{padding:.39em .59em}}
    @media(max-width:535px){#playtest span{display:none}#playtest select{max-width:46vw}#playtest button{padding:.45em .53em}#playtest{font-size:13px}}
    @media(max-width:350px){#playtest button{font-size:12px;padding:.34em}}
    </style>
    <span>난이도 체험</span>
    ${groups.map(([tier, start]) => `<button type="button" data-jump="${start}">${tier} ${pad(start + 1)}</button>`).join('')}
    <select aria-label="라운드 선택">
      ${groups
        .map(
          ([tier, start, end]) =>
            `<optgroup label="${tier}">${levels
              .slice(start, end)
              .map((l) => `<option value="${l.id}">${pad(l.id + 1)} · ${l.name}</option>`)
              .join('')}</optgroup>`,
        )
        .join('')}
    </select>
    <small>기록은 이 창에서만 유지돼요</small>`
  document.body.append(help)
  const select = help.querySelector('select')
  const buttons = [...help.querySelectorAll('button')]
  function reflect() {
    const id = game.page === 'play' && !game.daily && game.L.id < MAIN ? game.L.id : -1
    select.value = String(id)
    for (const [i, b] of buttons.entries()) {
      const [, start, end] = groups[i]
      b.classList.toggle('selected', id >= start && id < end)
    }
  }
  function jump(id) {
    document.activeElement?.blur()
    game.load(id)
    reflect()
  }
  select.onchange = () => jump(+select.value)
  for (const b of buttons) b.onclick = () => jump(+b.dataset.jump)
  help.addEventListener('keydown', (e) => e.stopPropagation())
  help.addEventListener('keyup', (e) => e.stopPropagation())
  new MutationObserver(reflect).observe(game.ui.body, { childList: true })
  const n = Number(location.hash.slice(1))
  game.resize(true)
  jump(Number.isInteger(n) && n > 0 && n <= MAIN ? n - 1 : 10)
}
