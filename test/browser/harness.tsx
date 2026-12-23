/**
 * Browser fixture for the composer model seat.
 *
 * This is a TEST-ONLY page: it mounts the real SlotCore registry, registers a
 * native-shaped default occupant with its label/options child declarations,
 * runs the plugin's real apply(), and renders the slot's projected winner
 * inside a bottom composer toolbar that mirrors the host's geometry. No DSH
 * server is started; the fixture exists so slot election, disposal, portals,
 * listeners and styles can be observed against the real registry.
 */
import { createElement, useSyncExternalStore, type ComponentType } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { SlotCore } from '@deepseek-ai/dsh-client-ui-slots'
import type {
  ModelCatalogFailure, ModelProviderGroup, ModelSelection,
} from '@deepseek-ai/dsh-api-session-controller/types'
import type { ModelDirectoryState } from '@deepseek-ai/dsh-client-ui-model-selection/client'
import { ModelSeat } from '../../src/client/ModelSeat.tsx'
import { apply as applyClient, inject as pluginInject } from '../../src/client/index.tsx'
import { PREFERENCES_KEY, type PreferenceLoad, type PreferenceSave, type Preferences } from '../../src/client/preferences.ts'
import type { ModelSeatInjected, SelectOutcome, TeamModeState } from '../../src/client/types.ts'

interface Store<T> {
  getSnapshot(): T
  subscribe(listener: () => void): () => void
  set(next: T): void
}

function createStore<T>(initial: T): Store<T> {
  let value = initial
  const listeners = new Set<() => void>()
  return {
    getSnapshot: () => value,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    set: (next) => {
      value = next
      for (const listener of [...listeners]) listener()
    },
  }
}

