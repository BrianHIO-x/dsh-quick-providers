/**
 * The composer's model seat: one 28px shared box in the right-hand tool row.
 *
 * The box holds two independent hit areas — the model name and, when the
 * current model declares reasoning levels, the level in force. Both open
 * compact cards anchored to the box's right edge and opening upward; the
 * cards are portaled to the document body because the docked composer
 * contains fixed overlays. The model card's "more models" step opens a
 * second card beside it (to its left when the viewport is tight); on narrow
 * screens the same card drills in instead.
 *
 * Everything the seat shows comes from the session's shared ModelDirectory:
 * one catalog, one current selection, one pending/failure surface. A model
 * choice submits through that directory and closes the card; an effort choice
 * keeps its card open for the next nudge.
 */
import {
  useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore,
  type CSSProperties, type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import { createPortal } from 'react-dom'
import type {} from '@deepseek-ai/dsh-api-remote-access/client'
import type {} from '@deepseek-ai/dsh-api-session-controller/client'
import type { ModelCatalogModel, ModelSelection } from '@deepseek-ai/dsh-api-session-controller/types'
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import type {} from '@deepseek-ai/dsh-client-ui-model-selection/client'
import type {} from '@deepseek-ai/dsh-client-ui-session/client'
import type { InjectFace, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import { EffortSlider } from './EffortSlider.tsx'
import { effortLadder, isTopEffort } from './effortLadder.ts'
import { levelOneSections } from './levelOne.ts'
import {
  catalogSettled, effortLabel, effectiveEffort, findModel,
  manageProviders, mergeFavorites, providerDisplayName,
  sameRoute, searchAllGroups, selectionEquals, selectionForEffort, selectionForModel,
  toggleFavorite,
} from './logic.ts'
import { EMPTY_PREFERENCES, PREFERENCES_KEY, type Preferences } from './preferences.ts'
import type { ModelSeatInjected } from './types.ts'

type ModelSeatProps = PropsRuntime<'conversation.input.model'> & InjectFace<ModelSeatInjected>

/** The card in force. The two cards are mutually exclusive. */
type Panel = 'model' | 'effort'

const EMPTY_TEAM_STORE = {
  getSnapshot: () => null,
  subscribe: (_listener: () => void) => () => {},
}

/** Which step the model card shows. */
type Pane = 'level-one' | 'more' | 'manage'

/** Hover intent, in milliseconds. */
const OPEN_DELAY_MODEL = 150
/** Long enough to cross the 6px seam between the two model cards. */
const CLOSE_DELAY = 220
/** Below this width the model card drills in instead of opening a side card. */
const NARROW_WIDTH = 560
/** Compact-row geometry, mirrored in styles.ts. */
const CARD_GAP = 6

/** One card's fixed geometry, measured from the shared box. */
interface PopoverGeometry {
  readonly right: number
  readonly bottom: number
  readonly maxHeight: number
}

/** One measured side-card position. */
interface SideGeometry {
  readonly left: number
  readonly top: number
  readonly maxHeight: number
}

function ChevronRight(): JSX.Element {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
      <path d="M6 3.6 10.4 8 6 12.4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function ChevronLeft(): JSX.Element {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
      <path d="M10 3.6 5.6 8 10 12.4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function CheckMark(): JSX.Element {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
      <path d="M3.4 8.3 6.3 11.3 12.7 4.8" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function Spinner(): JSX.Element {
  return <span className="dsh-qp-spinner" aria-hidden="true" />
}

/**
 * One compact single-line catalog row: name and the selected/pending mark.
 */
function ModelRow(props: {
  readonly groupId: string
  readonly model: ModelCatalogModel
  readonly selected: boolean
  readonly pending: boolean
  readonly disabled: boolean
  readonly onPick: (groupId: string, model: ModelCatalogModel) => void
}): JSX.Element {
  const { groupId, model, selected, pending, disabled, onPick } = props
  return (
    <button
      type="button"
      role="option"
      aria-selected={selected}
      className="dsh-qp-row"
      data-selected={selected ? 'true' : undefined}
      data-qp-autofocus={selected ? 'true' : undefined}
      disabled={disabled}
      title={model.name}
      onClick={() => { onPick(groupId, model) }}
    >
      <span className="dsh-qp-row-main">
        <span className="dsh-qp-row-name">{model.name}</span>
      </span>
      <span className="dsh-qp-row-tail" data-pending={pending ? 'true' : undefined}>
        {pending ? <Spinner /> : selected ? <CheckMark /> : null}
      </span>
    </button>
  )
}

function friendlyError(error: { readonly code: string; readonly message: string }): string {
  if (error.code === 'session/writer-held') return '会话正在写入，暂时无法切换模型，请稍后重试。'
  if (error.code === 'remote-access/denied' || error.code === 'forbidden') return '当前连接没有切换模型的权限。'
  const message = error.message.trim() === '' ? '未知错误' : error.message
  return '切换失败：' + message + '（' + error.code + '）'
}

/**
 * Render the composer model seat.
 * @param props - owner share (locked) plus the injected shared-directory face;
 *   the standard Session share supplies the access hook.
 * @returns the shared box and, while open, its portaled card(s).
 */
export function ModelSeat(props: ModelSeatProps): JSX.Element | null {
  const { locked, useAccess, available, directory, load, select, preferences, team } = props
  const state = useSyncExternalStore(
    useCallback(listener => directory.subscribe(listener), [directory]),
    useCallback(() => directory.getSnapshot(), [directory]),
  )
  const allowed = useAccess('session/selectModel')
  const teamStore = team?.store ?? EMPTY_TEAM_STORE
  const teamState = useSyncExternalStore(
    useCallback(listener => teamStore.subscribe(listener), [teamStore]),
    useCallback(() => teamStore.getSnapshot(), [teamStore]),
  )

  const [panel, setPanel] = useState<Panel | null>(null)
  const [pane, setPane] = useState<Pane>('level-one')
  const [openBy, setOpenBy] = useState<'hover' | 'click'>('click')
  const [query, setQuery] = useState('')
  const [prefs, setPrefs] = useState<Preferences>(EMPTY_PREFERENCES)
  const [prefsConfigured, setPrefsConfigured] = useState(false)
  const [prefsReady, setPrefsReady] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [selectionError, setSelectionError] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const [narrow, setNarrow] = useState<boolean>(() => window.innerWidth <= NARROW_WIDTH)
  const [geometry, setGeometry] = useState<PopoverGeometry | null>(null)
  const [sideGeometry, setSideGeometry] = useState<SideGeometry | null>(null)
  const [dragging, setDragging] = useState(false)
  const [teamSaving, setTeamSaving] = useState(false)
  const [optimisticTeam, setOptimisticTeam] = useState<boolean | null>(null)
  const [teamPulse, setTeamPulse] = useState(0)

  const boxRef = useRef<HTMLSpanElement | null>(null)
  const modelTriggerRef = useRef<HTMLButtonElement | null>(null)
  const effortTriggerRef = useRef<HTMLButtonElement | null>(null)
  const modelCardRef = useRef<HTMLDivElement | null>(null)
  const effortCardRef = useRef<HTMLDivElement | null>(null)
  const sideCardRef = useRef<HTMLDivElement | null>(null)

  const openTimer = useRef<number | null>(null)
  const closeTimer = useRef<number | null>(null)
  /** Whether the latest load/select failure owns the directory error slot. */
  const lastActionRef = useRef<'load' | 'select'>('load')
  const draggingRef = useRef(false)
  const aliveRef = useRef(true)
  const inFlightRef = useRef(false)
  const requestSeq = useRef(0)
  const lastSubmitKindRef = useRef<'model' | 'effort'>('model')
  const lastSelectionRef = useRef<ModelSelection | null>(null)
  const lastTriggerRef = useRef<Panel>('model')

  const blocked = locked || !allowed
  const busy = state.status === 'selecting' || state.pending !== null
  const currentInfo = useMemo(() => findModel(state.groups, state.current), [state.groups, state.current])
  const currentEffort = currentInfo === undefined
    ? undefined
    : effectiveEffort(state.current, currentInfo.group.id, currentInfo.model)
  const currentEffortLabel = currentInfo === undefined ? '' : effortLabel(currentInfo.model, currentEffort)
  const currentLadder = useMemo(
    () => currentInfo === undefined
      ? { steps: [], index: 0 }
      : effortLadder(currentInfo.model, currentEffort),
    [currentInfo, currentEffort],
  )
  // A different route or a different legal ladder is a different question:
  // remounting the slider drops any draft and pointer capture from the old one.
  const ladderKey = currentInfo === undefined
    ? ''
    : currentInfo.group.id + '\u0000' + currentInfo.model.id + '\u0000'
      + currentLadder.steps.map(step => step.id ?? '\u0001').join('\u0000')
  const hasReasoning = currentInfo !== undefined && currentInfo.model.reasoning !== undefined
  const levelOne = useMemo(
    () => levelOneSections(state.groups, prefs.favorites, prefsConfigured || prefs.favorites.length > 0),
    [state.groups, prefs.favorites, prefsConfigured],
  )
  const searchResults = useMemo(() => searchAllGroups(state.groups, query), [state.groups, query])
  const manageRows = useMemo(
    () => manageProviders(state, prefs.favorites),
    [state.groups, state.failures, prefs.favorites],
  )
  const favoriteSet = useMemo(() => new Set(prefs.favorites), [prefs.favorites])
  const settled = catalogSettled(state)
  const modelText = currentInfo !== undefined
    ? currentInfo.model.name
    : state.current !== null
      ? state.current.model
      : state.status === 'loading'
        ? '加载中…'
        : '选择模型'

  const clearOpenTimer = useCallback((): void => {
    if (openTimer.current !== null) {
      clearTimeout(openTimer.current)
      openTimer.current = null
    }
  }, [])

  const clearCloseTimer = useCallback((): void => {
    if (closeTimer.current !== null) {
      clearTimeout(closeTimer.current)
      closeTimer.current = null
    }
  }, [])

  const clearTimers = useCallback((): void => {
    clearOpenTimer()
    clearCloseTimer()
  }, [clearOpenTimer, clearCloseTimer])

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      clearTimers()
      draggingRef.current = false
    }
  }, [clearTimers])

  useEffect(() => {
    if (!available) return
    lastActionRef.current = 'load'
    load()
  }, [available, load])

  useEffect(() => {
    const result = preferences.load()
    if (!aliveRef.current) return
    setPrefs(result.preferences)
    let hasStored = false
    try { hasStored = window.localStorage.getItem(PREFERENCES_KEY) !== null } catch { hasStored = false }
    setPrefsConfigured(hasStored || result.preferences.favorites.length > 0 || result.issue === 'corrupt')
    setPrefsReady(true)
    if (result.issue === 'corrupt') setNotice('本地偏好数据已损坏，已重置为空。')
    else if (result.issue === 'unavailable') setNotice('无法读取本地偏好，本次选择仅在当前页面有效。')
  }, [preferences])

  useEffect(() => {
    const update = (): void => { setNarrow(window.innerWidth <= NARROW_WIDTH) }
    window.addEventListener('resize', update)
    return () => { window.removeEventListener('resize', update) }
  }, [])

  const measure = useCallback((): void => {
    const box = boxRef.current
    if (box === null) return
    const rect = box.getBoundingClientRect()
    setGeometry({
      right: Math.max(8, window.innerWidth - rect.right),
      bottom: Math.max(8, window.innerHeight - rect.top + CARD_GAP),
      maxHeight: Math.max(0, rect.top - CARD_GAP - 8),
    })
  }, [])

  useLayoutEffect(() => {
    if (panel === null) {
      setGeometry(null)
      return
    }
    measure()
    const update = (): void => { measure() }
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    return () => {
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
    }
  }, [panel, measure])

  // The side card hugs the model card: to its right normally, to its left when
  // the viewport cannot hold it there. It is rendered hidden for one layout
  // pass while its real width is measured.
  useLayoutEffect(() => {
    if (panel !== 'model' || narrow || pane === 'level-one') {
      setSideGeometry(null)
      return
    }
    const modelCard = modelCardRef.current
    const sideCard = sideCardRef.current
    if (modelCard === null || sideCard === null) return
    const modelRect = modelCard.getBoundingClientRect()
    const sideWidth = sideCard.offsetWidth
    const margin = 8
    const right = modelRect.right + CARD_GAP
    const fitsRight = right + sideWidth <= window.innerWidth - margin
    const left = fitsRight
      ? right
      : Math.max(margin, modelRect.left - CARD_GAP - sideWidth)
    // Grow upward from the main card bottom instead of using only the short
    // strip below its top beside the bottom composer.
    const desiredHeight = Math.min(520, window.innerHeight - margin * 2)
    const top = Math.max(margin, Math.min(
      modelRect.bottom - desiredHeight,
      window.innerHeight - desiredHeight - margin,
    ))
    setSideGeometry({
      left,
      top,
      maxHeight: Math.max(0, window.innerHeight - top - margin),
    })
  }, [panel, narrow, pane, geometry, levelOne, searchResults, manageRows])

  const closePanel = useCallback((restoreFocus: boolean): void => {
    clearTimers()
    setPanel(null)
    setPane('level-one')
    setQuery('')
    setSelectionError(null)
    if (restoreFocus) {
      const trigger = lastTriggerRef.current === 'effort' ? effortTriggerRef.current : modelTriggerRef.current
      queueMicrotask(() => { trigger?.focus() })
    }
  }, [clearTimers])

  const openPanel = useCallback((next: Panel, by: 'hover' | 'click'): void => {
    if (blocked || !available) return
    clearTimers()
    lastTriggerRef.current = next
    if (panel === next) {
      if (by === 'click') {
        // A hover-opened card stays open when the trigger is pressed: the press
        // only takes ownership, so the next click closes it. A click-opened card
        // toggles on the second click. Touch has no hover, so its first tap opens.
        if (openBy === 'hover') setOpenBy('click')
        else closePanel(true)
      }
      return
    }
    setSelectionError(null)
    setAnnouncement('')
    setPanel(next)
    setOpenBy(by)
    if (next === 'model') {
      setPane('level-one')
      setQuery('')
      if (state.status === 'idle') {
        lastActionRef.current = 'load'
        load()
      }
    }
  }, [blocked, available, clearTimers, panel, closePanel, state.status, load, openBy])

  const scheduleOpen = useCallback((next: Panel): void => {
    // Only the primary model menu keeps hover intent. Click-owned cards must
    // not be replaced by an incidental pass over the model label.
    if (next !== 'model' || blocked || !available
      || panel === 'effort' || (panel !== null && openBy === 'click')) return
    clearCloseTimer()
    if (panel === next) return
    clearOpenTimer()
    // A card is already open: switching follows the pointer at once, so the
    // reader never waits twice.
    if (panel !== null) {
      openPanel(next, 'hover')
      return
    }
    openTimer.current = window.setTimeout(() => {
      openTimer.current = null
      openPanel(next, 'hover')
    }, OPEN_DELAY_MODEL)
  }, [blocked, available, clearCloseTimer, clearOpenTimer, panel, openPanel, openBy])

  const hoveredCard = useCallback((): boolean => {
    for (const element of [boxRef.current, modelCardRef.current, sideCardRef.current, effortCardRef.current]) {
      if (element !== null && element.matches(':hover')) return true
    }
    return false
  }, [])

  const scheduleClose = useCallback((): void => {
    clearOpenTimer()
    clearCloseTimer()
    if (draggingRef.current || openBy === 'click' || panel === 'effort' || pane !== 'level-one') return
    closeTimer.current = window.setTimeout(() => {
      closeTimer.current = null
      if (draggingRef.current || hoveredCard()) return
      closePanel(false)
    }, CLOSE_DELAY)
  }, [clearOpenTimer, clearCloseTimer, hoveredCard, closePanel, openBy, panel, pane])

  const cancelClose = useCallback((): void => {
    clearCloseTimer()
  }, [clearCloseTimer])

  // Click outside closes without stealing the click from the page.
  useEffect(() => {
    if (panel === null) return
    const onPointerDown = (event: PointerEvent): void => {
      const target = event.target
      if (!(target instanceof Node)) return
      for (const element of [boxRef.current, modelCardRef.current, sideCardRef.current, effortCardRef.current]) {
        if (element !== null && element.contains(target)) return
      }
      closePanel(false)
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    return () => { document.removeEventListener('pointerdown', onPointerDown, true) }
  }, [panel, closePanel])

  // Escape closes; the slider owns Escape while a gesture holds the pointer.
  useEffect(() => {
    if (panel === null) return
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return
      if (draggingRef.current) return
      event.preventDefault()
      event.stopPropagation()
      closePanel(true)
    }
    document.addEventListener('keydown', onKeyDown, true)
    return () => { document.removeEventListener('keydown', onKeyDown, true) }
  }, [panel, closePanel])

  // Move focus into a click/keyboard-opened card. Hover must never move it.
  useLayoutEffect(() => {
    if (panel === null || openBy !== 'click') return
    const card = panel === 'model' ? modelCardRef.current : effortCardRef.current
    if (card === null) return
    const target = card.querySelector<HTMLElement>('[data-qp-autofocus]')
      ?? card.querySelector<HTMLElement>('input:not([disabled]), button:not([disabled]), [role="slider"]')
    target?.focus({ preventScroll: true })
  }, [panel, pane, openBy, prefsReady, narrow])

  // Locked, revoked access, or a lost session closes the card immediately.
  useEffect(() => {
    if (panel !== null && (blocked || !available)) closePanel(false)
  }, [panel, blocked, available, closePanel])

  // An effort failure belongs to the route that produced it. If the native
  // selector or another surface moves the route, the stale retry must not put
  // the model back; drop the error instead of offering a dangerous retry.
  useEffect(() => {
    if (selectionError === null || lastSubmitKindRef.current !== 'effort') return
    const failed = lastSelectionRef.current
    if (failed === null || sameRoute(state.current, failed.provider, failed.model)) return
    lastSelectionRef.current = null
    setSelectionError(null)
  }, [state.current, selectionError])

  if (!available) return null

  const updateFavorites = (favorites: readonly string[]): void => {
    setPrefsConfigured(true)
    const next: Preferences = { version: 1, favorites: [...favorites] }
    setPrefs(next)
    try {
      const result = preferences.save(next)
      if (!result.ok) setNotice('浏览器阻止了偏好保存，本次修改仅在当前页面有效。')
    } catch {
      setNotice('浏览器阻止了偏好保存，本次修改仅在当前页面有效。')
    }
  }

  const toggleFavoriteId = (id: string): void => {
    updateFavorites(toggleFavorite(prefs.favorites, id))
  }

  const selectAllAvailable = (): void => {
    updateFavorites(mergeFavorites(
      prefs.favorites,
      state.groups.filter(group => group.models.length > 0).map(group => group.id),
    ))
  }

  const displayedTeamOn = optimisticTeam ?? (teamState?.enabled ?? false)
  useEffect(() => {
    if (optimisticTeam !== null && teamState?.enabled === optimisticTeam) setOptimisticTeam(null)
  }, [teamState, optimisticTeam])

  const toggleTeam = async (): Promise<void> => {
    if (team === undefined || teamState === null || blocked || teamSaving) return
    const next = !teamState.enabled
    setOptimisticTeam(next)
    setTeamPulse(count => count + 1)
    setTeamSaving(true)
    setSelectionError(null)
    try {
      const result = await team.select(next)
      if (result !== undefined && !result.ok) {
        setOptimisticTeam(null)
        setSelectionError('多智能体协作切换失败：' + result.error.message)
      }
    } catch (error) {
      setOptimisticTeam(null)
      setSelectionError('多智能体协作切换失败：' + (error instanceof Error ? error.message : String(error)))
    } finally {
      setTeamSaving(false)
    }
  }

  /**
   * Submit one shared-directory selection.
   * @param selection - provider/model/effort to submit.
   * @param kind - whether success should close the card.
   * @returns whether the directory accepted the selection.
   */
  const submitSelection = async (
    selection: ModelSelection,
    kind: 'model' | 'effort',
  ): Promise<boolean> => {
    if (!available) {
      setSelectionError('此会话不支持切换模型。')
      return false
    }
    if (locked) {
      setSelectionError('会话正在忙，暂时无法切换模型。')
      return false
    }
    if (!allowed) {
      setSelectionError('当前连接没有切换模型的权限。')
      return false
    }
    if (inFlightRef.current) return false
    inFlightRef.current = true
    lastActionRef.current = 'select'
    lastSubmitKindRef.current = kind
    const sequence = ++requestSeq.current
    lastSelectionRef.current = selection
    setSelectionError(null)
    setAnnouncement('')
    try {
      const result = await select(selection)
      if (!aliveRef.current || sequence !== requestSeq.current) return false
      if (result === undefined) {
        setSelectionError('此会话不支持切换模型。')
        setAnnouncement('切换失败：此会话不支持切换模型。')
        return false
      }
      if (!result.ok) {
        const message = friendlyError(result.error)
        setSelectionError(message)
        setAnnouncement('切换失败：' + message)
        return false
      }
      if (kind === 'model') {
        closePanel(true)
        setAnnouncement('已切换模型，将在下一请求生效。')
      } else {
        // The shared directory projects the new effort back to this card;
        // keep it open so another rung is one gesture away.
        setAnnouncement('已切换推理等级，将在下一请求生效。')
      }
      return true
    } catch (error) {
      if (!aliveRef.current || sequence !== requestSeq.current) return false
      const message = error instanceof Error ? error.message : String(error)
      setSelectionError('切换失败：' + message)
      setAnnouncement('切换失败：' + message)
      return false
    } finally {
      inFlightRef.current = false
    }
  }

  const pickModel = (groupId: string, model: ModelCatalogModel): void => {
    if (busy) return
    const selection = selectionForModel(state.current, groupId, model)
    if (selectionEquals(state.current, selection)) {
      closePanel(true)
      return
    }
    void submitSelection(selection, 'model')
  }

  const pickEffort = async (effort: string | undefined): Promise<boolean> => {
    if (currentInfo === undefined) return false
    const selection = selectionForEffort(currentInfo.group.id, currentInfo.model, effort)
    if (selectionEquals(state.current, selection)) return true
    return submitSelection(selection, 'effort')
  }

  const handleDragChange = (active: boolean): void => {
    draggingRef.current = active
    setDragging(active)
    if (active) clearCloseTimer()
  }

  const onTriggerKeyDown = (next: Panel) => (event: ReactKeyboardEvent<HTMLButtonElement>): void => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    openPanel(next, 'click')
  }

  const modelTitle = currentInfo === undefined
    ? (state.status === 'loading' ? '正在加载模型…' : '选择模型')
    : providerDisplayName(currentInfo.group) + ' / ' + currentInfo.model.name

  const renderModelRow = (
    groupId: string,
    model: ModelCatalogModel,
    key: string,
  ): JSX.Element => (
    <ModelRow
      key={key}
      groupId={groupId}
      model={model}
      selected={sameRoute(state.current, groupId, model.id)}
      pending={state.pending !== null
        && state.pending.provider === groupId
        && state.pending.model === model.id}
      disabled={busy}
      onPick={pickModel}
    />
  )

  const renderLoadState = (): JSX.Element | null => {
    // The shared directory records a failed SELECTION in the same error slot.
    // Only a failure of the latest LOAD may present itself as a catalog error;
    // a rejected selection belongs to the card's selection strip and stays
    // retryable by choosing another row.
    if (lastActionRef.current !== 'load') return null
    if (state.status === 'loading') {
      return <div className="dsh-qp-state" role="status"><Spinner />正在加载模型…</div>
    }
    if (state.error !== null) {
      return (
        <div className="dsh-qp-state dsh-qp-state-error" role="alert">
          <span>加载失败：{state.error}</span>
          <button type="button" className="dsh-qp-link" onClick={() => {
            lastActionRef.current = 'load'
            load()
          }}>重试</button>
        </div>
      )
    }
    return null
  }

  const renderErrorStrip = (): JSX.Element | null => (selectionError === null
    ? null
    : <div className="dsh-qp-error" role="alert">{selectionError}</div>)

  const renderNotice = (): JSX.Element | null => (notice === null
    ? null
    : <div className="dsh-qp-notice" role="status">{notice}</div>)

  const renderLevelOne = (): JSX.Element => (
    <>
      <div className="dsh-qp-scroll" role="listbox" aria-label="模型">
        {renderLoadState()}
        {levelOne.map(group => (
          <div className="dsh-qp-group" role="group" aria-label={group.name} key={group.id}>
            <div className="dsh-qp-group-name">{group.name}</div>
            {group.models.map(model => renderModelRow(group.id, model, 'one:' + group.id + ':' + model.id))}
          </div>
        ))}
        {settled && levelOne.length === 0 && state.status !== 'error' && (
          <div className="dsh-qp-state">{(prefsConfigured || prefs.favorites.length > 0) ? '未勾选快捷供应商，可通过下方「更多模型」添加' : '暂无可选模型'}</div>
        )}
      </div>
      {teamState !== null && (
        <button
          type="button"
          className="dsh-qp-team-row"
          role="switch"
          aria-checked={displayedTeamOn}
          aria-label="多智能体协作"
          aria-busy={teamSaving || undefined}
          data-on={displayedTeamOn ? 'true' : 'false'}
          data-pending={teamSaving ? 'true' : undefined}
          disabled={blocked || (teamSaving && optimisticTeam === null)}
          onClick={() => { void toggleTeam() }}
        >
          <span className="dsh-qp-row-main">
            <span className="dsh-qp-row-name">多智能体协作</span>
            <span className="dsh-qp-row-desc">{'通过共享任务板协调多个智能体'}</span>
          </span>
          <span key={teamPulse} className="dsh-qp-team-switch" data-on={displayedTeamOn ? 'true' : 'false'} data-pulse={teamPulse > 0 ? 'true' : undefined} aria-hidden="true">
            <span className="dsh-qp-team-knob" />
          </span>
        </button>
      )}
      <div className="dsh-qp-divider" role="separator" />
      <button
        type="button"
        className="dsh-qp-more"
        onClick={() => {
          clearTimers()
          setOpenBy('click')
          setPane(pane === 'level-one' ? 'more' : 'level-one')
          setQuery('')
        }}
      >
        <span>更多模型</span>
        <ChevronRight />
      </button>
      {renderNotice()}
      {renderErrorStrip()}
    </>
  )

  const renderMore = (): JSX.Element => (
    <>
      <div className="dsh-qp-search-wrap">
        <input
          className="dsh-qp-search"
          type="search"
          value={query}
          placeholder="搜索模型或供应商"
          aria-label="搜索模型或供应商"
          data-qp-autofocus="true"
          onChange={(event) => { setQuery(event.target.value) }}
          onKeyDown={(event: ReactKeyboardEvent<HTMLInputElement>) => {
            if (event.key === 'Escape' && query !== '') {
              event.stopPropagation()
              setQuery('')
            }
          }}
        />
      </div>
      <div className="dsh-qp-scroll" role="listbox" aria-label="所有模型">
        {renderLoadState()}
        {searchResults.map(group => (
          <div className="dsh-qp-group" role="group" aria-label={group.name} key={group.id}>
            <div className="dsh-qp-group-name">{group.name}</div>
            {group.models.map(model => renderModelRow(group.id, model, 'all:' + group.id + ':' + model.id))}
          </div>
        ))}
        {settled && searchResults.length === 0 && state.status !== 'error' && (
          <div className="dsh-qp-state">{query.trim() === '' ? '暂无可选模型' : '没有匹配的模型'}</div>
        )}
      </div>
      <div className="dsh-qp-divider" role="separator" />
      <button type="button" className="dsh-qp-more" onClick={() => { setPane('manage') }}>
        <span>管理快捷供应商</span>
        <ChevronRight />
      </button>
      {renderErrorStrip()}
    </>
  )

  const renderManage = (): JSX.Element => (
    <>
      <div className="dsh-qp-manage-head">
        <button
          type="button"
          className="dsh-qp-back"
          aria-label="返回模型列表"
          onClick={() => { setPane('more') }}
        >
          <ChevronLeft />
        </button>
        <span className="dsh-qp-manage-title">管理快捷供应商</span>
        <span className="dsh-qp-manage-actions">
          <button
            type="button"
            className="dsh-qp-link"
            disabled={state.groups.every(group => group.models.length === 0)}
            onClick={selectAllAvailable}
          >
            全选
          </button>
          <button
            type="button"
            className="dsh-qp-link"
            disabled={prefs.favorites.length === 0}
            onClick={() => { updateFavorites([]) }}
          >
            清空
          </button>
        </span>
      </div>
      <div className="dsh-qp-scroll dsh-qp-manage-list">
        {manageRows.map(row => {
          const favorite = favoriteSet.has(row.id)
          return (
            <button
              type="button"
              className="dsh-qp-manage-row"
              aria-pressed={favorite}
              data-checked={favorite ? 'true' : undefined}
              key={row.id}
              onClick={() => { toggleFavoriteId(row.id) }}
            >
              <span className="dsh-qp-checkbox" aria-hidden="true">{favorite ? <CheckMark /> : null}</span>
              <span className="dsh-qp-row-main">
                <span className="dsh-qp-row-name">{row.name}</span>
                <span className="dsh-qp-row-desc">{row.failure ?? row.modelCount + ' 个模型'}</span>
              </span>
            </button>
          )
        })}
      </div>
      {renderErrorStrip()}
    </>
  )

  const isMorePane = pane === 'more' || pane === 'manage'

  const paneTitle = pane === 'manage' ? '管理快捷供应商' : '更多模型'

  return (
    <span className="dsh-qp-root" data-locked={blocked ? 'true' : undefined}>
      <span
        ref={boxRef}
        className="dsh-qp-box"
        data-open={panel !== null ? 'true' : undefined}
        data-dragging={dragging ? 'true' : undefined}
        onPointerEnter={cancelClose}
        onPointerLeave={scheduleClose}
      >
        <button
          ref={modelTriggerRef}
          type="button"
          className="dsh-qp-btn dsh-qp-model-btn"
          aria-haspopup="dialog"
          aria-expanded={panel === 'model'}
          aria-label={'选择模型：' + modelTitle}
          aria-disabled={blocked || undefined}
          data-open={panel === 'model' ? 'true' : undefined}
          title={modelTitle}
          onPointerEnter={() => { scheduleOpen('model') }}
          onFocus={() => { cancelClose() }}
          onClick={() => { openPanel('model', 'click') }}
          onKeyDown={onTriggerKeyDown('model')}
        >
          <span className="dsh-qp-model-text">{modelText}</span>
        </button>
        {hasReasoning && (
          <button
            ref={effortTriggerRef}
            type="button"
            className="dsh-qp-btn dsh-qp-effort-btn"
            aria-haspopup="dialog"
            aria-expanded={panel === 'effort'}
            aria-label={'推理等级：' + currentEffortLabel}
            aria-disabled={blocked || undefined}
            data-open={panel === 'effort' ? 'true' : undefined}
            data-apex={isTopEffort(currentLadder.steps, currentLadder.index) ? 'true' : undefined}
            title={'推理等级：' + currentEffortLabel}
            onPointerEnter={clearTimers}
            onFocus={() => { cancelClose() }}
            onClick={() => { openPanel('effort', 'click') }}
            onKeyDown={onTriggerKeyDown('effort')}
          >
            <span className="dsh-qp-effort-text">{currentEffortLabel}</span>
          </button>
        )}
      </span>
      <span className="dsh-qp-sr" role="status" aria-live="polite">{announcement}</span>

      {panel === 'model' && createPortal(
        <>
          <div
            ref={modelCardRef}
            className="dsh-qp-pop dsh-qp-model-pop"
            role="dialog"
            aria-label={narrow && isMorePane ? paneTitle : '选择模型'}
            aria-modal="false"
            data-narrow={narrow ? 'true' : undefined}
            data-pane={pane}
            style={geometry === null
              ? { visibility: 'hidden' }
              : { right: geometry.right, bottom: geometry.bottom, maxHeight: geometry.maxHeight }}
            onPointerEnter={cancelClose}
            onPointerLeave={scheduleClose}
          >
            {narrow && isMorePane && (
              <div className="dsh-qp-manage-head">
                <button
                  type="button"
                  className="dsh-qp-back"
                  aria-label="返回模型列表"
                  onClick={() => { setPane('level-one') }}
                >
                  <ChevronLeft />
                </button>
                <span className="dsh-qp-manage-title">{paneTitle}</span>
              </div>
            )}
            {narrow && isMorePane
              ? (pane === 'manage' ? renderManage() : renderMore())
              : renderLevelOne()}
          </div>
          {!narrow && isMorePane && (
            <div
              ref={sideCardRef}
              className="dsh-qp-pop dsh-qp-side-pop"
              role="dialog"
              aria-label={paneTitle}
              aria-modal="false"
              data-pane={pane}
              style={sideGeometry === null
                ? { visibility: 'hidden' }
                : { left: sideGeometry.left, top: sideGeometry.top, maxHeight: sideGeometry.maxHeight }}
              onPointerEnter={cancelClose}
              onPointerLeave={scheduleClose}
            >
              {pane === 'manage' ? renderManage() : renderMore()}
            </div>
          )}
        </>,
        document.body,
      )}

      {panel === 'effort' && currentInfo !== undefined && createPortal(
        <div
          ref={effortCardRef}
          className="dsh-qp-pop dsh-qp-effort-pop"
          role="dialog"
          aria-label="推理等级"
          aria-modal="false"
          style={geometry === null
            ? { visibility: 'hidden' }
            : { right: geometry.right, bottom: geometry.bottom, maxHeight: geometry.maxHeight }}
          onPointerEnter={cancelClose}
          onPointerLeave={scheduleClose}
        >
          <EffortSlider
            key={ladderKey}
            steps={currentLadder.steps}
            hostIndex={currentLadder.index}
            hostId={currentEffort}
            disabled={busy || blocked}
            onSubmit={pickEffort}
            onDragChange={handleDragChange}
          />
          {renderErrorStrip()}
        </div>,
        document.body,
      )}
    </span>
  )
}
