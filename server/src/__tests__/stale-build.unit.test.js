import { describe, expect, it } from 'vitest'
import { RETRY_MS, reloadOnStaleBuild } from '../../../src/lib/staleBuild.js'

function fakeWindow() {
  const listeners = {}
  const store = new Map()
  const win = {
    reloads: 0,
    addEventListener: (name, fn) => { listeners[name] = fn },
    location: { reload: () => { win.reloads += 1 } },
    fire: () => { const event = { prevented: false, preventDefault() { this.prevented = true } }; listeners['vite:preloadError'](event); return event },
  }
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }
  return { win, storage }
}

describe('reload after a deploy', () => {
  it('reloads once when an old build file is missing, and not again right away', () => {
    const { win, storage } = fakeWindow()
    let time = 1_000_000
    reloadOnStaleBuild(win, storage, () => time)
    expect(win.fire().prevented).toBe(true)
    expect(win.reloads).toBe(1)
    time += RETRY_MS - 1
    expect(win.fire().prevented).toBe(false)
    expect(win.reloads).toBe(1)
    time += 2
    win.fire()
    expect(win.reloads).toBe(2)
  })

  it('does not reload when it cannot remember the last try', () => {
    const { win } = fakeWindow()
    const blocked = { getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('blocked') } }
    reloadOnStaleBuild(win, blocked, () => 5)
    expect(win.fire().prevented).toBe(false)
    expect(win.reloads).toBe(0)
  })

  it('starts and does not reload when the browser denies access to storage', () => {
    const { win } = fakeWindow()
    Object.defineProperty(win, 'sessionStorage', { get() { throw new Error('denied') } })
    expect(() => reloadOnStaleBuild(win)).not.toThrow()
    expect(win.fire().prevented).toBe(false)
    expect(win.reloads).toBe(0)
  })
})
