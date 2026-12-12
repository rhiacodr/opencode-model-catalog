# Contributing

Thanks for helping improve `opencode-model-catalog`. Bug reports, feature ideas,
and pull requests are all welcome.

## Requirements

- [Bun](https://bun.sh) (the repo is developed against 1.4.x)
- OpenCode `>=2.4.0 <3` if you want to run the plugin in the TUI

## Development setup

```sh
bun install
bun run check   # typecheck + unit tests
bun run build   # compiles src/tui.tsx -> dist/tui.js (Solid transform)
```

To try your checkout in a real TUI, point `~/.config/opencode/cli.json` at the
local directory instead of the published package:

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

## Where things live

| Path | Contents |
| --- | --- |
| `src/tui.tsx` | Plugin entry: slots, keymap layer, sidebar and panel registration |
| `src/components/` | Solid components (panel, sidebar, model list, details, usage) |
| `src/state/actions.ts` | Shared reactive state and user actions |
| `src/data/model-metadata.ts` | Company → country table and model origin resolution |
| `src/lib/` | Pure helpers (formatting, filtering/sorting, usage math) |
| `test/` | Unit and action-level tests (`bun test`) |

## Adding a company or model family

New models from a known company need no change. For a new company, add one
entry to `COMPANIES` in `src/data/model-metadata.ts`; for a new family name,
add a `FAMILY_HINTS` pattern. Keep the table sorted roughly by country.

## Pull requests

- Run `bun run check` and `bun run build` before pushing.
- Add or update tests for behavior changes.
- Keep the UI keyboard-first: every mouse action needs a key binding too.
- Update `CHANGELOG.md` under `[Unreleased]`.

## Commit style

Use [Conventional Commits](https://www.conventionalcommits.org/) — Release
Please turns them into version bumps and changelog entries on merge to `main`:

- `feat: ...` → minor bump (patch while below 1.0)
- `fix: ...` → patch bump
- `chore:`, `docs:`, `ci:`, `test: ...` → no release

One logical change per PR.
