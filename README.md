# opencode-model-catalog

[![npm](https://img.shields.io/npm/v/opencode-model-catalog)](https://www.npmjs.com/package/opencode-model-catalog)
[![CI](https://github.com/rhiacodr/opencode-model-catalog/actions/workflows/ci.yml/badge.svg)](https://github.com/rhiacodr/opencode-model-catalog/actions/workflows/ci.yml)
[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

Browse every model in your OpenCode catalog from the TUI: developer, country of
origin, pricing, context limits, capabilities and a free-model filter — plus
your account's usage meters and budgets on a second tab.

> Community plugin, not affiliated with the OpenCode project.

## Preview

![Models panel](docs/models.svg)
![Usage tab](docs/usage.svg)

The images are rendered previews of the panel layout. Record a live demo GIF
with `vhs docs/demo.tape` (the tape comments list its requirements).

## Features

- **Model catalog** — every model available to your instance, with provider,
  context window and price at a glance.
- **FREE badge** — a model is free only when every cost tier (input, output,
  cache read/write) is zero. `f` toggles free-only, on by default.
- **Developer & country of origin** — a curated static table keyed by model
  family (`claude*` → Anthropic): no guessing from provider names, and
  unmatched families show `Unknown` for both. A small company table holds the country, so a newly added
  model from an existing company resolves automatically.
- **Filters & sorting** — `/` text filter (name, id, provider, developer,
  country), `p` provider picker, `s` cycles name → provider → context →
  release date.
- **Details pane** — developer, country with flag (toggleable with `g`), provider,
  context/output limits, full capabilities (tools, temperature, freeform),
  modalities, price and cache price, release date, status and variants.
- **Usage tab** — OpenCode Go subscription meters (percent used *and* left,
  with reset countdowns), workspace and console details, monthly budgets with
  overall remaining and per-model remaining (per-model budgets), per-model
  spend rows, and this session's cost and tokens. Uses
  `client.experimental.usage.limits` (with the deprecated path as fallback) and
  degrades to a friendly hint when the account isn't signed in.
- **Capabilities everywhere** — capabilities are shown in the details pane and
  are searchable (`/vision`, `/tools`, `/free`).
- **Session panel + sidebar** — opens in the native `session.panel` slot beside
  your transcript; the sidebar shows a free-model count and Go usage summary.

## Install

```sh
opencode plugin add opencode-model-catalog
```

This is a TUI-only plugin, so it is registered in `~/.config/opencode/cli.json`
and stays active when the TUI connects to a remote server. Restart the TUI
after installing, then press `<leader>h` (default `ctrl+x` leader) or run
`/model-catalog`.

Update / remove:

```sh
opencode plugin check
opencode plugin update opencode-model-catalog
opencode plugin remove opencode-model-catalog
```

### Local development install

Point `cli.json` at a checkout instead of the published package:

```jsonc
{
  "plugins": [
    { "package": "/absolute/path/to/opencode-model-catalog", "options": { "keybind": "<leader>h" } }
  ]
}
```

A local directory is loaded through the root `tui.ts`, which OpenCode compiles
on the fly, so source edits reload without a build step. Fully quit and reopen
the TUI after changing local plugin code.

## Options

| Option    | Type   | Default      | Description                                                                                          |
| --------- | ------ | ------------ | ---------------------------------------------------------------------------------------------------- |
| `keybind` | string | `"<leader>h"` | Keybind that toggles the panel. `<leader>m` is OpenCode's model picker, so the default avoids it.       |

## Usage

Panel keys (the panel owns input while open):

| Key              | Action                                                       |
| ---------------- | ------------------------------------------------------------ |
| `j`/`k`, `↑`/`↓` | Move selection (scroll on the Usage tab)                      |
| `Enter`          | Toggle focus between the list and the details pane            |
| `Tab`            | Switch Models ⇄ Usage                                        |
| `/`              | Filter models (name, provider, developer, country, modality) |
| `f`              | Toggle free-only                                             |
| `d`              | Toggle disabled models                                       |
| `p`              | Filter by provider                                           |
| `s`              | Cycle sort: name → provider → context → released → price     |
| `m`              | Open OpenCode's native model picker                          |
| `y`              | Copy the selected model ID to the clipboard                   |
| `g`              | Toggle country flag emoji                                    |
| `Shift+F`        | Reset all filters (free, provider, text)                      |
| `q`              | Close the panel immediately                                  |
| `r`              | Refresh the catalog (or usage meters on the Usage tab)        |
| `z`              | Toggle fullscreen                                            |
| `Esc`            | Clear the filter → return to the list → close the panel       |

On the Usage tab, `j`/`k` move a cursor over budget models (`Enter` opens the
model in the catalog), `PgUp`/`PgDn` and `g`/`G` scroll, and clicking a model
row does the same jump.

Outside the panel: `<leader>h` (or `/model-catalog`, or the Command Palette)
toggles the panel. Clicking the sidebar summary opens the panel.

## Model origin metadata

`src/data/model-metadata.ts` is the only curated file:

- **Companies** (`COMPANIES`) map a company slug to its developer label,
  country and ISO code. Add one line for a new company.
- **Families** (`FAMILY_COMPANIES`) map a model family token to a company.
  Add a token when a new model family appears.

A token matches the family exactly or as a prefix followed by `-`, `.`, `_` or
a digit (`claude`, `claude-sonnet`, `qwen3`). There is no provider fallback:
unmatched families show `Unknown` for both developer and country rather than a
guess. New models from a listed family resolve automatically.

## Requirements

- OpenCode `>=2.4.0 <3` (V2 TUI plugin API)
- The Usage tab needs a signed-in OpenCode account; everything else works
  offline.

## How it works

- Models and providers come from the TUI data layer
  (`ctx.data.location.model/provider`), refreshed on `model.updated`,
  `provider.updated` and `models-dev.refreshed`.
- Usage comes from `client.experimental.usage.limits` (falling back to the
  deprecated `client.usage.limits`), feature-detected so an API change hides the
  tab instead of breaking the plugin.
- Settings (free-only, sort, provider, tab) persist in a durable store; the
  live row list lives in a memory store.

## Development

```sh
bun install
bun run check     # typecheck + unit tests
bun run coverage  # tests with a coverage report
bun run build     # compiles src/tui.tsx -> dist/tui.js (Solid transform)
bun pm pack       # smoke-test the packed tarball, not just the working tree
```

CI runs the check on ubuntu, macos and windows, and uploads an lcov coverage
artifact from the ubuntu job.

The published package ships the pre-compiled `dist/tui.js` because OpenCode
does not compile JSX inside `node_modules`; the build script fails if the JSX
runtime ends up in the bundle instead of the Solid transform.

## License

MIT
