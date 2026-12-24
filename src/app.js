import { Director } from './director.js'
import { Input, assist, matchesHint, hintDelta } from './input.js'
import { reviewShot } from './advice.js'
import { UI } from './ui.js'
import { Sound } from './sound.js'
import { clamp } from './math.js'
import {
  attemptLimit,
  levels,
  solution,
  guideFor,
  chapters,
  PER_CHAPTER,
  dailyCourse,
  dateKey,
} from './levels.js'
import { startState, sampleShot, shotPoints, launch } from './physics.js'
import {
  local,
  checkpoint,
  runFor,
  restore,
  finished,
  bestNext,
  award,
  next,
  allDone,
  unlocked,
  dailyRecord,
  scarves,
  scarfStars,
} from './store.js'
import { postcard } from './card.js'
import { albumFor, photoFor, FIRST_PHOTO, LAST_PHOTO } from './album.js'

const DAILY_TIME = 150
export class Game {
  constructor(world, save = local()) {
    this.save = save
    this.data = this.save.data
    this.world = world
    this.sound = new Sound(this.data)
    this.view = new Director(this)
    this.ui = new UI(this)
    this.input = new Input(this)
    this.page = 'home'
    this.popup = null
    this.stack = []
    this.daily = null
    this.history = []
    this.L = null
    this.wait = 0
    this.tries = 0
    this.lastTime = 0
    this.nextFrame = 0
    this.saveClock = 0
    this.update = this.update.bind(this)
    this.fps = { n: 0, sec: 0, slow: 0 }
    this.resize()
    window.addEventListener('resize', () => this.resize())
    document.addEventListener('visibilitychange', () => {
      this.lastTime = 0
      this.sound.suspend(document.hidden)
      if (document.hidden) {
        if (this.page === 'play' && !this.popup && !this.state.done) this.open('pause')
        this.save.save()
      }
    })
    window.addEventListener('pagehide', () => {
      this.settleCommittedShot()
      this.save.save()
    })
    world.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault()
      if (this.page === 'play' && !this.popup) this.open('pause')
      this.ui.notice('화면을 복구하고 있어.', 5500)
    })
    world.canvas.addEventListener('webglcontextrestored', () => {
      this.resize()
      this.ui.notice('복구했어. 계속해도 좋아.')
    })
    world.canvas.addEventListener('pointermove', (e) => {
      if (this.view.greeting && !this.popup && e.pointerType === 'mouse')
        this.view.greeting.follow((e.clientX / this.world.width - 0.5) * 2.6, this.view.clock)
    })
    world.canvas.addEventListener('pointerdown', (e) => {
      if (this.page !== 'play' && this.page !== 'wardrobe' && !this.popup && e.isPrimary && e.button === 0) {
        this.sound.unlock()
        if (this.view.greeting) this.view.greeting.respond(this.view, e.clientX, e.clientY)
        else {
          this.sound.play('chirp')
          this.view.happy = 0.79
        }
      }
    })
  }
  hasNewEnding() {
    const d = this.data
    return finished(d) && (!d.ending || (allDone(d) && !d.mastered))
  }
  begin() {
    if (this.hasNewEnding()) this.end(allDone(this.data))
    else this.home()
    requestAnimationFrame(this.update)
  }
  resize(reset = false, auto = false) {
    if (reset) this.fps = { n: 0, sec: 0, slow: 0 }
    const q = this.data.quality
    let low = q === 'low' || (q === 'auto' && this.fps.slow >= 2)
    this.world.resize(low ? 0 : 1)
    if (!auto) this.input.cancel()
    if (this.view.spot) this.view.tick(0)
  }
  wipe() {
    if (!this.data.motion) return
    document
      .getElementById('veil')
      .animate?.([{ opacity: 0.4 }, { opacity: 0 }], { duration: 304, easing: 'ease-out' })
  }
  settleCommittedShot() {
    // The release has already committed this path. A map change or reload
    // during the slide must not turn it into a free undo.
    if (this.page === 'play' && this.shot && !this.daily) this.completeShot()
  }
  clear() {
    this.settleCommittedShot()
    this.input.cancel()
    this.world.canvas.classList.remove('pointing')
    this.picture = null
    this.popup = null
    this.stack = []
    this.daily = null
    this.ui.toast.classList.remove('show')
    this.hints = null
    this.guided = false
    this.queuedGuide = this.backGuide = null
    this.recall = null
    this.eventIndex = 0
    this.shot = this.preview = null
    this.wait = 0
    this.sound.pause = false
    this.sound.sync()
    this.sound.glide()
    this.ui.panel()
  }
  home() {
    this.clear()
    this.page = 'home'
    this.wipe()
    this.view.menu()
    this.ui.home()
    this.sound.setTheme(this.view.theme)
  }
  end(master = false) {
    this.clear()
    this.page = 'ending'
    this.wipe()
    this.picture = photoFor(this.data, master ? LAST_PHOTO : FIRST_PHOTO)
    this.view.menu(this.picture.spot)
    this.data.ending = true
    if (master) this.data.mastered = true
    this.ui.ending(master)
    this.sound.setTheme(2)
    this.sound.play(master ? 'stars' : 'prize')
    this.save.save()
  }
  gallery(id) {
    const pages = albumFor(this.data)
    const at = pages.findIndex((item) => item.id === id)
    if (at < 0) return
    this.clear()
    this.page = 'album'
    this.picture = pages[at]
    if (this.picture.chapter) this.chapter = id
    this.wipe()
    this.view.menu(this.picture.spot)
    this.ui.album(pages, at)
    this.sound.setTheme(this.picture.chapter ? this.picture.id : this.view.theme)
    if (this.picture.full) this.sound.play('stars')
  }
  turnPage(direction) {
    const pages = albumFor(this.data)
    const i = pages.findIndex((item) => item.id === this.picture?.id)
    if (i < 0 || pages.length < 2) return
    this.gallery(pages[(i + pages.length + direction) % pages.length].id)
  }
  load(id, daily = null) {
    this.clear()
    this.wipe()
    this.page = 'play'
    this.daily = daily
    this.L = daily ? dailyCourse(daily.key, daily.index) : levels[id]
    const run = !daily && runFor(this.data, this.L)
    this.history = run ? restore(this.data, this.L) : []
    this.state = this.history.at(-1)?.after || startState(this.L)
    this.tries = run?.lost || 0
    this.endPending = false
    this.view.stage(this.L)
    this.sound.setTheme(this.L.id < levels.length ? Math.floor(this.L.id / PER_CHAPTER) : this.L.theme)
    this.ui.level()
    this.store()
    if (!this.daily && !this.attemptsLeft) this.open('exhausted')
  }
  get attemptsLeft() {
    return this.daily ? Infinity : Math.max(0, attemptLimit(this.L) - this.tries)
  }
  get midAttempt() {
    return !this.daily && !this.state.done && this.state.move > 0 && this.state.move < this.L.max
  }
  store() {
    if (!this.daily && !this.state.done) {
      checkpoint(this.data, this.L, this.history, this.tries)
      this.save.save()
    }
  }
  restart(hint = false) {
    if (this.shot || !this.attemptsLeft) return
    if (this.state.done) this.tries = 0
    if (this.midAttempt) {
      if (this.attemptsLeft === 1) {
        this.open('surrender')
        return
      }
      this.tries++
    }
    this.resetBoard(hint)
  }
  resetBoard(hint) {
    this.input.cancel()
    this.recall = null
    this.ui.toast.classList.remove('show')
    this.history = []
    this.state = startState(this.L)
    this.shot = null
    this.shotTime = 0
    this.eventIndex = 0
    this.wait = 0
    this.guided = hint
    this.hints = hint ? solution(this.L) : null
    this.queuedGuide = this.backGuide = null
    this.sound.glide()
    this.hide()
    this.store()
    this.view.reset()
    this.ui.level()
  }
  undo() {
    if (this.daily || !this.history.length || this.shot || this.state.done || !this.attemptsLeft) return
    if (this.midAttempt) {
      if (this.attemptsLeft === 1) {
        this.ui.notice('마지막 도전에는 되돌릴 수 없어.')
        return
      }
      this.tries++
    }
    this.input.cancel()
    this.recall = reviewShot(this.L, this.history.pop(), launch)
    this.ui.toast.classList.remove('show')
    this.state = this.history.at(-1)?.after || startState(this.L)
    this.wait = 0
    this.findGuide(this.backGuide)
    this.hide()
    this.view.reset()
    this.store()
    this.ui.level()
  }
  hint() {
    if (this.daily || this.shot || this.state.done) return
    this.input.cancel()
    this.guided = !this.guided
    this.findGuide()
    this.ui.toast.classList.remove('show')
  }
  findGuide(next = null) {
    this.hints = this.backGuide = null
    if (!this.guided || this.state.done || this.state.move >= this.L.max) return
    this.hints = next?.length ? next : guideFor(this.L, this.state)
    if (!this.hints && this.history.length) this.backGuide = guideFor(this.L, this.history.at(-1).from)
  }
  canAim() {
    return (
      this.page === 'play' &&
      !this.popup &&
      !this.shot &&
      !this.state.done &&
      this.state.move < this.L.max &&
      this.attemptsLeft > 0 &&
      (!this.daily || this.daily.left > 0)
    )
  }
  settleCamera() {
    // A new gesture may already be underway while the ice is fading in.
    // Resolve it with the same camera as a gesture held past the entrance.
    if (this.view.since < 0.55) {
      this.view.since = 0.55
      this.view.tick(0)
    }
  }
  tap() {
    this.ui.notice('새총 가운데에서 고무줄을 당겼다 놓아 봐!', 1640)
  }
  aim(value, pointer = false) {
    if (!this.canAim()) return
    const help = this.hints?.[0]
    this.intent = value
    // Only the explicit guide may snap a pointer shot, never across the pivot.
    let match = help && matchesHint(help.aim, value)
    if (pointer && match) {
      const target = hintDelta(this.world, this.state, help.aim)
      const { dx, dy } = this.input.drag
      if (target.x * dx < -1e-6 || target.y * dy < -1e-6) match = false
    }
    this.preview = match ? help : (pointer ? launch : assist)(this.L, this.state, value)
    this.ui.toast.classList.remove('show')
  }
  fire(path) {
    if (!this.canAim()) return
    this.recall = null
    this.ui.toast.classList.remove('show')
    this.preview = null
    this.queuedGuide = path === this.hints?.[0] ? this.hints.slice(1) : null
    this.backGuide = null
    this.hints = null
    this.shot = path
    // t = 0 is the instant the adult passes the fork and enters the previewed path.
    this.shotTime = -this.view.fx.sling.release(this.L, path, this.data.motion)
    this.eventIndex = 0
    this.wait = 0
    if (this.daily) this.daily.running = true
    this.view.trace(this.shot)
    this.sound.play('shoot', path.aim.power)
  }
  event(e) {
    const q = this.world.sample(e.x, e.z)
    this.sound.play(e.type, e.joined, (2 * q.x) / this.world.width - 1)
    this.view.event(e)
  }
  completeShot() {
    const shot = this.shot
    this.history.push(shot)
    this.state = shot.after
    this.shot = null
    this.findGuide(this.queuedGuide)
    this.queuedGuide = null
    this.view.trace()
    this.wait = 0
    this.sound.glide()
    if (this.state.done) {
      if (this.daily) {
        let r = this.daily
        const n = shotPoints(this.L, this.state)
        r.score += n
        r.courses++
        r.kids += this.state.kids.length
        this.ui.notice('+' + n + '점', 664)
      } else {
        this.award = award(this.data, this.L, this.state)
        this.endPending = this.hasNewEnding()
        this.save.save()
      }
    } else {
      // Pay once at the end of the third miss. Both retry choices now use
      // the next attempt, just as a deliberate mid-course rewind would.
      if (!this.daily && this.state.move === this.L.max) this.tries++
      this.store()
      if (!this.daily && this.attemptsLeft && (shot.fail || this.state.move === this.L.max))
        this.recall = reviewShot(this.L, shot, launch)
      if (this.state.move === this.L.max) {
        this.sound.play('retry')
        if (this.daily) this.ui.notice('다음 빙하로!', 657)
      } else if (shot.fail && (this.daily || this.guided))
        this.ui.notice('풍덩! 직전 위치에서 다시 출발해.', 1450)
    }
  }
  race() {
    this.load(0, {
      key: dateKey(),
      index: 0,
      left: DAILY_TIME,
      running: false,
      score: 0,
      kids: 0,
      courses: 0,
    })
  }
  skip() {
    if (!this.daily) return
    this.daily.index++
    this.daily.running = true
    this.load(0, this.daily)
  }
  finishDaily() {
    const r = this.daily
    this.input.cancel()
    r.running = false
    r.left = 0
    Object.assign(r, dailyRecord(this.data, r.key, r.score))
    this.save.save()
    r.best = this.data.daily[r.key]
    r.first = this.data.firstDaily[r.key]
    if (r.best > r.score) r.newRecord = false
    this.shot = null
    this.ui.toast.classList.remove('show')
    this.view.menu('daily')
    this.page = 'dailyResult'
    this.popup = 'score'
    this.stack = []
    this.sound.glide()
    this.sound.setTheme(2)
    this.sound.play('prize')
    this.ui.body.innerHTML = ''
    this.ui.dailyResult()
  }
  flow(dt, elapsed) {
    let r = this.daily
    if (r?.running) {
      const prev = Math.ceil(r.left)
      r.left = Math.max(0, r.left - elapsed)
      if (prev <= 6 && Math.ceil(r.left) !== prev) this.sound.play('tick')
      if (!r.left && !this.shot) {
        this.finishDaily()
        return
      }
    }
    if (!r && !this.state.done && !allDone(this.data)) {
      this.data.playtime += elapsed
      this.saveClock += elapsed
      if (this.saveClock > 7) {
        this.saveClock = 0
        this.save.save()
      }
    }
    this.input.step(dt)
    if (this.shot) {
      const drawing = this.shotTime < 0
      this.shotTime += dt * 1.135
      const shot = this.shot
      if (drawing && this.shotTime >= 0) this.view.kickOff(shot)
      if (this.shotTime >= 0) this.sound.glide(sampleShot(shot, Math.min(this.shotTime, shot.t)).speed)
      while (this.eventIndex < shot.events.length && shot.events[this.eventIndex].t <= this.shotTime)
        this.event(shot.events[this.eventIndex++])
      if (this.shotTime >= shot.t + (shot.fail ? 0.411 : 0.007)) this.completeShot()
    } else if (this.state.done || this.state.move >= this.L.max) {
      this.wait += dt
      if (r) {
        if (this.wait > (this.state.done ? 0.873 : 0.67)) {
          this.skip()
          return
        }
      } else if (this.wait > (this.state.done ? 1.53 : 0.516)) {
        this.open(this.attemptsLeft ? 'result' : 'exhausted')
        return
      }
    }
    this.ui.hud()
  }
  update(stamp) {
    if (document.hidden) {
      this.lastTime = 0
      requestAnimationFrame(this.update)
      return
    }
    const stop = this.popup && this.page === 'play'
    // Preserve elapsed time even on a slow device. Only animation is clamped.
    const celebrate = stop && this.popup === 'result' && this.state.done
    const step = 1000 / (celebrate ? 30 : stop ? 15 : this.world.quality ? 60 : 36)
    if (this.lastTime && stamp < this.nextFrame - 1.3) {
      requestAnimationFrame(this.update)
      return
    }
    this.nextFrame =
      (this.lastTime && Math.abs(stamp - this.nextFrame) < step * 0.77 ? this.nextFrame : stamp) + step
    const raw = this.lastTime ? Math.max(0, (stamp - this.lastTime) / 1000) : 0
    const dt = clamp(raw, 0, 0.088)
    this.lastTime = stamp
    if (!stop) {
      if (this.page === 'play') this.flow(dt, raw)
      this.view.tick(dt)
    } else if (celebrate) {
      this.wait += dt
      this.view.tick(dt)
    }
    this.sound.tick()
    this.view.draw()
    this.input.present()
    const meter = this.fps
    if (
      this.data.quality === 'auto' &&
      meter.slow < 2 &&
      raw > 0 &&
      raw < 0.3 &&
      this.view.since > 1 &&
      !stop
    ) {
      meter.n++
      meter.sec += raw
      if (meter.sec > 2.4) {
        if (meter.n / meter.sec < 34) meter.slow++
        else meter.slow = 0
        if (meter.slow === 2) this.resize(false, true)
        meter.n = 0
        meter.sec = 0
      }
    }
    requestAnimationFrame(this.update)
  }
  open(name, stack = true) {
    this.input.cancel()
    if (stack && this.popup) this.stack.push(this.popup)
    this.popup = name
    this.lastTime = 0
    this.sound.pause = this.page === 'play'
    this.sound.sync()
    this.sound.glide()
    if (name === 'map') this.ui.map(this.chapter)
    else this.ui[name]()
  }
  hide() {
    this.stack = []
    this.lastTime = 0
    this.popup = null
    this.sound.pause = false
    this.sound.sync()
    this.ui.panel()
  }
  back() {
    this.input.cancel()
    if (['result', 'score', 'exhausted'].includes(this.popup)) return
    if (this.popup) {
      const prev = this.stack.pop()
      if (prev) this.open(prev, false)
      else this.hide()
    } else if (this.page === 'album') {
      this.home()
      this.open('map')
    } else if (this.page === 'play') {
      if (!this.state.done) this.open('pause')
    } else if (this.page !== 'home') this.home()
  }
  async handle(cmd) {
    this.sound.unlock()
    const [action, arg] = cmd.split('-')
    const id = Number(arg),
      d = this.data
    if (action !== 'toggle')
      this.sound.play(['start', 'choose', 'next', 'race'].includes(action) ? 'go' : 'click')
    if (action === 'start') this.load(bestNext(d))
    if (action === 'home') this.home()
    if (action === 'replay') {
      // The map can be opened straight from the winning screen. Preserve
      // the celebration and its next action until it has actually played.
      if (this.hasNewEnding()) this.end(allDone(d))
      else this.gallery(allDone(d) ? LAST_PHOTO : FIRST_PHOTO)
    }
    if (action === 'album') this.gallery(id)
    if (action === 'page' && this.page === 'album') this.turnPage(id === 1 ? 1 : -1)
    if (action === 'back' || action === 'resume') this.back()
    if (action === 'map' || action === 'bonus') {
      this.chapter =
        action === 'bonus'
          ? 3
          : Math.min(
              chapters.length - 1,
              Math.floor((this.page === 'play' ? this.L.id : bestNext(d)) / PER_CHAPTER),
            )
      if (this.page === 'play' && this.popup === 'result') this.home()
      this.open('map')
    }
    if (action === 'tab') {
      this.chapter = id
      this.ui.map(id)
    }
    if (action === 'choose' && unlocked(d, id)) {
      // Re-selecting the paused course preserves even a glide in progress.
      if (this.page === 'play' && this.popup === 'map' && !this.daily && this.L.id === id) this.hide()
      else this.load(id)
    }
    if (action === 'options' || action === 'guide' || action === 'credits' || action === 'stats')
      this.open(action)
    if (action === 'wardrobe') {
      this.clear()
      this.page = 'wardrobe'
      this.view.menu('wardrobe')
      this.ui.wardrobe()
      this.wipe()
      this.sound.setTheme(2)
    }
    if (
      (action === 'dress' && this.page === 'wardrobe' && scarves[id]) ||
      (action === 'wear' && scarves[id]?.unlock <= scarfStars(d))
    ) {
      if (scarves[id].unlock <= scarfStars(d)) {
        d.scarf = id
        this.save.save()
      }
      this.view.dress(id)
      if (action === 'wear') this.ui.wearing(id)
      else this.ui.wardrobe(id)
      this.sound.play('chirp')
    }
    if (action === 'pause' && !this.state.done) this.open('pause')
    if (action === 'daily') this.open('dailyInfo')
    if (action === 'race') this.race()
    if (action === 'skip' && this.daily && !this.shot && !this.state.done) this.skip()
    if (action === 'newrun' && this.popup === 'exhausted') {
      this.tries = 0
      this.resetBoard(false)
    }
    if (action === 'forfeit' && this.popup === 'surrender') {
      this.tries = attemptLimit(this.L)
      this.store()
      this.ui.hud()
      this.open('exhausted', false)
    }
    if (action === 'undo') this.undo()
    if (action === 'reset' && !(this.state.done && !this.popup)) this.restart(this.guided && !this.state.done)
    if (action === 'showhint') this.restart(true)
    if (action === 'hint') this.hint()
    if (action === 'next') {
      if (this.endPending) this.end(allDone(d))
      else if (this.L.id === levels.length - 1 || (this.data.clears.every(Boolean) && !allDone(d))) {
        this.home()
        this.chapter = allDone(d) ? chapters.length - 1 : Math.floor(bestNext(d) / PER_CHAPTER)
        this.open('map')
      } else this.load(next(d, this.L.id))
    }
    if (action === 'toggle') {
      d[arg] = !d[arg]
      this.save.save()
      this.sound.sync()
      this.sound.play('click')
      this.ui.options()
    }
    if (action === 'quality') {
      d.quality = arg
      this.save.save()
      this.resize(true)
      this.ui.options()
    }
    if (action === 'fullscreen') {
      try {
        if (document.fullscreenElement) await document.exitFullscreen()
        else await document.documentElement.requestFullscreen()
        this.ui.options()
      } catch {
        this.ui.notice('이 화면에서는 전체 화면을 쓸 수 없어.')
      }
    }
    if (action === 'card') postcard(this)
  }
}
