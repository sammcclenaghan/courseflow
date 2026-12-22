import assert from 'node:assert/strict'
import { clusters, days, overlaps, steps, when } from './schedule.ts'

assert.equal(days([0]), 'Mon'); assert.equal(days([0, 3]), 'Mon & Thu'); assert.equal(days([1, 2, 4]), 'Tue, Wed & Fri')
assert.deepEqual(when('Tue Wed Fri 9:30 – 10:20am'), ['Tue, Wed & Fri · 9:30 – 10:20 AM'])
assert.deepEqual(when('Time to be announced'), ['Time to be announced'])
const m = (day: number, start: number, end: number) => ({ day, start, end })
assert.equal(overlaps([m(0, 600, 680)], [m(0, 680, 730)]), false) // back to back is fine
assert.equal(overlaps([m(0, 600, 680)], [m(0, 670, 730)]), true)
assert.equal(overlaps([m(0, 600, 680)], [m(1, 600, 680)]), false)
const r = (start: number, end: number) => ({ start, end })
assert.deepEqual(clusters([r(600, 680), r(680, 730)]).map(c => c.length), [1, 1]) // back to back stays apart
assert.deepEqual(clusters([r(700, 800), r(600, 650), r(640, 710), r(900, 950)]).map(c => c.length), [3, 1]) // a chain is one run
assert.deepEqual(steps('CSC110'), ['Lecture', 'Lab'])
console.log('schedule ok')
