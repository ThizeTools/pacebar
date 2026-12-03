// Browser stub for @tauri-apps/api/core: no Tauri runtime, every command is a no-op.
export const isTauri = (): boolean => false

export async function invoke<T = unknown>(_cmd: string, _args?: unknown): Promise<T> {
  return undefined as T
}

export const convertFileSrc = (path: string): string => path

export class Channel<T = unknown> {
  onmessage: (message: T) => void = () => {}
}
