import assert from 'node:assert/strict'
import { days, lanes, overlaps, steps, when } from './schedule.ts'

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
assert.deepEqual(steps('CSC110'), ['Lecture', 'Lab'])
console.log('schedule ok')
