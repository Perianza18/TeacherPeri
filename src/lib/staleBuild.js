// After a deploy, a tab opened earlier still asks for the old build's page
// files. They no longer exist, so the page stays blank. Vite reports this with
// a `vite:preloadError` event: reload once to get the new build. A second
// failure within RETRY_MS lets the error show instead of reloading in a loop.
const KEY = 'tp-stale-build-reload'
export const RETRY_MS = 10000

export function reloadOnStaleBuild(win = window, storage, now = () => Date.now()) {
  win.addEventListener('vite:preloadError', (event) => {
    // Reading win.sessionStorage throws when the browser blocks storage, so it
    // stays inside the try: without a record of the last try, do not reload.
    try {
      const store = storage ?? win.sessionStorage
      const last = Number(store.getItem(KEY)) || 0
      if (now() - last < RETRY_MS) return
      store.setItem(KEY, String(now()))
    } catch { return }
    event.preventDefault()
    win.location.reload()
  })
}
