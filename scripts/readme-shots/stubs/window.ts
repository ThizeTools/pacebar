// Browser stub for @tauri-apps/api/window.
export class PhysicalSize {
  constructor(
    public width: number,
    public height: number
  ) {}
}

export function getCurrentWindow() {
  return {
    label: "main",
    setSize: async (_size: PhysicalSize): Promise<void> => {},
  }
}

export async function currentMonitor(): Promise<null> {
  return null
}