const HOST_CSS = String.raw`
:root {
  --dsw-specific-menu: #fffdfb;
  --dsw-specific-input-major: #fffefc;
  --dsw-static-neutral-bluish-00: #ffffff;
  --dsw-alias-label-primary: #1f1d1a;
  --dsw-alias-label-secondary: #6f6963;
  --dsw-alias-label-caption: #a19a93;
  --dsw-alias-border-l1: #f0ebe3;
  --dsw-alias-border-l2: #e9e4dc;
  --dsw-alias-interactive-bg-hover: rgba(31, 29, 26, 0.06);
  --dsw-alias-brand-primary: #c96442;
  --dsw-alias-state-warning-primary: #b4571f;
  --dsw-elevation-prominent: 0 16px 40px rgba(30, 25, 20, 0.16), 0 2px 8px rgba(30, 25, 20, 0.08);
  --dsw-radius-lg: 14px;
  --dsw-font-family: "PingFang SC", "Microsoft YaHei", system-ui, -apple-system, "Segoe UI", sans-serif;
}
[data-ds-dark-theme] {
  --dsw-specific-menu: #2b2926;
  --dsw-specific-input-major: #232120;
  --dsw-alias-label-primary: #f2efeb;
  --dsw-alias-label-secondary: #c2bcb4;
  --dsw-alias-label-caption: #938b82;
  --dsw-alias-border-l1: #3a3733;
  --dsw-alias-border-l2: #3a3733;
  --dsw-alias-interactive-bg-hover: rgba(255, 255, 255, 0.08);
  --dsw-alias-brand-primary: #d97757;
  --dsw-alias-state-warning-primary: #e2a273;
  --dsw-elevation-prominent: 0 16px 40px rgba(0, 0, 0, 0.5), 0 2px 8px rgba(0, 0, 0, 0.35);
}
html, body { margin: 0; padding: 0; }
body {
  background: #f6f4f1;
  color: #1f1d1a;
  font-family: var(--dsw-font-family);
  -webkit-font-smoothing: antialiased;
}
[data-ds-dark-theme] body { background: #1d1c1a; color: #f2efeb; }
.fixture-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  padding-bottom: 22px;
  box-sizing: border-box;
}
.fixture-thread {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: min(720px, calc(100% - 48px));
  margin: 0 auto;
  padding: 48px 0 18px;
}
.fixture-msg {
  max-width: 78%;
  padding: 10px 14px;
  border-radius: 14px;
  background: rgba(31, 29, 26, 0.05);
  font-size: 14px;
  line-height: 22px;
}
.fixture-msg[data-role='user'] {
  margin-left: auto;
  background: #ece7df;
}
[data-ds-dark-theme] .fixture-msg { background: rgba(255,255,255,0.06); }
[data-ds-dark-theme] .fixture-msg[data-role='user'] { background: #34312d; }
.fixture-card {
  width: min(720px, calc(100% - 48px));
  margin: 0 auto;
  box-sizing: border-box;
  background: var(--dsw-specific-input-major);
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 18px;
  box-shadow: 0 8px 28px rgba(30, 25, 20, 0.07);
  padding: 10px 10px 8px;
}
.fixture-input {
  min-height: 46px;
  padding: 6px 8px;
  color: var(--dsw-alias-label-primary);
  font-size: 15px;
  line-height: 24px;
}
.fixture-input span { color: var(--dsw-alias-label-caption); }
.fixture-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 4px 4px 2px;
  min-height: 34px;
}
.fixture-tools {
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
}
.fixture-add {
  width: 28px;
  height: 28px;
  border: 0;
  border-radius: 999px;
  background: rgba(31, 29, 26, 0.06);
  color: var(--dsw-alias-label-primary);
  font-size: 16px;
  line-height: 1;
  display: grid;
  place-items: center;
}
[data-ds-dark-theme] .fixture-add { background: rgba(255,255,255,0.08); }
.fixture-mode {
  padding: 2px 6px;
  border-radius: 6px;
  color: var(--dsw-alias-label-secondary);
}
.fixture-trailing {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-left: auto;
}
.fixture-right {
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
}
.fixture-send {
  width: 34px;
  height: 34px;
  flex: none;
  border: 0;
  border-radius: 999px;
  background: var(--dsw-alias-brand-primary);
  color: #fff;
  display: grid;
  place-items: center;
  transform: translateY(-1px);
}
.fixture-send svg { width: 16px; height: 16px; }
.fixture-native-seat {
  display: inline-flex;
  align-items: center;
  height: 28px;
  padding: 0 8px;
  border-radius: 6px;
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
  background: rgba(31, 29, 26, 0.04);
}
`

interface MountOptions {
  access?: boolean
  locked?: boolean
  favorites?: string[]
  groups?: ModelProviderGroup[]
  failures?: ModelCatalogFailure[]
  current?: ModelSelection | null
  retainedEffort?: string
  status?: ModelDirectoryState['status']
  pending?: ModelSelection | null
  error?: string | null
  selectResult?: SelectOutcome | 'defer' | 'throw'
  loadResult?: PreferenceLoad
  saveResult?: PreferenceSave
  dark?: boolean
  subagent?: boolean
  team?: boolean
  strictCordis?: boolean
}

interface HarnessState {
  core: SlotCore | null
  seatRoot: Root | null
  nativeRoot: Root | null
  slotContainer: HTMLElement | null
  fixture: HTMLElement | null
  directory: Store<ModelDirectoryState> | null
  access: Store<boolean> | null
  team: Store<TeamModeState | null> | null
  selectCalls: ModelSelection[]
  saveCalls: Preferences[]
  loadCalls: number
  deferred: Array<(outcome: SelectOutcome) => void>
  effects: Array<() => void>
  injectDisposers: Array<() => void>
  lockState: boolean
  pendingSessionId: string
}

// The plugin owns its preference bridge (createPreferenceStore reads real
// localStorage), so the fixture seeds the real key and records writes through
// the Storage prototype rather than replacing the bridge.
const originalSetItem = Storage.prototype.setItem
Storage.prototype.setItem = function setItem(key: string, value: string): void {
  if (key === PREFERENCES_KEY) {
    try {
      harness.saveCalls.push(JSON.parse(value) as Preferences)
    } catch {
      // A malformed write is still forwarded; the component never produces one.
    }
  }
  originalSetItem.call(this, key, value)
}

