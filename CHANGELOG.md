# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.1](https://github.com/rhiacodr/opencode-model-catalog/compare/v0.1.0...v0.1.1) (2026-12-12)


### Fixed

* promote token units at the rounding boundary ([5d2634b](https://github.com/rhiacodr/opencode-model-catalog/commit/5d2634bdb000ea17f1eb800ccab8a2026053fc4c))

## [Unreleased]

### Added

- CI now runs on Windows as well, and the ubuntu job publishes an lcov
  coverage artifact (`bun run coverage` locally).
- Release Please automates version bumps and CHANGELOG entries from
  Conventional Commits; merging its release PR dispatches the publish
  workflow at the new tag.
- `docs/models.svg` and `docs/usage.svg` panel previews, plus
  `docs/demo.tape` for recording a live demo GIF with vhs.

## [0.1.0] - 2026-12-12

First public release.

### Added

- **Model catalog panel** — every model in the OpenCode catalog with
  provider, context window and pricing, capabilities and cache pricing.
- **Free-model filter** — `FREE` badge when every cost tier is zero; `f`
  toggles free-only (on by default, auto-off when the catalog has no free
  models).
- **Developer and country of origin** — a curated static family → company
  table and company → country table; unmatched families stay `Unknown` and are
  never guessed from the provider.
- **Filters and sorting** — `/` text filter (including modalities and
  free/paid), `p` provider picker with per-provider model/free counts, `d`
  disabled models, `Shift+F` resets everything, `s` cycles
  name → provider → context → released → price.
- **Scannable list** — column header, provider group headers when sorted by
  provider, `●` current model, status markers (⚠ deprecated, β, α),
  modality markers (◫ image, ♪ audio, ▶ video) and a loading state.
- **Details pane** — origin, limits, capabilities, modalities, price, cache
  price, release date, status and variants; `Enter` focuses it for keyboard
  scrolling.
- **Actionable rows** — `y` copies the model ID (falling back to a copyable
  prompt when the terminal lacks OSC52), `m` opens OpenCode's native model
  picker, and the current session model is marked with `●`.
- **Usage tab** — OpenCode Go subscription meters with used/left percentages,
  workspace and console details, budgets with overall and per-model remaining
  spend, and session cost/tokens; budget models are keyboard-navigable and
  jump to the catalog, and usage auto-refreshes while visible.
- **Session panel and sidebar** integration with a keybind and
  `/model-catalog` slash command (`mc`, `catalog` aliases).
