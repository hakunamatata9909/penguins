import { setup } from './session.mjs'
import { levels, solution } from '../src/levels.js'
const mobile = process.argv.includes('mobile')
const { p, goto, click, snap, finish, stroke } = await setup({
  mobile,
  size: mobile ? '390x844' : '1140x734',
})
try {
  await goto()
  await click('start', 820)
  await snap('run-start')
  await stroke(solution(levels[0])[0], {
    check: async () => {
      await p.waitForTimeout(200)
      await snap('run-aim')
    },
  })
  await p.waitForTimeout(674)
  await snap('run-coast')
  await p.waitForTimeout(941)
  await snap('run-end')
  await p.waitForTimeout(1504)
  await snap('run-result')
  console.log(await p.evaluate(() => [a.page, a.popup, a.state, a.sound.ctx?.state]))
  await click('next', 890)
  await snap('run-next')
  console.log(await p.evaluate(() => [a.L.id, a.data.clears, a.state]))
} finally {
  await finish()
}