const harness: HarnessState = {
  core: null,
  seatRoot: null,
  nativeRoot: null,
  slotContainer: null,
  fixture: null,
  directory: null,
  access: null,
  team: null,
  selectCalls: [],
  saveCalls: [],
  loadCalls: 0,
  deferred: [],
  effects: [],
  injectDisposers: [],
  lockState: false,
  pendingSessionId: 'session-test',
}

function useFixtureAccess(): boolean {
  const store = harness.access
  if (store === null) return true
  return useSyncExternalStore(store.subscribe, store.getSnapshot)
}

/** Native-shaped occupant: renders a marker instead of the real selector. */
function NativeSeatStub(): JSX.Element {
  return <span className="fixture-native-seat" data-native-seat="true">原生模型选择</span>
}

/** Root occupant: the fixture's only job is to declare the model seat. */
function RootStub(): JSX.Element {
  return <div data-root-slot="true" />
}

function createFixture(dark: boolean): HTMLElement {
  document.documentElement.toggleAttribute('data-ds-dark-theme', dark)
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
  const page = document.createElement('div')
  page.id = 'qp-fixture'
  page.className = 'fixture-page'
  page.innerHTML = [
    '<div class="fixture-thread">',
    '  <div class="fixture-msg" data-role="assistant">这一轮先确认输入区右下角的模型与推理等级。</div>',
    '  <div class="fixture-msg" data-role="user">换成和 Claude 主题一样的模型与滑块。</div>',
    '  <div class="fixture-msg" data-role="assistant">好的，模型名与档位现在共享一个右下角座位。</div>',
    '</div>',
    '<div class="fixture-card">',
    '  <div class="fixture-input"><span>给 DeepSeek 发消息…</span></div>',
    '  <div class="fixture-row">',
    '    <div class="fixture-tools">',
    '      <button type="button" class="fixture-add" aria-label="添加">+</button>',
    '      <span class="fixture-mode">默认权限</span>',
    '      <span class="fixture-mode">计划</span>',
    '    </div>',
    '    <div class="fixture-trailing">',
    '      <span class="fixture-right">上下文 12%</span>',
    '      <div id="qp-seat-slot" data-qp-slot="conversation.input.model"></div>',
    '      <button type="button" class="fixture-send" aria-label="发送">',
    '        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 8 13.5 3 10 13 7.8 9.2z" fill="currentColor"/></svg>',
    '      </button>',
    '    </div>',
    '  </div>',
    '</div>',
  ].join('')
  document.body.append(page)
  return page
}

function clearFixture(): void {
  for (const node of document.querySelectorAll('#qp-fixture')) node.remove()
}

function createSlotsFacade(core: SlotCore): { register: SlotCore['register']; inject: (key: string, callback: () => (() => void) | void) => () => void } {
  return {
    register: core.register.bind(core),
    inject: (key: string, callback: () => (() => void) | void) => {
      let active: (() => void) | void = callback()
      let stopped = false
      const off = core.subscribeDeclaration(key, () => {
        if (stopped) return
        if (core.specDynamic(key) === undefined) {
          active?.()
          active = undefined
        } else if (active === undefined) {
          active = callback()
        }
      })
      return () => {
        stopped = true
        off()
        active?.()
        active = undefined
      }
    },
  } as unknown as { register: SlotCore['register']; inject: (key: string, callback: () => (() => void) | void) => () => void }
}

