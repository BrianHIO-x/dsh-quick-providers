/**
 * Discrete reasoning-effort slider for the seat's effort card.
 *
 * The track is the model's own ladder (effortLadder.ts), ordered by strength.
 * The knob follows the pointer continuously through a graded detent transfer
 * (one lagging, catching-up segment per rung), so a drag reads as travel
 * rather than a switch. The nearest rung names the level while the pointer
 * moves; the release settles on that rung and submits exactly once. The
 * committed rung stays on screen until the shared directory projects the new
 * value back, because the projection can trail the select promise. Failures
 * and the 12 second safety timeout fall back to the host value. Cancelling a
 * gesture, pressing Escape, or unmounting never submits.
 *
 * The visual language follows dsh-claude-style's effort picker (MIT): a 26px
 * groove inside a 30px hit area, a 16x30 white knob with a 5px corner, a
 * label-ink fill at 26% and 4px tick dots. The strongest rung swaps the plain
 * fill for the accent dot matrix and gives the knob a tinted glow.
 */
import {
  useCallback, useEffect, useLayoutEffect, useRef, useState,
  type CSSProperties, type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { dampedTravel, nearestIndex } from './detent.ts'
import { EffortMatrix } from './EffortMatrix.tsx'
import { EffortName } from './EffortName.tsx'
import { isTopEffort, type EffortStep } from './effortLadder.ts'

/** Knob width in CSS pixels: the travel and the fill's +8 depend on it. */
const KNOB_WIDTH = 16

/** Longest a committed draft waits for the directory projection. */
const PENDING_ECHO_MS = 12_000

interface PendingCommit {
  readonly index: number
  readonly id: string | undefined
  /** The host value the commit started from; any projection change ends the wait. */
  readonly baseId: string | undefined
}

/** Props supplied by the effort card. */
export interface EffortSliderProps {
  /** Ordered ladder from the model catalog; empty means no reasoning metadata. */
  readonly steps: readonly EffortStep[]
  /** Rung that matches the host's projected effort. */
  readonly hostIndex: number
  /** Host's projected effort id, including undefined for the model default. */
  readonly hostId: string | undefined
  /** Busy, read-only, or otherwise not allowed to submit. */
  readonly disabled: boolean
  /** Submit one rung; true only when the directory accepted the selection. */
  readonly onSubmit: (effortId: string | undefined) => Promise<boolean>
  /** Notifies the parent while a pointer gesture owns the slider. */
  readonly onDragChange?: (dragging: boolean) => void
}

/**
 * Render the effort slider.
 * @param props - ladder, host value, and the parent's submit callback.
 * @returns the label row alone for a single rung, or the full slider.
 */
export function EffortSlider(props: EffortSliderProps): JSX.Element | null {
  const { steps, hostIndex, hostId, disabled, onSubmit } = props
  const count = steps.length

  const [trackWidth, setTrackWidth] = useState(0)
  const [preview, setPreview] = useState<number | null>(null)
  /** Damped pointer travel in pixels while a gesture runs; the knob follows it. */
  const [dragX, setDragX] = useState<number | null>(null)
  const [pending, setPending] = useState<PendingCommit | null>(null)
  const [committing, setCommitting] = useState(false)
  const [dragging, setDragging] = useState(false)
  // Opening a card is a state read, not a change of effort. Motion is enabled
  // only after a real user adjustment, never by the first width measurement.
  const [interacted, setInteracted] = useState(false)

  const trackRef = useRef<HTMLDivElement | null>(null)
  const dragRef = useRef<{ pointerId: number } | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const aliveRef = useRef(true)
  const commitToken = useRef(0)
  const dragChangeRef = useRef<EffortSliderProps['onDragChange']>(undefined)

  useEffect(() => {
    dragChangeRef.current = props.onDragChange
  }, [props.onDragChange])

  const notifyDrag = useCallback((active: boolean): void => {
    dragChangeRef.current?.(active)
  }, [])

  const clearTimer = useCallback((): void => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  /** Drop the committed draft and let the host value show again. */
  const clearPending = useCallback((): void => {
    commitToken.current += 1
    clearTimer()
    setPending(null)
  }, [clearTimer])

  const startTimer = useCallback((): void => {
    clearTimer()
    timerRef.current = setTimeout(() => {
      timerRef.current = null
      // The host never confirmed; stop showing a draft nobody can vouch for.
      commitToken.current += 1
      setPending(null)
      setCommitting(false)
    }, PENDING_ECHO_MS)
  }, [clearTimer])

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      clearTimer()
      dragRef.current = null
      notifyDrag(false)
    }
  }, [clearTimer, notifyDrag])

  // The track's width is the travel's ruler; the card is portaled and can be
  // laid out after the first paint, so observe it rather than reading once.
  useLayoutEffect(() => {
    const track = trackRef.current
    if (track === null) return
    const update = (): void => { setTrackWidth(track.clientWidth) }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(track)
    return () => { observer.disconnect() }
  }, [count])

  // A projection change confirms the commit or comes from another surface.
  // Either way the draft is over; the host value is authoritative again.
  useEffect(() => {
    if (pending !== null && hostId !== pending.baseId) clearPending()
  }, [hostId, pending, clearPending])

  const clamp = (index: number): number => Math.max(0, Math.min(count - 1, index))
  const pendingIndex = pending === null ? null : clamp(pending.index)
  const shownIndex = count === 0 ? 0 : clamp(preview ?? pendingIndex ?? hostIndex)
  const shownName = count === 0 ? '' : steps[shownIndex]?.name ?? ''
  const apex = isTopEffort(steps, shownIndex)
  const locked = disabled || committing

  const span = Math.max(0, trackWidth - KNOB_WIDTH)
  const xForIndex = (index: number): number => count < 2 ? 0 : (index / (count - 1)) * span
  const committedX = xForIndex(shownIndex)
  const visualX = dragging ? (dragX ?? committedX) : committedX
  const fillWidth = count === 0 ? 0 : visualX + KNOB_WIDTH / 2

  /** Raw pointer travel (knob-centre units) and the rung nearest to it. */
  const readPointer = (clientX: number): { raw: number; index: number } => {
    const track = trackRef.current
    if (track === null || count < 2) return { raw: 0, index: 0 }
    const rect = track.getBoundingClientRect()
    const raw = Math.max(0, Math.min(span, clientX - rect.left - KNOB_WIDTH / 2))
    return { raw, index: nearestIndex(raw, span, count) }
  }

  const releaseCapture = (pointerId: number): void => {
    const track = trackRef.current
    if (track !== null && track.hasPointerCapture(pointerId)) {
      try {
        track.releasePointerCapture(pointerId)
      } catch {
        // The pointer may already be gone; the draft is cancelled either way.
      }
    }
  }

  const cancelDrag = useCallback((): void => {
    const drag = dragRef.current
    if (drag === null) return
    dragRef.current = null
    releaseCapture(drag.pointerId)
    setDragging(false)
    setPreview(null)
    setDragX(null)
    notifyDrag(false)
  }, [notifyDrag])

  const commit = useCallback((rawIndex: number): void => {
    if (disabled || committing || count < 2) return
    const index = clamp(rawIndex)
    const effortId = steps[index]?.id
    const baseline = pending === null ? hostId : pending.id
    // Same rung: no request, no draft, no flicker.
    if (effortId === baseline) return
    const token = ++commitToken.current
    setPending({ index, id: effortId, baseId: hostId })
    startTimer()
    setCommitting(true)
    void (async () => {
      let ok = false
      try {
        ok = await onSubmit(effortId)
      } catch {
        ok = false
      }
      if (!aliveRef.current) return
      setCommitting(false)
      // A newer commit, a projection echo, or the timeout already replaced this one.
      if (token !== commitToken.current) return
      if (!ok) clearPending()
    })()
  }, [disabled, committing, count, steps, pending, hostId, onSubmit, startTimer, clearPending])

  // Busy or revoked access during a gesture cancels the draft without submitting.
  useEffect(() => {
    if (disabled) cancelDrag()
  }, [disabled, cancelDrag])

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (locked || count < 2) return
    if (event.pointerType === 'mouse' && event.button !== 0) return
    event.preventDefault()
    setInteracted(true)
    event.currentTarget.focus()
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // A synthetic pointer without capture still works inside the track.
    }
    dragRef.current = { pointerId: event.pointerId }
    setDragging(true)
    notifyDrag(true)
    const at = readPointer(event.clientX)
    setPreview(at.index)
    setDragX(dampedTravel(at.raw, span, count))
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>): void => {
    const drag = dragRef.current
    if (drag === null || drag.pointerId !== event.pointerId) return
    const at = readPointer(event.clientX)
    setPreview(at.index)
    setDragX(dampedTravel(at.raw, span, count))
  }

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>): void => {
    const drag = dragRef.current
    if (drag === null || drag.pointerId !== event.pointerId) return
    const at = readPointer(event.clientX)
    dragRef.current = null
    releaseCapture(event.pointerId)
    setDragging(false)
    setPreview(null)
    setDragX(null)
    notifyDrag(false)
    // The release settles on the pointer's final rung, exactly once.
    commit(at.index)
  }

  const onPointerCancel = (event: ReactPointerEvent<HTMLDivElement>): void => {
    const drag = dragRef.current
    if (drag === null || drag.pointerId !== event.pointerId) return
    cancelDrag()
  }

  const onLostPointerCapture = (): void => {
    // Capture lost before the release (OS gesture, element replacement):
    // drop the draft rather than committing a stale position.
    if (dragRef.current !== null) cancelDrag()
  }

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'Escape') {
      if (dragRef.current !== null) {
        event.preventDefault()
        event.stopPropagation()
        cancelDrag()
      }
      return
    }
    if (locked || count < 2) return
    let next: number
    if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') next = shownIndex - 1
    else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') next = shownIndex + 1
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = count - 1
    else return
    event.preventDefault()
    event.stopPropagation()
    setInteracted(true)
    commit(next)
  }

  if (count === 0) return null

  const head = (
    <div className="dsh-qp-effort-head">
      <span className="dsh-qp-effort-label">推理等级</span>
      <EffortName name={shownName} index={shownIndex} apex={apex} />
    </div>
  )

  if (count === 1) {
    return (
      <div className="dsh-qp-effort" data-apex={apex ? 'true' : undefined} data-single="true">
        {head}
      </div>
    )
  }

  const knobStyle = { translate: Math.round(visualX) + 'px' } as CSSProperties

  return (
    <div
      className="dsh-qp-effort"
      data-apex={apex ? 'true' : undefined}
      data-disabled={locked ? 'true' : undefined}
      data-dragging={dragging ? 'true' : undefined}
      data-interacted={interacted ? 'true' : undefined}
    >
      {head}
      <div className="dsh-qp-effort-ends" aria-hidden="true">
        <span>更快</span>
        <span>更强</span>
      </div>
      <div
        ref={trackRef}
        className="dsh-qp-effort-track"
        role="slider"
        tabIndex={0}
        aria-label="推理等级"
        aria-valuemin={0}
        aria-valuemax={count - 1}
        aria-valuenow={shownIndex}
        aria-valuetext={shownName}
        aria-disabled={locked || undefined}
        title="拖动调整推理等级"
        style={{ touchAction: 'none' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onLostPointerCapture={onLostPointerCapture}
        onKeyDown={onKeyDown}
      >
        <span className="dsh-qp-effort-groove" aria-hidden="true" />
        <span className="dsh-qp-effort-fill" style={{ width: fillWidth + 'px' }} aria-hidden="true" />
        <span className="dsh-qp-effort-ticks" aria-hidden="true">
          {steps.map((step, index) => (
            <span
              className="dsh-qp-effort-tick"
              key={(step.id ?? 'default') + '-' + index}
              style={{ left: (xForIndex(index) + KNOB_WIDTH / 2) + 'px' }}
            />
          ))}
        </span>
        <EffortMatrix active={apex} width={trackWidth} reveal={interacted} />
        <span className="dsh-qp-effort-knob" style={knobStyle} aria-hidden="true" />
      </div>
    </div>
  )
}
