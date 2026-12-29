// A lost context ends this instance. A persisted pagehide can resume intact.
export function startLoop(
  canvas: EventTarget,
  frame: FrameRequestCallback,
  release: () => void,
  fallback: () => void,
) {
  const events = new AbortController()
  const { signal } = events
  let handle: number
  function tick(now: number) {
    if (signal.aborted) return
    handle = requestAnimationFrame(tick)
    frame(now)
  }
  function dispose() {
    if (signal.aborted) return
    events.abort()
    cancelAnimationFrame(handle)
    release()
  }
  canvas.addEventListener(
    'webglcontextlost',
    () => {
      dispose()
      fallback()
    },
    { signal },
  )
  window.addEventListener(
    'pagehide',
    (e) => {
      if (!e.persisted) dispose()
    },
    { signal },
  )
  handle = requestAnimationFrame(tick)
  return dispose
}
