// Browser stub for @tauri-apps/plugin-store: an empty in-memory store.
export class LazyStore {
  constructor(_path?: string, _options?: unknown) {}
  async get<T>(_key: string): Promise<T | undefined> {
    return undefined
  }
  async set(_key: string, _value: unknown): Promise<void> {}
  async save(): Promise<void> {}
  async onKeyChange<T>(_key: string, _cb: (value: T | undefined) => void): Promise<() => void> {
    return () => {}
  }
}
