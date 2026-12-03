// Browser stub for @tauri-apps/api/event: nothing is ever emitted.
export type UnlistenFn = () => void

export async function listen<_T = unknown>(_event: string, _handler: (event: { payload: _T }) => void): Promise<UnlistenFn> {
  return () => {}
}

export async function once<_T = unknown>(_event: string, _handler: (event: { payload: _T }) => void): Promise<UnlistenFn> {
  return () => {}
}

export async function emit(_event: string, _payload?: unknown): Promise<void> {}
