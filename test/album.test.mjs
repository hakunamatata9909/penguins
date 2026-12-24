import test from 'node:test'
import assert from 'node:assert/strict'
import { load } from '../src/store.js'
import { albumFor, photoFor, FIRST_PHOTO, LAST_PHOTO } from '../src/album.js'
import { MAIN, PER_CHAPTER } from '../src/levels.js'

test('postcards require every course, not a particular number of stars', () => {
  const d = load(null)
  assert.equal(albumFor(d).length, 0)
  d.clears.fill(7, 0, PER_CHAPTER - 1)
  assert.equal(photoFor(d, 0).open, false)
  d.clears[PER_CHAPTER - 1] = 1
  assert.equal(albumFor(d).length, 1)
  assert.equal(photoFor(d, 0).stars, 13)
  d.clears.fill(1, PER_CHAPTER, MAIN)
  d.clears.fill(1, MAIN + PER_CHAPTER)
  assert.deepEqual(
    albumFor(d).map((p) => p.id),
    [0, 1, 2, 4, FIRST_PHOTO],
  )
  assert.equal(photoFor(d, FIRST_PHOTO).kids, 66)
  assert.equal(photoFor(d, LAST_PHOTO).open, false)
  assert.equal(photoFor(d, -1), null)
  assert.equal(photoFor(d, NaN), null)
})
test('the original reunion remains replayable and distinct from the all-stars portrait', () => {
  const d = load({ v: 1, clears: Array(30).fill(7), ending: true, mastered: true })
  const old = JSON.stringify(d)
  const pages = albumFor(d)
  assert.equal(new Set(pages.map((p) => p.file)).size, 7)
  assert.equal(pages[FIRST_PHOTO].stars, 45)
  assert.equal(pages[FIRST_PHOTO].kids, 66)
  assert.equal(pages[LAST_PHOTO].stars, 75)
  assert.equal(pages[LAST_PHOTO].kids, 116)
  assert.equal(
    pages.slice(0, 5).reduce((n, p) => n + p.kids, 0),
    116,
  )
  assert.equal(JSON.stringify(d), old)
  d.clears[0] = 3
  assert.equal(albumFor(d).length, 6)
})
