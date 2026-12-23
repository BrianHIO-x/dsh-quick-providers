/**
 * Five-row pixel field adapted from dsh-claude-style's effort matrix
 * (Copyright (c) 2026 Nwflower, MIT; see LICENSE). Independent twinkle,
 * right-to-left clustered light and a staggered arrival share one canvas.
 */
import { useLayoutEffect, useRef } from 'react'

interface Pixel { x: number; y: number; size: number; fade: number; seed: number; row: number; fraction: number }
const smooth = (value: number): number => {
  const t = Math.max(0, Math.min(1, value))
  return t * t * (3 - 2 * t)
}
function scatter(row: number, col: number): number {
  let hash = Math.imul(row + 1, 0x9e3779b1) ^ Math.imul(col + 1, 0x85ebca6b)
  hash = Math.imul(hash ^ (hash >>> 15), 0x2545f491)
  return ((hash ^ (hash >>> 13)) >>> 0) / 4294967296
}

export function EffortMatrix({ active, width, reveal }: { active: boolean; width: number; reveal: boolean }): JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const wasActive = useRef(active)
  useLayoutEffect(() => {
    const enteringTop = active && !wasActive.current
    wasActive.current = active
    const canvas = canvasRef.current
    if (!active || width <= 0 || canvas === null) return
    const context = canvas.getContext('2d')
    if (context === null) return
    const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1))
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(26 * dpr)
    const gap = Math.max(1, Math.round(dpr))
    const size = Math.max(3, Math.floor((canvas.height - 2 * dpr - gap * 4) / 5))
    const pitch = size + gap
    const columns = Math.max(1, Math.floor((canvas.width + gap) / pitch))
    const left = Math.floor((canvas.width - (columns * size + (columns - 1) * gap)) / 2)
    const top = Math.floor((canvas.height - (5 * size + 4 * gap)) / 2)
    const pixels: Pixel[] = []
    for (let row = 0; row < 5; row += 1) {
      for (let col = 0; col < columns; col += 1) {
        const fraction = columns > 1 ? col / (columns - 1) : 1
        pixels.push({ x: left + col * pitch, y: top + row * pitch, size,
          fade: smooth((fraction - 0.025) / 0.7), seed: scatter(row, col), row, fraction })
      }
    }
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let frame: number | null = null
    let started = performance.now()
    let paintedAt = -Infinity
    let disposed = false
    let revealing = reveal && enteringTop
    let firstRun = true
    let accent = [157, 140, 224]
    let flash = [245, 238, 255]
    const readColours = (): void => {
      const css = getComputedStyle(canvas)
      const rgb = css.color.match(/[0-9.]+/g)?.slice(0, 3).map(Number)
      if (rgb?.length === 3) accent = rgb
      const value = css.getPropertyValue('--qp-apex-flash').trim().replace('#', '')
      if (/^[a-f0-9]{6}$/i.test(value)) flash = [0, 2, 4].map(at => parseInt(value.slice(at, at + 2), 16))
    }
    const draw = (elapsed: number, still: boolean): void => {
      context.clearRect(0, 0, canvas.width, canvas.height)
      for (const pixel of pixels) {
        const arrival = still || !revealing ? 1 : smooth((elapsed - (1 - pixel.fraction) * 0.36 - pixel.seed * 0.05) / 0.24)
        if (arrival === 0 || pixel.fade === 0) continue
        const twinkle = (Math.sin(elapsed * (1.5 + pixel.seed * 0.5) + pixel.seed * 31) + 1) / 2
        const phase = (elapsed / 1.85 + pixel.fraction + pixel.row * 0.035 + pixel.seed * 0.07) % 1
        const stream = Math.max(0, 1 - Math.min(phase, 1 - phase) / 0.09)
          * (pixel.seed > 0.43 ? 1 : 0.15)
        const frontier = Math.max(0, 1 - Math.abs(arrival - 0.55) / 0.4)
        const light = still ? 0.16 + pixel.seed * 0.18
          : Math.min(1, Math.pow(twinkle, 7) * 0.5 + stream * 0.8 + frontier * 0.7)
        const channels = accent.map((base, channel) => Math.round(base + ((flash[channel] ?? base) - base) * light))
        context.globalAlpha = pixel.fade * arrival * (still ? 0.78 : 0.48 + twinkle * 0.22 + stream * 0.3)
        context.fillStyle = 'rgb(' + channels.join(',') + ')'
        context.beginPath()
        context.roundRect(pixel.x, pixel.y, pixel.size, pixel.size, Math.max(1, dpr * 0.65))
        context.fill()
      }
      context.globalAlpha = 1
    }
    const stop = (): void => {
      if (frame !== null) cancelAnimationFrame(frame)
      frame = null
    }
    const tick = (now: number): void => {
      frame = null
      if (disposed) return
      if (document.hidden || reduced.matches) {
        // Media/visibility changes can become observable before their event is
        // delivered; finish with the same static frame as the event handler.
        canvas.dataset.motion = reduced.matches ? 'still' : 'paused'
        revealing = false
        draw(2, true)
        return
      }
      if (now - paintedAt >= 1000 / 30) {
        paintedAt = now
        draw((now - started) / 1000, false)
      }
      frame = requestAnimationFrame(tick)
    }
    const restart = (): void => {
      stop()
      if (disposed) return
      // Returning to the page or changing theme never replays the entrance.
      if (!firstRun) revealing = false
      firstRun = false
      readColours()
      canvas.dataset.motion = reduced.matches ? 'still' : document.hidden ? 'paused' : 'running'
      if (reduced.matches || document.hidden) {
        draw(2, true)
        return
      }
      started = performance.now()
      paintedAt = -Infinity
      draw(0, false)
      frame = requestAnimationFrame(tick)
    }
    const theme = new MutationObserver(restart)
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-ds-dark-theme'] })
    theme.observe(document.body, { attributes: true, attributeFilter: ['class', 'style', 'data-ds-dark-theme'] })
    reduced.addEventListener('change', restart)
    document.addEventListener('visibilitychange', restart)
    restart()
    return () => {
      disposed = true
      stop()
      theme.disconnect()
      reduced.removeEventListener('change', restart)
      document.removeEventListener('visibilitychange', restart)
    }
  }, [active, width, reveal])
  return <canvas ref={canvasRef} className="dsh-qp-effort-matrix" aria-hidden="true" />
}
