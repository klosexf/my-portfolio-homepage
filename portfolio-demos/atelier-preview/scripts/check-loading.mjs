// Check scheduling in isolation. This test does not render the paintings.
import assert from 'node:assert/strict'
import { createQueue } from '../src/loading.js'

let delayed
const requests = []
const jobs = new Map()
const originalSet = globalThis.setTimeout
const originalClear = globalThis.clearTimeout
globalThis.setTimeout = callback => { delayed = callback; return 1 }
globalThis.clearTimeout = () => { delayed = null }
try {
  const queue = createQueue(11, i => {
    requests.push(i)
    return new Promise(resolve => jobs.set(i, resolve))
  }, () => {})
  const finish = async (...indices) => {
    for (const index of indices) jobs.get(index)()
    await new Promise(resolve => setImmediate(resolve))
  }

  // Before the cover can paint, no later panel should hold up its renderer.
  assert.equal(queue.check(-1), false)
  assert.equal(queue.check(-1, 0), false)
  assert.deepEqual(requests, [0])
  await finish(0)
  assert.ok(queue.check(-1))
  queue.anticipate(-1)
  assert.deepEqual(requests, [0])
  const idle = delayed()
  assert.deepEqual(requests, [0, 1])
  assert.ok(queue.check(-0.3))
  assert.equal(queue.check(0.4), false)
  await finish(1)
  await idle
  assert.ok(queue.check(0.4))
  assert.deepEqual(requests, [0, 1])

  // A direct link does not load all the panels in between. A programmed
  // reverse pass waits until it can traverse each of them without stopping.
  assert.equal(queue.check(11), false)
  assert.deepEqual(requests, [0, 1, 11])
  await finish(11)
  assert.ok(queue.check(11))
  assert.equal(queue.check(11, 0), false)
  assert.equal(queue.check(9, 1), false)
  assert.equal(new Set(requests).size, 12)
  assert.equal(requests.length, 12)
  await finish(2, 3, 4, 6, 7, 8, 9, 10)
  assert.equal(queue.check(0, 11), false)
  assert.ok(queue.check(7, 11))
  await finish(5)
  assert.ok(queue.check(11, 0))

  const recent = []
  const next = createQueue(11, async i => { recent.push(i) }, () => {})
  next.anticipate(4)
  next.anticipate(8)
  await delayed()
  assert.deepEqual(recent, [9, 10, 7])
  next.dispose()
  assert.equal(delayed, null)

  // A failure in the background cannot block a different destination.
  let attempts = 0
  const warn = console.warn
  const flaky = createQueue(11, async i => {
    if (i === 7 && ++attempts === 1) throw new Error('offline')
  }, () => {})
  try {
    console.warn = () => {}
    flaky.anticipate(6)
    await delayed()
  } finally {
    console.warn = warn
  }
  assert.ok(flaky.check(8))
  assert.equal(flaky.hasFailure(8), false)
  assert.equal(flaky.check(7), false)
  assert.equal(attempts, 1)
  assert.ok(flaky.hasFailure(8, 6))
  assert.ok(flaky.hasFailure(6.01))
  flaky.retry()
  assert.equal(flaky.check(8, 6), false)
  await finish()
  assert.ok(flaky.check(8, 6))
  assert.equal(attempts, 2)
  assert.equal(flaky.hasFailure(8, 6), false)
} finally {
  globalThis.setTimeout = originalSet
  globalThis.clearTimeout = originalClear
}
console.log('Loading checks passed for cover, lookahead, direct entry, reversal and request sharing.')
