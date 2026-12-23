/**
 * The effort slider's graded detent transfer.
 *
 * The knob follows the pointer 1:1 only between rungs; inside each segment it
 * lags near the stops and catches up in the middle, which is what makes a drag
 * read as travel across discrete stops instead of a switch. The curve is
 * t - D·sin(2πt)/2π per segment with D below 1, so it is monotone, fixes every
 * stop, and the release can keep reading the raw pointer position.
 *
 * The formula follows dsh-claude-style's slider (MIT): DETENT = 0.8.
 */

/** Resistance at a stop. 0 is pure 1:1 tracking; must stay below 1. */
export const DETENT = 0.8

/**
 * Map raw pointer travel to knob travel.
 * @param raw - pointer travel in the track's knob-travel units, 0..span.
 * @param span - full knob travel in pixels (track width minus knob width).
 * @param steps - number of rungs on the ladder.
 * @returns the damped knob travel in pixels.
 */
export function dampedTravel(raw: number, span: number, steps: number): number {
  if (steps < 2 || span <= 0) return raw
  const segment = span / (steps - 1)
  const index = Math.floor(raw / segment)
  if (index >= steps - 1) return raw
  const t = (raw - index * segment) / segment
  return (index + t - DETENT * Math.sin(2 * Math.PI * t) / (2 * Math.PI)) * segment
}

/**
 * The rung nearest a raw pointer position: where a release settles.
 * @param raw - pointer travel in pixels, 0..span.
 * @param span - full knob travel in pixels.
 * @param steps - number of rungs on the ladder.
 * @returns the 0-based rung index.
 */
export function nearestIndex(raw: number, span: number, steps: number): number {
  if (steps <= 1) return 0
  const ratio = span <= 0 ? 0 : raw / span
  return Math.max(0, Math.min(steps - 1, Math.round(ratio * (steps - 1))))
}
