<p align="center">
  <img src="src-tauri/icons/128x128@2x.png" width="96" height="96" alt="">
</p>

<h1 align="center">Plot</h1>

<p align="center">
  <strong>A small, local-first project tracker for one person. Not another Jira.</strong>
</p>

<p align="center">
  <a href="https://github.com/oelburk/plot/releases/latest">Download for macOS</a> ·
  <a href="#develop">Build from source</a> ·
  <a href="docs/spec.md">Design spec</a>
</p>

<p align="center">
  <img src="docs/screenshots/tree.webp" alt="Plot's tree view: a project at 28% complete, with per-discipline progress and epics broken down into task squares">
</p>

A project holds a few epics, an epic holds tasks, and every task has exactly one status and one owning discipline. Plot tells you how far along you are, per project, per epic and per discipline, and otherwise stays out of the way.

There are no accounts, assignees, due dates, sprints or workflows. Your data is saved on your Mac as you type and never leaves it.

## Features

- **One-click status.** Every task has an inline Not started / In progress / Done / Closed toggle.
- **Honest progress.** Percentages for the project, each epic and each discipline. Anything unfinished caps at 99%, so 100% always means done. Closed tasks, the ones you've decided not to build, keep their notes and comments but don't count.
- **Tree and Map views.** Work through tasks in the tree, or see every epic at a glance on the map and open one in a side panel.
- **Your disciplines.** Frontend, Backend, UI/UX and Other out of the box. Rename them, recolour them, or add your own.
- **⌘K for everything.** Jump between projects, switch views, export, or add a task without leaving the keyboard.
- **Drag to re-arrange** epics and tasks, including moving a task into another epic. Move or copy a task to another project from its ⋯ menu.
- **Notes and comments.** Notes describe a task; timestamped comments track how it's going.
- **History.** A feed of every change to a project and when it happened, grouped by day.
- **Edit project.** Rename a project, change its description or delete it from the top bar.
- **Undo** after any delete.
- **Portable data.** Export to JSON or CSV, and import a JSON export to restore or move machines.

## A closer look

**Quick add.** Type a task into ⌘K and tag it inline: `#fe` sets the discipline, `@launch` picks the epic.

![The command palette adding "Write release notes" to the Launch epic as a Frontend task](docs/screenshots/quick-add.webp)

**Map view.** Every epic as a tile, one square per task, grouped by discipline. Click a tile to work inside it.

![Map view with the Accounts & auth epic open in the side panel](docs/screenshots/map.webp)

**Comments.** Follow a task's progress without rewriting its notes.

![An expanded task with notes and three timestamped comments](docs/screenshots/comments.webp)

**History.** See what changed in a project and when, newest first.

![The History panel next to the tree, listing status changes, renames and additions grouped by day](docs/screenshots/history.webp)

**All projects.** Each card shows its epics as bars, so you can see what's moving.

![The projects overview with four project cards](docs/screenshots/home.webp)

## Keyboard

| Key | Action |
|---|---|
| <kbd>⌘</kbd> <kbd>K</kbd> | Open the command palette and quick add |
| <kbd>Esc</kbd> | Close the menu, palette, panel or open task |
| <kbd>Enter</kbd> / <kbd>Tab</kbd> | While adding a task: add it / cycle its discipline |
| <kbd>Enter</kbd> / <kbd>Shift</kbd> <kbd>Enter</kbd> | In a comment: post / new line |
| Double-click | Rename a project, epic or task |

## Install

Download `Plot_*_universal.dmg` from the [latest release](https://github.com/oelburk/plot/releases/latest). It runs natively on Apple Silicon and Intel Macs. Open the `.dmg` and drag `Plot.app` into Applications.

Plot isn't notarized by Apple, so macOS refuses to open it the first time ("can't be verified" or "is damaged"). Clear the download flag once in Terminal:

```bash
xattr -dr com.apple.quarantine /Applications/Plot.app
```

From v0.3.0 on, Plot checks for a new release each time it opens and shows **Update available** in the sidebar. Click **Install and restart** to update in place; your data stays where it is.

## Develop

Plot is Vite, React 19, TypeScript, Tailwind v4 and Zustand, wrapped in [Tauri 2](https://tauri.app).

```bash
npm install
npm run dev          # browser at http://localhost:5173
npm run tauri dev    # desktop window (needs Rust, see below)
npm test             # unit tests
```

`npm run tauri dev` also needs the Rust toolchain. If `cargo` isn't on your PATH, run `. "$HOME/.cargo/env"` or add that line to `~/.zshrc`.

The dev window (`localhost:5173`) and the installed `Plot.app` keep separate data.

### Build the app

```bash
npm run tauri build
open src-tauri/target/release/bundle/macos/Plot.app
```

Drag `Plot.app` into `/Applications` to keep it. Requires the Rust toolchain (`rustup`).

### Release

From an up-to-date, clean `main`:

```bash
npm run release              # patch bump of the latest v* tag, e.g. 0.4.0 → 0.4.1
npm run release -- minor     # or major, or an exact version like 1.0.0
npm run release -- --dry-run # show what would happen, change nothing
```

The script writes the new version into `package.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` and both lockfiles, commits `chore: release X.Y.Z`, tags `vX.Y.Z` and asks before pushing `main` and the tag. Pushing the tag starts the Release workflow.

The Release workflow builds a universal `.dmg` and publishes it on the GitHub Releases page, together with a signed update bundle and the `latest.json` that installed apps check.

Update bundles are signed with the key in `~/.tauri/plot.key` (its password is in `~/.tauri/plot.key.password`), stored in the repo secrets `TAURI_SIGNING_PRIVATE_KEY` and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`. Keep a backup of the key: installed apps only accept updates signed with it, so if it's lost, everyone has to reinstall from a `.dmg` once.

### Docs

- [`docs/design-handoff.md`](docs/design-handoff.md): the original design handoff, with every screen, token and behaviour.
- [`docs/spec.md`](docs/spec.md): the decisions made on top of it.

## License

[MIT](LICENSE)
