import assert from 'node:assert/strict'
import { days, lanes, overlaps, stack, steps, when } from './schedule.ts'

assert.equal(days([0]), 'Mon'); assert.equal(days([0, 3]), 'Mon & Thu'); assert.equal(days([1, 2, 4]), 'Tue, Wed & Fri')
assert.deepEqual(when('Tue Wed Fri 9:30 – 10:20am'), ['Tue, Wed & Fri · 9:30 – 10:20 AM'])
assert.deepEqual(when('Time to be announced'), ['Time to be announced'])
const m = (day: number, start: number, end: number) => ({ day, start, end })
assert.equal(overlaps([m(0, 600, 680)], [m(0, 680, 730)]), false) // back to back is fine
assert.equal(overlaps([m(0, 600, 680)], [m(0, 670, 730)]), true)
assert.equal(overlaps([m(0, 600, 680)], [m(1, 600, 680)]), false)
const r = (start: number, end: number) => ({ start, end })
const laid = (...items: ReturnType<typeof r>[]) => lanes(items).map(x => [x.lane, x.of])
assert.deepEqual(laid(r(600, 680), r(680, 730)), [[0, 1], [0, 1]]) // back to back: each has the whole width
assert.deepEqual(laid(r(700, 800), r(600, 650), r(640, 710), r(900, 950)), [[0, 2], [1, 2], [0, 2], [0, 1]]) // a chain shares, and reuses a freed lane
assert.deepEqual(laid(r(600, 700), r(600, 700), r(600, 700)), [[0, 3], [1, 3], [2, 3]])
const cards = (...items: ReturnType<typeof r>[]) => stack(items, 0.5).map(x => [x.left, x.text, x.right, x.small])
assert.deepEqual(cards(r(600, 680)), [[0, 1, 1, false]]) // alone: the whole day
assert.deepEqual(cards(r(690, 740), r(690, 740)), [[0, 0.5, 0.7, false], [0.5, 1, 1, true]]) // same time: the first tucks under and keeps its time, the second is small
assert.deepEqual(cards(r(600, 740), r(690, 740)), [[0, 1, 1, false], [0.5, 1, 1, false]]) // starts well after: the first keeps the whole day
assert.deepEqual(cards(r(690, 740), r(690, 740), r(690, 740)).map(c => c[3]), [false, true, true])
assert.deepEqual(cards(r(630, 740), r(690, 740), r(690, 740)).map(c => c[3]), [false, false, true]) // the second's time isn't the first's
assert.deepEqual(steps('CSC110'), ['Lecture', 'Lab'])
console.log('schedule ok')
