/** @jsxImportSource @opentui/solid */
import { createEffect, createMemo, Show } from "solid-js"
import type { Context, PanelInput } from "@opencode/plugin/tui/context"
import { PANEL_NAME, WIDE_MIN_WIDTH } from "../config"
import type { CatalogActions } from "../state/actions"
import { DetailPane } from "./DetailPane"
import { ModelList } from "./ModelList"
import { UsageView } from "./UsageView"

export function CatalogPanel(props: {
  ctx: Context
  input: PanelInput
  actions: CatalogActions
}) {
  const ctx = props.ctx
  const theme = ctx.theme
  const state = props.actions.state
  const settings = props.actions.settings
  const actions = props.actions

  createEffect(() => {
    if (props.input.name === PANEL_NAME && !props.input.focused) {
      try {
        props.input.focus()
      } catch {
        // Panel host handles focus races; retry happens on next render.
      }
    }
  })

  const wide = createMemo(() => props.input.width >= WIDE_MIN_WIDTH)
  const condense = createMemo(() => props.input.width < 96)
  const listWidth = createMemo(() => {
    if (!wide()) return props.input.width
    // Give the list more room on big screens so names and the provider
    // column survive; keep a floor so details stay readable.
    return Math.min(64, Math.max(42, Math.round(props.input.width * 0.4)))
  })

  const eligible = createMemo(() =>
    state.rows.filter((row) => settings.showDisabled === true || !row.disabled),
  )
  const freeCount = createMemo(() => eligible().filter((row) => row.free).length)
  const visibleCount = createMemo(() => actions.visibleRows().length)

  /** providerID/modelID of the model the session is currently using. */
  const currentKey = createMemo(() => {
    const session = props.input.sessionID
      ? ctx.data.session.get(props.input.sessionID)
      : undefined
    const model = session?.model
    return model ? `${model.providerID}/${model.id}` : ""
  })

  ctx.keymap.layer(() => {
    const inPanel = props.input.name === PANEL_NAME
    const onModels = state.tab === "models"
    const listFocused = state.focus === "list"
    return {
      // No `mode: "global"`: the default layer scope is active while the
      // panel owns input, so dialogs opened from here still get their keys.
      priority: 20,
      enabled: () => inPanel,
      commands: [
        {
          id: "model-catalog.escape",
          title: "Model Catalog: Back",
          group: "Model Catalog",
          bind: "escape",
          run: () => {
            if (state.filter) {
              actions.setFilter("")
              return
            }
            if (state.focus === "details") {
              actions.setFocus("list")
              return
            }
            actions.closePanel()
          },
        },
        {
          id: "model-catalog.quit",
          title: "Model Catalog: Close Panel",
          group: "Model Catalog",
          bind: "q",
          run: () => actions.closePanel(),
        },
        {
          id: "model-catalog.switch-tab",
          title: "Model Catalog: Switch Tab",
          group: "Model Catalog",
          bind: "tab",
          run: () => actions.toggleTab(),
        },
        {
          id: "model-catalog.focus",
          title: "Model Catalog: Toggle Details Focus",
          group: "Model Catalog",
          bind: "return",
          enabled: onModels,
          run: () => actions.toggleFocus(),
        },
        {
          id: "model-catalog.next",
          title: "Model Catalog: Next Model",
          group: "Model Catalog",
          bind: "j",
          enabled: onModels && listFocused,
          run: () => actions.navRow(1),
        },
        {
          id: "model-catalog.next-down",
          title: "Model Catalog: Next Model (Down)",
          group: "Model Catalog",
          bind: "down",
          enabled: onModels && listFocused,
          run: () => actions.navRow(1),
        },
        {
          id: "model-catalog.prev",
          title: "Model Catalog: Previous Model",
          group: "Model Catalog",
          bind: "k",
          enabled: onModels && listFocused,
          run: () => actions.navRow(-1),
        },
        {
          id: "model-catalog.prev-up",
          title: "Model Catalog: Previous Model (Up)",
          group: "Model Catalog",
          bind: "up",
          enabled: onModels && listFocused,
          run: () => actions.navRow(-1),
        },
        {
          id: "model-catalog.filter",
          title: "Model Catalog: Filter Models",
          group: "Model Catalog",
          bind: "/",
          enabled: onModels,
          run: () => void actions.promptFilter(),
        },
        {
          id: "model-catalog.free-only",
          title: "Model Catalog: Toggle Free Only",
          group: "Model Catalog",
          bind: "f",
          palette: true,
          enabled: onModels,
          run: () => actions.toggleFreeOnly(),
        },
        {
          id: "model-catalog.show-disabled",
          title: "Model Catalog: Toggle Disabled Models",
          group: "Model Catalog",
          bind: "d",
          palette: true,
          enabled: onModels,
          run: () => actions.toggleShowDisabled(),
        },
        {
          id: "model-catalog.reset-filters",
          title: "Model Catalog: Reset Filters",
          group: "Model Catalog",
          bind: "shift+f",
          palette: true,
          enabled: onModels,
          run: () => actions.resetFilters(),
        },
        {
          id: "model-catalog.provider",
          title: "Model Catalog: Filter by Provider",
          group: "Model Catalog",
          bind: "p",
          palette: true,
          enabled: onModels,
          run: () => void actions.pickProvider(),
        },
        {
          id: "model-catalog.sort",
          title: "Model Catalog: Cycle Sort",
          group: "Model Catalog",
          bind: "s",
          palette: true,
          enabled: onModels,
          run: () => actions.cycleSortMode(),
        },
        {
          id: "model-catalog.copy-id",
          title: "Model Catalog: Copy Model ID",
          group: "Model Catalog",
          bind: "y",
          palette: true,
          enabled: onModels,
          run: () => actions.copySelectedID(),
        },
        {
          id: "model-catalog.model-picker",
          title: "Model Catalog: Open OpenCode Model Picker",
          group: "Model Catalog",
          bind: "m",
          palette: true,
          enabled: onModels,
          run: () => {
            const reachable = ctx.keymap.commands().some((command) => command.id === "model.list")
            if (!reachable) {
              ctx.ui.toast.show({
                title: "Model Catalog",
                message: "Model picker isn't available in this OpenCode version.",
                variant: "warning",
              })
              return
            }
            try {
              ctx.keymap.dispatch("model.list")
            } catch {
              // Picker command not registered in this OpenCode version.
            }
          },
        },
        {
          id: "model-catalog.toggle-flags",
          title: "Model Catalog: Toggle Country Flags",
          group: "Model Catalog",
          bind: "g",
          palette: true,
          enabled: onModels,
          run: () => actions.toggleFlags(),
        },
        {
          id: "model-catalog.refresh",
          title: "Model Catalog: Refresh",
          group: "Model Catalog",
          bind: "r",
          run: () =>
            void (state.tab === "usage" ? actions.refreshUsage() : actions.refresh()),
        },
        {
          id: "model-catalog.fullscreen",
          title: "Model Catalog: Toggle Fullscreen",
          group: "Model Catalog",
          bind: "z",
          run: () => props.input.toggleFullscreen(),
        },
      ],
    }
  })

  const chip = (label: string, active: boolean, onClick: () => void) => (
    <box
      flexShrink={0}
      onMouseDown={onClick}
      backgroundColor={active ? theme.diff.background.context : undefined}
    >
      <text fg={theme.text.muted} wrapMode="none">
        {label}
      </text>
    </box>
  )

  const footer = () => {
    if (state.tab === "usage") return "j/k select · enter jump · r refresh · esc close"
    if (state.focus === "details") return "details · j/k scroll · enter back to list · esc back"
    if (condense()) return "j/k · enter details · tab · / filter · f free · p provider · s sort · m · r · esc"
    return "j/k move · enter details · tab usage · / filter · f free · p provider · s sort · m picker · r refresh · esc close"
  }

  return (
    <Show when={props.input.name === PANEL_NAME}>
      <box flexDirection="column" width="100%" height="100%" gap={1}>
        <box flexDirection="row" gap={1} width="100%">
          <box
            onMouseDown={() => actions.setTab("models")}
            backgroundColor={
              state.tab === "models" ? theme.diff.background.context : undefined
            }
          >
            <text fg={theme.text.base} wrapMode="none">
              Models
            </text>
          </box>
          <box
            onMouseDown={() => actions.setTab("usage")}
            backgroundColor={
              state.tab === "usage" ? theme.diff.background.context : undefined
            }
          >
            <text fg={theme.text.base} wrapMode="none">
              Usage
            </text>
          </box>
          <box flexGrow={1} />
          <Show when={state.loading}>
            <text fg={theme.text.muted} wrapMode="none">
              Loading…
            </text>
          </Show>
          <text fg={theme.text.muted} wrapMode="none">
            {freeCount()} free · showing {visibleCount()} of {eligible().length}
          </text>
        </box>

        <Show when={state.tab === "models"}>
          <box flexDirection="row" gap={1} height={1} flexShrink={0}>
            {chip(
              condense()
                ? `[f${settings.freeOnly !== false ? " ✓" : ""}]`
                : `[free${settings.freeOnly !== false ? " ✓" : ""} f]`,
              settings.freeOnly !== false,
              () => actions.toggleFreeOnly(),
            )}
            {chip(
              condense()
                ? `[p: ${settings.provider || "all"}]`
                : `[provider: ${settings.provider || "all"} p]`,
              (settings.provider || "all") !== "all",
              () => void actions.pickProvider(),
            )}
            {chip(
              condense() ? `[s: ${settings.sort || "name"}]` : `[sort: ${settings.sort || "name"} s]`,
              false,
              () => actions.cycleSortMode(),
            )}
            {chip(condense() ? "[/]" : "[filter /]", state.filter.length > 0, () =>
              void actions.promptFilter(),
            )}
            {chip(
              condense()
                ? `[d${settings.showDisabled === true ? " ✓" : ""}]`
                : `[disabled${settings.showDisabled === true ? " ✓" : ""} d]`,
              settings.showDisabled === true,
              () => actions.toggleShowDisabled(),
            )}
          </box>
        </Show>

        <Show when={state.error}>
          <text fg={theme.text.feedback.error.base}>{state.error}</text>
        </Show>

        <Show when={state.tab === "models"}>
          <box
            flexDirection={wide() ? "row" : "column"}
            gap={1}
            width="100%"
            flexGrow={1}
            minHeight={0}
          >
            <box
              width={wide() ? listWidth() : "100%"}
              height={wide() ? "100%" : 12}
              flexShrink={0}
              minWidth={0}
            >
              <ModelList
                ctx={ctx}
                actions={actions}
                width={wide() ? listWidth() : props.input.width}
                currentKey={currentKey()}
              />
            </box>
            <DetailPane ctx={ctx} actions={actions} currentKey={currentKey()} />
          </box>
        </Show>

        <Show when={state.tab === "usage"}>
          <UsageView
            ctx={ctx}
            actions={actions}
            sessionID={props.input.sessionID}
            width={props.input.width}
          />
        </Show>

        <box flexDirection="row" gap={1} height={1} flexShrink={0}>
          <text fg={theme.text.muted} wrapMode="none">
            {footer()}
          </text>
        </box>
      </box>
    </Show>
  )
}
