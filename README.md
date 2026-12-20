<p align="center"><img src="public/icon.png" width="80" alt="Pacebar icon"></p>

<h1 align="center">Pacebar</h1>

<p align="center">Are you on pace with your AI coding limits? See it in the macOS menu bar, the Dock and the Windows taskbar.</p>

Pacebar shows how much of each AI plan you've used next to how much you should have used by now. Run several
Claude accounts side by side and see at a glance which one still has room.

> Pacebar is a fork of [OpenUsage](https://github.com/robinebers/openusage) by Robin Ebers. It is not the
> official OpenUsage and is not affiliated with or endorsed by it.

| | Light | Dark |
| --- | --- | --- |
| **Menu bar** | <img src="assets/readme/menubar-light.jpg" alt="Pacebar menu bar widget and panel in light mode, with two Claude accounts and ChatGPT" width="400"> | <img src="assets/readme/menubar-dark.jpg" alt="Pacebar menu bar widget and panel in dark mode, with two Claude accounts and ChatGPT" width="400"> |
| **Dock** | <img src="assets/readme/dock-light.jpg" alt="Pacebar usage drawn on the Dock icons of two Claude accounts and OpenCode, light mode" width="400"> | <img src="assets/readme/dock-dark.jpg" alt="Pacebar usage drawn on the Dock icons of two Claude accounts and OpenCode, dark mode" width="400"> |
| **Windows** | <img src="assets/readme/windows-light.jpg" alt="Pacebar taskbar widget and panel on Windows, light mode" width="400"> | <img src="assets/readme/windows-dark.jpg" alt="Pacebar taskbar widget and panel on Windows, dark mode" width="400"> |
| **Settings** | <img src="assets/readme/settings-light.jpg" alt="Pacebar Settings window on the Accounts page, with two Claude accounts and ChatGPT, light mode" width="400"> | <img src="assets/readme/settings-dark.jpg" alt="Pacebar Settings window on the Accounts page, with two Claude accounts and ChatGPT, dark mode" width="400"> |

## Multiple Claude and ChatGPT accounts

Add accounts in Settings → Accounts. On macOS and Windows, open the desktop app from a usage card or the account row.

For ChatGPT, install the current desktop app (Microsoft Store on Windows). Pacebar matches both the user and workspace.
Sign in to the matching account in each new window once. Extra profiles live in `~/Library/Application Support/ChatGPT-Contas`
on macOS and `%USERPROFILE%\ChatGPT-Contas` on Windows. Removing a Pacebar account leaves those profiles intact.
Profile separation depends on the desktop app honoring its launch options.

- **Each account on its own.** Its own card with usage, pace and reset times.
- **Separate windows.** Open Claude Desktop or ChatGPT Desktop for each account.
- **Its own Dock icon.** Each matched desktop icon shows that account's usage and name.
- **Easy to tell apart.** With two or more accounts, the menu bar widget and the Dock mark each one with its
  initial, a tag or its name.

## Pace, not just a percentage

`61/70` means you've used 61% of the limit, while an even pace through the window would put you at 70% by now.
The color says where you stand. By default:

- **Green:** used is up to 80% of expected.
- **Yellow:** used is between 80% and 100% of expected.
- **Red:** used is above expected, so you'll run out before it resets.

You can move both thresholds.

## Installation

Download the latest release from the [releases page](https://github.com/ThizeTools/pacebar/releases/latest):

- **macOS:** the `.dmg` for Apple Silicon (`aarch64`) or Intel (`x64`).
- **Windows:** the `x64-setup.exe` installer or the `.msi`.

Pacebar updates itself. It checks every 15 minutes and downloads new versions in the background. When one is
ready, the panel shows "Pacebar x.y.z is ready" with a Restart button, and an amber dot appears on the menu bar
widget and the Dock icons.

## Features

- **Menu bar widget (macOS).** Every provider's usage as used/expected, colored by pace. Pick the layout,
  background, colors, providers and metrics.
- **Taskbar widget (Windows).** The same widget next to the clock. Hover for details, click for the panel,
  right-click for options.
- **Dock overlay (macOS).** Usage drawn on each provider's app icon: Claude, Codex, Cursor, OpenCode and Kiro.
  Needs Accessibility permission.
- **Per-surface settings.** The menu bar and the Dock can each show their own providers and colors.
- **Settings with search.** General, Accounts, Providers and the widget pages (metrics, menu bar or taskbar,
  Dock, colors) in one window. Type in the search box to jump to any of them.
- **Sign in inside the app.** Add accounts in Settings → Accounts with browser sign-in, device code or API key.
  No CLI files needed.
- **One click.** The menu bar or tray icon opens the panel. The power button in the panel quits.
- **[Local HTTP API](docs/local-http-api.md).** Other apps can read your usage from `127.0.0.1:6736`.
- **[Proxy support](docs/proxy.md).** Route provider requests through a SOCKS5 or HTTP proxy.

## Supported Providers

Sign in from Settings → Accounts:

- **[Claude](docs/providers/claude.md)**: session, weekly, Sonnet, Fable, extra usage
- **[ChatGPT / Codex](docs/providers/codex.md)**: session, weekly, Spark, extra usage
- **[Cursor](docs/providers/cursor.md)**: total usage, Cursor and other models, extra usage, credits
- **[Amp](docs/providers/amp.md)**: agent usage, Amp Free, Orb hours, credits
- **[Antigravity](docs/providers/antigravity.md)**: Gemini, Claude and Argon windows
- **[Copilot](docs/providers/copilot.md)**: credits, chat, completions
- **[Copilot Org](docs/providers/copilot-org.md)**: organization credits and spend
- **[Devin](docs/providers/devin.md)**: daily, weekly, extra usage
- **[Grok](docs/providers/grok.md)**: weekly, pay-as-you-go
- **[Muse Code](docs/providers/muse.md)**: session, weekly
- **[Ollama](docs/providers/ollama.md)**: session, weekly, monthly, credits, history
- **[OpenCode](docs/providers/opencode-go.md)**: session, weekly, monthly
- **[OpenRouter](docs/providers/openrouter.md)**: balance, spend history, key limits
- **[Z.ai](docs/providers/zai.md)**: session, weekly, web searches

Read from local files (turn on in Settings → Providers):

- **[Factory / Droid](docs/providers/factory.md)**: standard and premium tokens
- **[JetBrains AI Assistant](docs/providers/jetbrains-ai-assistant.md)**: quota, remaining
- **[Kiro](docs/providers/kiro.md)**: credits, bonus credits, overages
- **[Kimi Code](docs/providers/kimi.md)**: session, weekly
- **[MiniMax](docs/providers/minimax.md)**: coding plan session
- **[Perplexity](docs/providers/perplexity.md)**: API balance and usage, from the Perplexity macOS app
- **[Synthetic](docs/providers/synthetic.md)**: rate limits, subscription

Missing a provider? [Open an issue](https://github.com/ThizeTools/pacebar/issues/new).

## Documentation

- [Providers](docs/providers/)
- [Plugin API](docs/plugins/api.md), [plugin schema](docs/plugins/schema.md) and
  [sign-in plugins](docs/plugins/accounts.md)
- [Local HTTP API](docs/local-http-api.md)
- [Proxy](docs/proxy.md)
- [Capturing logs for a bug report](docs/capture-logs.md)
- [Releasing and auto-update](docs/releasing.md)

## Credits

Pacebar is built on [OpenUsage](https://github.com/robinebers/openusage) by
[Robin Ebers](https://github.com/robinebers) and its contributors. OpenUsage was inspired by
[CodexBar](https://github.com/steipete/CodexBar) by [@steipete](https://github.com/steipete).

## License

[MIT](LICENSE), with Robin Ebers' original copyright kept. The OpenUsage name and logo are trademarks of Robin
Ebers ([TRADEMARK.md](TRADEMARK.md)) and are not used by Pacebar.

---

<details>
<summary><strong>Build from source</strong></summary>

Bun, Vite + React, Tauri v2 and Rust.

```sh
bun install
bun run bundle:plugins
bun tauri build
```

- **Windows release build** with the signing variables from `.env`: `bun run build:release`.
- **macOS local install:** `sh scripts/install-mac-local.sh` builds, signs with a local self-signed certificate
  and installs `/Applications/Pacebar.app`. Set `OPENUSAGE_SIGNING_IDENTITY` to your own certificate's name or
  SHA-1.
- **README screenshots:** `sh scripts/readme-shots/capture.sh` renders the pictures in `assets/readme/` from the
  real UI with made-up accounts.

Account tokens are encrypted with DPAPI on Windows and protected by a Keychain master key on macOS.

</details>

<details>
<summary><strong>Releasing</strong></summary>

```sh
bun scripts/release.mjs 1.4.0   # bumps package.json, tauri.conf.json, Cargo.toml and Cargo.lock
git add package.json src-tauri/tauri.conf.json src-tauri/Cargo.toml src-tauri/Cargo.lock
git commit -m "Release 1.4.0" && git tag v1.4.0
git push && git push origin v1.4.0
```

The tag runs the Publish workflow, which builds Windows, macOS Apple Silicon and macOS Intel, signs the update
files and publishes the GitHub release with `latest.json`. Setup and secrets are in
[docs/releasing.md](docs/releasing.md).

</details>

<details>
<summary><strong>Contributing</strong></summary>

Issues and pull requests are welcome. Include before and after screenshots for visual changes. Each provider is a
plugin: see the [Plugin API](docs/plugins/api.md). If a fix is not specific to Pacebar, for example a provider's
API changed, consider sending it to [OpenUsage](https://github.com/robinebers/openusage) too.

</details>
