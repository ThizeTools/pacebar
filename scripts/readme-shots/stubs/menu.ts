// Browser stub for @tauri-apps/api/menu: menus are never shown.
class Item {
  static async new(_options?: unknown): Promise<Item> {
    return new Item()
  }
  async close(): Promise<void> {}
  async popup(): Promise<void> {}
}

export class Menu extends Item {}
export class MenuItem extends Item {}
export class PredefinedMenuItem extends Item {}
