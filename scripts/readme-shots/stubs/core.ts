// Browser stub for @tauri-apps/api/core: no Tauri runtime. A scene can answer commands through
// `globalThis.__shotsInvoke` (and turn `isTauri()` on with `globalThis.__shotsTauri`); otherwise every command is a no-op.
type ShotsGlobals = { __shotsTauri?: boolean; __shotsInvoke?: (cmd: string, args?: unknown) => unknown }
const shots = globalThis as ShotsGlobals

export const isTauri = (): boolean => shots.__shotsTauri === true

export async function invoke<T = unknown>(cmd: string, args?: unknown): Promise<T> {
  return (shots.__shotsInvoke?.(cmd, args) ?? undefined) as T
}

export const convertFileSrc = (path: string): string => path

export class Channel<T = unknown> {
  onmessage: (message: T) => void = () => {}
}
