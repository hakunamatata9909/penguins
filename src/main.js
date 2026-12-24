import { trial, temporarySave } from './trial.js'
import { World } from './world.js'
import { Game } from './app.js'
import { solution } from './levels.js'
import { hintDelta } from './input.js'

async function boot() {
  const loading = document.getElementById('load')
  try {
    const world = new World(document.getElementById('world'))
    const game = new Game(world, __TRIAL__ ? temporarySave() : undefined)
    await Promise.all([world.ready, document.fonts.ready])
    game.begin()
    if (__TRIAL__) trial(game)
    if (__LAB__) {
      window.w = world
      window.a = game
      window.guide = () => solution(game.L).map((p) => hintDelta(world, p.from, p.aim))
      let args = new URLSearchParams(location.search)
      if (args.has('game')) game.load(Math.max(0, (+args.get('game') || 1) - 1))
      if (args.has('menu')) game.handle(args.get('menu'))
      if (args.has('fixed')) game.view.clock = 1.23
    }
    game.view.tick(0)
    game.view.draw()
    loading.style.opacity = 0
    setTimeout(() => loading.remove(), 384)
  } catch (e) {
    loading.textContent = '게임 화면을 열지 못했어요. WebGL 2가 켜진 브라우저에서 다시 열어 주세요.'
    loading.style.padding = '10vw'
    console.error(e)
  }
}
boot()
