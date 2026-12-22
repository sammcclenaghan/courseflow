import assert from 'node:assert/strict'
import { length, meetings, range, slots } from './time.ts'

assert.deepEqual(meetings('Mon Wed 2:30 – 3:20pm'), [{ day: 0, start: 870, end: 920 }, { day: 2, start: 870, end: 920 }])
assert.deepEqual(meetings('Tue 6 – 8:50pm'), [{ day: 1, start: 1080, end: 1250 }])
assert.deepEqual(meetings('Fri 11:30 – 12:20pm'), [{ day: 4, start: 690, end: 740 }])
assert.deepEqual(meetings('Tue 12 – 1:20pm'), [{ day: 1, start: 720, end: 800 }])
assert.deepEqual(meetings('Mon 11:30am – 2:20pm'), [{ day: 0, start: 690, end: 860 }])
assert.deepEqual(meetings('Mon 3:30 – 6:20pm, Mon 8:30 – 11:20pm on Sep 21'), [{ day: 0, start: 930, end: 1100 }])
assert.deepEqual(meetings('Time to be announced'), [])
assert.equal(range(870, 920), '2:30 – 3:20 PM'); assert.equal(range(690, 740), '11:30 AM – 12:20 PM')
assert.equal(range(690, 860), '11:30 AM – 2:20 PM')
assert.equal(length(50), '50 min'); assert.equal(length(170), '2 hr 50 min'); assert.equal(length(120), '2 hr')
assert.deepEqual(slots('Mon Thu 2:30 – 3:20pm, Tue 1:30 – 2:20pm').map(s => [s.start, [...s.days]]), [[870, [0, 3]], [810, [1]]])
console.log('time ok')