function applyPlugin(directory: ReturnType<typeof createFakeDirectory>, access: Store<boolean>, subagent: boolean, team: Store<TeamModeState | null> | null, strictCordis = false): SlotCore {
  const core = new SlotCore()
  harness.core = core
  harness.effects = []
  harness.injectDisposers = []

  // The fixture's root and native stubs declare children without rendering
  // them, so the register call is erased here; the registry still validates the
  // real declarations at runtime.
  const register = core.register.bind(core) as unknown as (
    options: Record<string, unknown>,
    component: () => JSX.Element,
  ) => () => void
  // Native-shaped default occupant: priority 0 and its label/options children.
  register({
    name: 'root',
    children: { 'conversation.input.model': { kind: 'single', scope: 'session' } },
  }, RootStub)
  register({
    name: 'conversation.input.model',
    children: {
      'conversation.input.model.label': { kind: 'single', scope: 'session', inline: true },
      'conversation.input.model.options': { kind: 'list', scope: 'session' },
    },
  }, NativeSeatStub)

  const facade = createSlotsFacade(core)
  const slots = {
    register: facade.register,
    inject: (key: string, callback: () => (() => void) | void) => {
      const dispose = facade.inject(key, callback)
      harness.injectDisposers.push(dispose)
      return dispose
    },
  }
  const baseServices: Record<string, unknown> = {
    effect: (callback: () => (() => void) | void) => {
      const cleanup = callback()
      if (typeof cleanup === 'function') harness.effects.push(cleanup)
      return () => {}
    },
    slots,
    get: (name: string) => {
      const [ns, sub] = name.split('.')
      if (ns !== undefined && sub !== undefined && baseServices[ns] && typeof baseServices[ns] === 'object') {
        return (baseServices[ns] as Record<string, unknown>)[sub]
      }
      return baseServices[name]
    },
    modelDirectories: { directoryFor: () => directory },
    sessions: {
      subagentAddress: () => subagent ? {} as never : undefined,
      list: {
        getSnapshot: () => ({
          projectionsBySession: team === null ? {} : {
            [harness.pendingSessionId]: { values: { agentTeam: team.getSnapshot() } },
          },
        }),
        subscribe: team?.subscribe ?? (() => () => {}),
      },
    },
    remote: {
      agentTeams: {
        setEnabled: async (_sessionId: string, enabled: boolean) => {
          if (team !== null) team.set({ enabled })
          return { ok: true as const, value: undefined }
        },
      },
    },
    remoteAccess: {
      source: () => ({ getSnapshot: () => access.getSnapshot(), subscribe: access.subscribe }),
    },
  }
  // Cordis contexts reject property access on services/namespaces absent from
  // the plugin's declared inject list (ctx.get() is the non-declaring lookup).
  const strictCtx = strictCordis
    ? new Proxy(baseServices, {
        get(target, prop, receiver) {
          if (typeof prop === 'string' && ['effect', 'slots', 'get'].includes(prop)) {
            return Reflect.get(target, prop, receiver)
          }
          if (typeof prop === 'string' && prop !== 'get' && !(pluginInject as readonly string[]).includes(prop)) {
            throw new Error('cannot get property "' + prop + '" without inject')
          }
  if (prop === 'remote' && baseServices.remote !== undefined) {
            return new Proxy(baseServices.remote as Record<string, unknown>, {
              get(remoteTarget, nsProp, nsReceiver) {
                if (typeof nsProp === 'string' && !(pluginInject as readonly string[]).includes('remote.' + nsProp)) {
                  throw new Error('cannot get property "remote.' + nsProp + '" without inject')
                }
                return Reflect.get(remoteTarget, nsProp, nsReceiver)
              },
            })
          }
          return Reflect.get(target, prop, receiver)
        },
      })
    : baseServices
  applyClient(strictCtx as never)
  return core
}

