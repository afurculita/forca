<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/forca/banner-dark.png">
    <img src="assets/forca/banner-light.png" alt="Forca" width="640">
  </picture>
</p>

<p align="center">
  <b>Orca, with the things I wanted on top.</b><br>
  A personal build of <a href="https://github.com/stablyai/orca">Orca</a>, the open-source app for running AI coding agents side by side.
</p>

<p align="center">
  <a href="https://github.com/stablyai/orca"><img src="https://img.shields.io/badge/built%20on-Orca-FF2E88?style=flat" alt="Built on Orca"></a>
  <img src="https://img.shields.io/badge/synced-every%20day-FFB23F?style=flat" alt="Synced with Orca every day">
  <img src="https://img.shields.io/badge/macOS-000000?style=flat&logo=apple&logoColor=white" alt="macOS">
  <img src="https://img.shields.io/badge/license-MIT-7B2CFF?style=flat" alt="License: MIT">
</p>

---

Forca keeps everything Orca does: agents in chat or terminal, worktrees, bots, the mobile app, the
remote server. It rebases on Orca every morning, so new Orca features arrive here the same day.
On top of that, it adds the features below.

> [!NOTE]
> Forca is not an official Orca release. For Orca itself, its docs and its community, go to
> [stablyai/orca](https://github.com/stablyai/orca) and [orca.dev](https://orca.dev).

## What Forca adds

### An icon you can make your own

The default icon is Liquid Glass in Sunset colors. In **Settings › Appearance** you can pick one of
10 styles, 10 color palettes, or your own four colors, and switch between the Fin Orb and the f.
Forca draws the icon and sets it as the app icon right away.

<p align="center">
  <img src="assets/forca/styles.png" alt="The ten icon styles: Liquid Glass, Clear Glass, Flat, Dark, 3D, Brushed metal, Wood, Painted, Neon and Paper cut" width="760">
</p>
<p align="center">
  <img src="assets/forca/palettes.png" alt="The ten palettes: Sunset, Ocean, Grape, Lime, Orca, Coral, Mint, Lava, Arctic and Berry" width="760">
</p>

### Links go to the right workspace

Forca can be your default browser. A link you click anywhere on the Mac opens in a small window.
From there, <kbd>⌘O</kbd> sends it to your last workspace, <kbd>⌘K</kbd> lets you pick any
workspace, and <kbd>⌥⌘O</kbd> opens it in the browser you used before.

### More task trackers

Next to GitHub, GitLab, Linear and Jira, the Tasks page also shows:

- **Asana**: projects, search, sections as statuses, tags and comments.
- **Local tasks**: tasks Forca keeps itself, or Markdown files in your repo's `.orca/tasks/`, so
  git tracks them and agents can edit them.
- **Custom**: your own script answers in JSON, so any tracker can plug in. There is an example in
  [`examples/fleet-tracker/`](../examples/fleet-tracker/).

Press **Start** on a task to open a workspace with the task linked and its description as the
agent's note.

### Ask an agent from the "+" menu

Type a sentence in the new tab menu and pick **Ask Claude**, **Ask Codex** or another agent. Its
chat opens with your text as the first message. The menu is also bigger and easier to read.

### Panes that keep their job

In a split workspace, each pane's <kbd>⋯</kbd> menu can limit it to terminals, chats, browsers or
files. New tabs land in a pane that takes their kind.

### Better chat names

Pick a title style (Standard, Short, Detailed, Ticket first or Emoji), for all projects or one.
Chats can also get a better name after a few messages, once it is clear what they are about.

### Small things

- A copy button on quotes in agent replies, for drafts the agent wrote for you to send.
- `orca tab create --switch-worktree` opens a tab and switches to its worktree in one step.

### Coming next

Browser profiles per workspace and a richer New Tab page, memory shared between agents, and design
tools built into Forca. The plans are in [`fleet/plans/`](../fleet/plans/).

## How Forca stays close to Orca

- Forca's own code lives in `fleet/` folders that Orca never touches, so updates rarely clash.
- Where Forca has to change an Orca file, the change is a small hook, listed in
  [`fleet/SEAMS.md`](../fleet/SEAMS.md) with how to redo it.
- Features that make sense for everyone are sent to Orca as pull requests. When one is merged,
  Forca drops its own copy.

The details are in [`fleet/README.md`](../fleet/README.md).

## Build and install (Mac)

```sh
pnpm install
fleet/build.sh --mac-only   # builds Forca.app into ~/Developer/orca-fleet-builds/
fleet/install.sh mac        # quit Forca first; keeps the old app as a backup
```

`fleet/install.sh mac-rollback` puts the previous version back.

Forca installs over Orca and keeps your settings, sessions and data. Orca's updater is turned off in
Forca builds, so it will not swap Forca back to official Orca.

> [!WARNING]
> Install only builds made by `fleet/build.sh`. A plain `pnpm build:mac` build has no Forca version
> mark, so it would update itself back to official Orca.

## Credits

Forca is built on [Orca](https://github.com/stablyai/orca) by Stably AI. All the hard parts are
theirs. Like Orca, Forca uses the [MIT license](../LICENSE).
