/**
 * Browser half of dsh-quick-providers.
 *
 * The plugin OWNS the composer's model seat: it registers into the named
 * `conversation.input.model` single slot at a lower shadowing priority than
 * the native model-selection entry (which registers at the default 0), so the
 * slot's projection elects this component as the seat's only occupant. The
 * native entry keeps its own registration; the lower priority only shadows it,
 * so disposing or unloading this plugin restores the native selector with no
 * imperative re-mount. The plugin does not touch `conversation.input.left`.
 *
 * The seat shares the session's ModelDirectory with the native selector (one
 * catalog, one current selection, one pending/failure surface) and submits
 * through it. It declares no child slots: the native entry owns the
 * `…model.label` / `…model.options` declarations, and this entry must not
 * declare them a second time.
 */
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-api-remote-access/client'
import type {} from '@deepseek-ai/dsh-api-session-controller/client'
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import type {} from '@deepseek-ai/dsh-client-ui-model-selection/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-session/client'
import { ModelSeat } from './ModelSeat.tsx'
import { createPreferenceStore } from './preferences.ts'
import { QUICK_PROVIDERS_CSS } from './styles.ts'
import type { SelectOutcome, TeamModeState } from './types.ts'

/** Cordis services required by this client plugin. */
export const inject = ['slots', 'modelDirectories', 'sessions', 'remoteAccess', 'remote']

/**
 * Install the style element and take over the composer model seat for every
 * session binding.
 * @param ctx - client root context.
 */
export function apply(ctx: Context): void {
  ctx.effect(() => {
    const style = document.createElement('style')
    style.dataset['dshQuickProviders'] = ''
    style.textContent = QUICK_PROVIDERS_CSS
    document.head.append(style)
    return () => {
      style.remove()
    }
  }, 'quick-providers: styles')

  const preferences = createPreferenceStore()

  ctx.slots.inject('conversation.input.model', () => ctx.slots.register({
    name: 'conversation.input.model',
    // The native entry stays registered at the default priority 0. A lower
    // rank wins the single slot's cell; the native entry remains the fallback
    // without a second mount or any DOM hiding.
    priority: -100,
    inject: (sessionId) => {
      // Same directory instance the native composer seat and /model popup use.
      const directory = ctx.modelDirectories.directoryFor(sessionId)
      const available = ctx.sessions.subagentAddress(sessionId) === undefined
      // The same boolean source behind the Session-scope useAccess hook.
      const access = ctx.remoteAccess.source('session', sessionId, 'session/selectModel')
      const sessionList = (ctx.sessions as unknown as { list?: {
        getSnapshot: () => { projectionsBySession?: Record<string, { values?: { agentTeam?: TeamModeState } }> }
        subscribe?: (listener: () => void) => () => void
      } }).list
      const teamStore = {
        getSnapshot: (): TeamModeState | null => {
          const value = sessionList?.getSnapshot().projectionsBySession?.[sessionId]?.values?.agentTeam
          return value === undefined ? null : value
        },
        subscribe: (listener: () => void): (() => void) => sessionList?.subscribe?.(listener) ?? (() => {}),
      }
      const remoteTeams = (ctx as unknown as { remote?: { agentTeams?: { setEnabled?: (id: string, enabled: boolean) => Promise<{ ok: true; value?: void } | { ok: false; error: { code: string; message: string } }> } } }).remote?.agentTeams
      return {
        available,
        directory: directory.store,
        load: (): void => {
          if (!available) return
          directory.load().catch(() => {
            // The shared store owns the visible load error and retry surface.
          })
        },
        select: async (selection): Promise<SelectOutcome> => {
          // Re-check both availability and access at write time; a read-only
          // Peer must never submit a model change even if a stale UI allowed it.
          if (!available) return undefined
          let canSelect = false
          try {
            canSelect = access.getSnapshot()
          } catch {
            canSelect = false
          }
          if (!canSelect) {
            return { ok: false, error: { code: 'forbidden', message: '当前连接没有切换模型的权限' } }
          }
          try {
            const result = await directory.select(selection)
            return result.ok
              ? { ok: true, value: undefined }
              : { ok: false, error: { code: result.error.code, message: result.error.message } }
          } catch (error) {
            const message = error instanceof Error ? error.message : String(error)
            return { ok: false, error: { code: 'select-failed', message } }
          }
        },
        team: {
          store: teamStore,
          select: async (enabled: boolean): Promise<SelectOutcome> => {
            if (!available) return undefined
            const setEnabled = remoteTeams?.setEnabled
            if (setEnabled === undefined) {
              return { ok: false, error: { code: 'team-unavailable', message: '当前 DSH 未启用多智能体协作' } }
            }
            try {
              const result = await setEnabled(sessionId, enabled)
              return result.ok
                ? { ok: true, value: undefined }
                : { ok: false, error: result.error }
            } catch (error) {
              return { ok: false, error: { code: 'team-select-failed', message: error instanceof Error ? error.message : String(error) } }
            }
          },
        },
        preferences,
      }
    },
  }, ModelSeat))
}