function createFakeDirectory(options: MountOptions): {
  store: Store<ModelDirectoryState>
  load: () => Promise<ModelDirectoryState>
  select: (selection: ModelSelection) => Promise<SelectOutcome>
} {
  const store = createStore<ModelDirectoryState>({
    current: options.current ?? null,
    ...(options.retainedEffort === undefined ? {} : { retainedEffort: options.retainedEffort }),
    routable: null,
    groups: options.groups ?? [],
    failures: options.failures ?? [],
    status: options.status ?? 'ready',
    pending: options.pending ?? null,
    error: options.error ?? null,
  })
  harness.directory = store
  return {
    store,
    load: () => {
      harness.loadCalls += 1
      return Promise.resolve(store.getSnapshot())
    },
    select: (selection) => {
      harness.selectCalls.push(selection)
      // Mirror the native directory: a selection takes the pending slot, and a
      // rejection lands in the shared error slot with status 'error'.
      const settle = (outcome: SelectOutcome): SelectOutcome => {
        const snapshot = store.getSnapshot()
        if (outcome === undefined) return outcome
        if (outcome.ok) {
          store.set({ ...snapshot, status: 'ready', pending: null, error: null })
        } else {
          store.set({
            ...snapshot,
            status: 'error',
            pending: null,
            error: outcome.error.code + ': ' + outcome.error.message,
          })
        }
        return outcome
      }
      store.set({ ...store.getSnapshot(), status: 'selecting', pending: selection, error: null })
      if (options.selectResult === 'defer') {
        return new Promise(resolve => {
          harness.deferred.push(outcome => { resolve(settle(outcome)) })
        })
      }
      if (options.selectResult === 'throw') {
        store.set({ ...store.getSnapshot(), status: 'ready', pending: null })
        return Promise.reject(new Error('transport down'))
      }
      return Promise.resolve(settle(options.selectResult ?? { ok: true, value: undefined }))
    },
  }
}

/** Props the slot renderer would hand the winner (owner + session + inject). */
function seatProps(injected: ModelSeatInjected, locked: boolean): Record<string, unknown> {
  return {
    ...injected,
    sessionId: harness.pendingSessionId,
    locked,
    useAccess: () => useFixtureAccess(),
    useSession: () => undefined,
    useConversation: () => undefined,
    useInput: () => undefined,
    inputActions: {},
    renderSlot: () => null,
    renderFactorySlot: () => null,
    t: (key: string) => key,
  }
}

function renderSeat(): void {
  const core = harness.core
  const container = harness.slotContainer
  if (core === null || container === null) return
  const winner = core.entriesOfSlot('conversation.input.model')[0]
  if (winner === undefined) return
  const injectFace = winner.inject as unknown as ((sessionId: string) => ModelSeatInjected) | undefined
  const injected = injectFace === undefined
    ? {} as unknown as ModelSeatInjected
    : injectFace(harness.pendingSessionId)
  if (harness.seatRoot === null) harness.seatRoot = createRoot(container)
  const Component = winner.component as ComponentType<Record<string, unknown>>
  harness.seatRoot.render(createElement(Component, seatProps(injected, harness.lockState)))
}

function mount(options: MountOptions = {}): void {
  teardown()
  const favorites = options.favorites ?? []
  const directory = createFakeDirectory(options)
  const access = createStore(options.access ?? true)
  harness.access = access
  harness.team = options.team === true ? createStore<TeamModeState | null>({ enabled: false }) : null
  harness.lockState = options.locked ?? false
  harness.selectCalls.length = 0
  harness.loadCalls = 0
  harness.deferred = []
  try {
    window.localStorage.removeItem(PREFERENCES_KEY)
    if (favorites.length > 0) {
      window.localStorage.setItem(PREFERENCES_KEY, JSON.stringify({ version: 1, favorites }))
    }
  } catch {
    // Storage can be unavailable in a locked-down context; the seat degrades.
  }
  harness.saveCalls.length = 0

  harness.fixture = createFixture(options.dark === true)
  harness.slotContainer = harness.fixture.querySelector('#qp-seat-slot')

  const style = document.createElement('style')
  style.dataset['qpFixtureHost'] = ''
  style.textContent = HOST_CSS
  document.head.append(style)

  applyPlugin(directory, access, options.subagent === true, harness.team, options.strictCordis === true)
  renderSeat()
}

