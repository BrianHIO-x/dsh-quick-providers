/**
 * Host half of dsh-quick-providers. All behavior lives in the browser half;
 * this entry exists so the bundle patch has a valid Cordis plugin row.
 */
import type { Context } from '@deepseek-ai/cordis'

export const name = 'dsh-quick-providers'

/**
 * Host entry point. The plugin adds no Host service, route, connection, or
 * credential access.
 * @param _ctx - host context (unused).
 */
export function apply(_ctx: Context): void {}
