/**
 * Shared client-side contracts for the composer model seat.
 */
import type { ModelSelection } from '@deepseek-ai/dsh-api-session-controller/types'
import type { SnapshotStore } from '@deepseek-ai/dsh-client-store'
import type { ModelDirectoryState } from '@deepseek-ai/dsh-client-ui-model-selection/client'
import type { PreferenceBridge, Preferences } from './preferences.ts'

/** Structural outcome of a directory selection, including a thrown RPC. */
export type SelectOutcome =
  | { readonly ok: true; readonly value: void }
  | { readonly ok: false; readonly error: { readonly code: string; readonly message: string } }
  | undefined

/** Durable Team-mode projection exposed by the official Agent Team package. */
export interface TeamModeState {
  readonly enabled: boolean
}

/** Optional bridge to the official multi-agent/Agent Team mode. */
export interface TeamModeBridge {
  readonly store: Pick<SnapshotStore<TeamModeState | null>, 'getSnapshot' | 'subscribe'>
  readonly select: (enabled: boolean) => Promise<SelectOutcome>
}

/** Business face injected into the composer seat. */
export interface ModelSeatInjected {
  /** False for addressed subagent sessions; the seat renders nothing. */
  readonly available: boolean
  /** The same per-session directory store the native model selector reads. */
  readonly directory: SnapshotStore<ModelDirectoryState>
  /** Ensure the shared catalog is loaded; failures land on the store. */
  readonly load: () => void
  /** Submit through the shared directory after re-checking availability/access. */
  readonly select: (selection: ModelSelection) => Promise<SelectOutcome>
  /** Present only when the official Agent Team service is mounted for this Session. */
  readonly team?: TeamModeBridge
  /** Provider-id preferences, localStorage-backed with graceful degradation. */
  readonly preferences: PreferenceBridge
}

export type { ModelSelection, ModelDirectoryState, Preferences }
