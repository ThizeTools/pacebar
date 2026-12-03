import path from "path"
import { fileURLToPath } from "url"
import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"

// Dev server for the README screenshot harness: same plugins and "@" alias as the app's vite.config.ts, with the
// Tauri modules swapped for browser stubs so the real components render in plain Chrome.
const here = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(here, "../..")
const stub = (file: string) => path.resolve(here, "stubs", file)

export default defineConfig({
  // Root is the repo (not this folder) so Tailwind scans src/ for classes and plugin icons are served.
  root: repoRoot,
  cacheDir: path.resolve(repoRoot, "node_modules/.vite-readme-shots"),
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      { find: "@tauri-apps/api/core", replacement: stub("core.ts") },
      { find: "@tauri-apps/api/event", replacement: stub("event.ts") },
      { find: "@tauri-apps/api/window", replacement: stub("window.ts") },
      { find: "@tauri-apps/api/menu", replacement: stub("menu.ts") },
      { find: "@tauri-apps/api/app", replacement: stub("app.ts") },
      { find: "@tauri-apps/plugin-store", replacement: stub("plugin-store.ts") },
      { find: "@tauri-apps/plugin-opener", replacement: stub("plugin-opener.ts") },
      { find: "@tauri-apps/plugin-process", replacement: stub("plugin-process.ts") },
      { find: "@tauri-apps/plugin-updater", replacement: stub("plugin-updater.ts") },
      { find: "@", replacement: path.resolve(repoRoot, "src") },
    ],
  },
  optimizeDeps: {
    entries: [path.resolve(here, "index.html")],
  },
  clearScreen: false,
  server: {
    port: 5199,
    strictPort: true,
    host: "127.0.0.1",
    watch: { ignored: ["**/src-tauri/**"] },
  },
})
