// After a deploy, a tab opened earlier still asks for the old build's page
// files. They no longer exist, so the page stays blank. Vite reports this with
// a `vite:preloadError` event: reload once to get the new build. A second
// failure within RETRY_MS lets the error show instead of reloading in a loop.
const KEY = 'tp-stale-build-reload'
export const RETRY_MS = 10000

export function reloadOnStaleBuild(win = window, storage = win.sessionStorage, now = () => Date.now()) {
  win.addEventListener('vite:preloadError', (event) => {
    let last = 0
    try { last = Number(storage.getItem(KEY)) || 0 } catch { /* storage blocked */ }
    if (now() - last < RETRY_MS) return
    try { storage.setItem(KEY, String(now())) } catch { return }
    event.preventDefault()
    win.location.reload()
  })
}
