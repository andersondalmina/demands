# Demands

A small desktop app to track projects and demands at work. Everything is stored locally in a SQLite
file on your computer — no account, no network.

![The project page: status, dates and people, a markdown description, who does what, and the update log](docs/screenshot.png)

- Projects with title, status, owner, start and due dates, people involved, archive and undoable delete
- Markdown description (headings, bold, code, lists, `- [ ]` checklists, quotes, links)
- "Who does what": demands with a responsible person, due date, done checkbox and manual order
- Updates per project, with status, date and owner changes logged automatically
- This week (overdue and upcoming work, copyable status report), Timeline and People views
- Weekday morning reminder as a desktop notification (only while the app is open)
- Light and dark themes

## Stack

Electron · TypeScript · React · Tailwind CSS v4 · SQLite (`node:sqlite`, built into Electron — no native rebuild)

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the app with hot reload |
| `npm run build` / `npm start` | Production build / run the built app |
| `npm run dist` | Installers for this OS in `dist/` (add `-- --mac`, `--win` or `--linux` to pick) |
| `npm test` | Unit and component tests (Vitest, Testing Library) |
| `npm run e2e` | Build and drive the real Electron app (Playwright) |
| `npm run typecheck` | TypeScript, no emit |
| `npm run check` | Typecheck + tests + e2e |

## Releases

`.github/workflows/release.yml` builds the installers on macOS, Windows and Linux and publishes
them as a GitHub release:

```sh
npm version 1.1.0 -m "chore: release %s"   # bumps package.json, commits, tags v1.1.0
git push --follow-tags
```

The tag must match `package.json`'s version, and typecheck and unit tests must pass, before
anything is built. A tag with a suffix (`v1.1.0-beta.1`) becomes a pre-release. Running the
workflow by hand from the Actions tab builds the installers as run artifacts without releasing.

| Platform | Files |
|---|---|
| macOS | `Demands-<version>-mac-arm64.dmg` (Apple silicon), `Demands-<version>-mac-x64.dmg` (Intel) |
| Windows | `Demands-<version>-windows-x64-setup.exe` |
| Linux | `Demands-<version>-linux-x86_64.AppImage`, `demands_<version>_amd64.deb` |

The builds are not code-signed yet: macOS asks to confirm the first launch under System Settings →
Privacy & Security (the app is ad-hoc signed, not notarized) and Windows SmartScreen asks to
confirm with "More info → Run anyway". Signing is configured in `electron-builder.yml`.

## Structure

```
src/shared     Types and the API contract (DemandsApi) used by both sides
src/main       Electron main process: store.ts (all SQL), ipc.ts, window setup
src/preload    contextBridge: exposes window.api, nothing else
src/renderer   React UI: components/, hooks/, lib/ (pure helpers)
e2e            End-to-end test of the packaged build output
```

The database lives in Electron's user-data folder (`demands.db`); set `DEMANDS_DB=/path/file.db` to override.
The renderer is sandboxed with context isolation and a strict CSP; markdown never renders raw HTML.