/** Dispose the plugin's registration and style, then show the native winner. */
function disposePlugin(): Record<string, unknown> {
  for (const dispose of harness.injectDisposers.splice(0).reverse()) dispose()
  for (const effect of harness.effects.splice(0).reverse()) effect()
  if (harness.seatRoot !== null) {
    harness.seatRoot.unmount()
    harness.seatRoot = null
  }
  const core = harness.core
  const container = harness.slotContainer
  if (core !== null && container !== null) {
    const winner = core.entriesOfSlot('conversation.input.model')[0]
    if (winner !== undefined) {
      harness.nativeRoot = createRoot(container)
      const Component = winner.component as ComponentType<Record<string, unknown>>
      harness.nativeRoot.render(createElement(Component, seatProps({} as unknown as ModelSeatInjected, false)))
    }
  }
  return diagnostics()
}

function teardown(): void {
  for (const dispose of harness.injectDisposers.splice(0).reverse()) dispose()
  for (const effect of harness.effects.splice(0).reverse()) effect()
  if (harness.seatRoot !== null) {
    harness.seatRoot.unmount()
    harness.seatRoot = null
  }
  if (harness.nativeRoot !== null) {
    harness.nativeRoot.unmount()
    harness.nativeRoot = null
  }
  for (const style of document.querySelectorAll('style[data-qp-fixture-host]')) style.remove()
  clearFixture()
  try {
    window.localStorage.removeItem(PREFERENCES_KEY)
  } catch {
    // Nothing to clear when storage is unavailable.
  }
  harness.directory = null
  harness.access = null
  harness.team = null
  harness.core = null
  harness.slotContainer = null
  harness.fixture = null
  document.documentElement.removeAttribute('data-ds-dark-theme')
}

function diagnostics(): Record<string, unknown> {
  const core = harness.core
  const entries = core === null ? [] : core.entries('conversation.input.model')
  const winners = core === null ? [] : core.entriesOfSlot('conversation.input.model')
  return {
    entryCount: entries.length,
    winnerCount: winners.length,
    winnerPriority: winners[0]?.options.priority ?? null,
    winnerIsPlugin: winners[0]?.component === ModelSeat,
    leftDeclared: core?.specDynamic('conversation.input.left') !== undefined,
    leftEntryCount: core === null ? 0 : core.entries('conversation.input.left').length,
    labelDeclared: core?.specDynamic('conversation.input.model.label') !== undefined,
    optionsDeclared: core?.specDynamic('conversation.input.model.options') !== undefined,
    styleCount: document.querySelectorAll('style[data-dsh-quick-providers]').length,
    popCount: document.querySelectorAll('.dsh-qp-pop').length,
    seatCount: document.querySelectorAll('.dsh-qp-box').length,
    nativeSeatCount: document.querySelectorAll('[data-native-seat]').length,
  }
}

const testApi = {
  mount,
  unmount: teardown,
  disposePlugin,
  diagnostics,
  setDirectory: (patch: Partial<ModelDirectoryState>) => {
    const store = harness.directory
    if (store !== null) store.set({ ...store.getSnapshot(), ...patch })
  },
  setAccess: (allowed: boolean) => { harness.access?.set(allowed) },
  setLocked: (locked: boolean) => {
    harness.lockState = locked
    renderSeat()
  },
  switchSession: (sessionId: string, patch: Partial<ModelDirectoryState>) => {
    harness.pendingSessionId = sessionId
    const store = harness.directory
    if (store !== null) store.set({ ...store.getSnapshot(), ...patch })
    renderSeat()
  },
  getSelectCalls: () => [...harness.selectCalls],
  getSaveCalls: () => [...harness.saveCalls],
  getLoadCalls: () => harness.loadCalls,
  resolveSelect: (outcome: SelectOutcome) => {
    const pending = [...harness.deferred]
    harness.deferred = []
    for (const resolve of pending) resolve(outcome)
  },
  inject: pluginInject,
}
;(window as unknown as { __QP_TEST__: typeof testApi }).__QP_TEST__ = testApi
