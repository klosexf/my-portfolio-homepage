// A numbered stop owns its painting and the props needed to enter it.
// A direct link needs just its destination. A programmed move must have
// every intermediate stop ready *before* the original scroll clock starts.
export function createQueue(last, load, changed) {
  const ready = new Set()
  const pending = new Map()
  const failed = new Map()
  let remembered = -2
  let timer = 0

  function request(index) {
    if (ready.has(index) || failed.has(index)) return
    if (!pending.has(index)) {
      const job = load(index).then(
        () => ready.add(index),
        error => {
          console.warn('Could not prepare scene', index, error)
          failed.set(index, error)
        },
      ).finally(() => {
        pending.delete(index)
        changed()
      })
      pending.set(index, job)
    }
    return pending.get(index)
  }

  function check(from, to = from) {
    const first = Math.max(0, Math.floor(Math.min(from, to)))
    const end = Math.min(last, Math.max(0, Math.ceil(Math.max(from, to))))
    let complete = true
    for (let i = first; i <= end; i++) {
      if (ready.has(i)) continue
      request(i)
      complete = false
    }
    return complete
  }

  function anticipate(p) {
    const at = Math.floor(p)
    if (remembered === at) return
    remembered = at
    clearTimeout(timer)
    // Leave the first painting frame and a newly arrived chapter alone.
    // A click, swipe or deep link can bypass the idle delay at any time.
    timer = setTimeout(async () => {
      for (const i of [at + 1, at + 2, at - 1]) {
        if (at !== remembered) return
        if (i > 0 && i <= last) await request(i)
      }
    }, at < 0 ? 550 : 120)
  }

  function retry() {
    failed.clear()
    changed()
  }
  return {
    check, anticipate, retry,
    hasFailure(from, to = from) {
      const start = Math.floor(Math.min(from, to))
      const end = Math.max(0, Math.ceil(Math.max(from, to)))
      for (const i of failed.keys()) if (i >= start && i <= end) return true
      return false
    },
    dispose() { remembered = -2; clearTimeout(timer) },
  }
}
