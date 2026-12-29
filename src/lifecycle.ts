// The renderer and all its resources belong to exactly one frame loop.
// Only a real WebGL restore event may start a fresh renderer after loss.
export function startLoop(
  canvas: EventTarget,
  frame: FrameRequestCallback,
  release: () => void,
  fallback: () => void,
  restore?: () => void,
) {
  const events = new AbortController()
  const { signal } = events
  const recovery = new AbortController()
  let handle: number
  function tick(now: number) {
    if (signal.aborted) return
    handle = requestAnimationFrame(tick)
    frame(now)
  }
  function stop() {
    if (signal.aborted) return
    events.abort()
    cancelAnimationFrame(handle)
    release()
  }
  function dispose() {
    recovery.abort()
    stop()
  }
  canvas.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault()
      stop()
      fallback()
      if (restore) {
        canvas.addEventListener(
          'webglcontextrestored',
          () => {
            recovery.abort()
            restore()
          },
          { once: true, signal: recovery.signal },
        )
      } else recovery.abort()
    },
    { signal },
  )
  window.addEventListener(
    'pagehide',
    (e) => {
      if (!e.persisted) dispose()
    },
    { signal: recovery.signal },
  )
  handle = requestAnimationFrame(tick)
  return dispose
}
