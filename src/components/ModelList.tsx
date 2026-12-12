/** @jsxImportSource @opentui/solid */
import { createEffect, createMemo, For, Show } from "solid-js"
import type { Context } from "@opencode/plugin/tui/context"
import { formatTokens, priceBadge } from "../lib/format"
import type { CatalogActions } from "../state/actions"
import type { ModelRow, ScrollHandle } from "../types"

type RowItem =
  | { kind: "header"; label: string }
  | { kind: "row"; row: ModelRow }

function scrollToIndex(el: ScrollHandle | undefined, index: number) {
  if (!el || index < 0) return
  setTimeout(() => {
    try {
      el.scrollTo({ x: 0, y: Math.max(0, index - 2) })
    } catch {
      // Panel closed while scrolling; ignore.
    }
  }, 30)
}

export function ModelList(props: {
  ctx: Context
  actions: CatalogActions
  /** Rendered width of the list pane, used to drop columns that would clip. */
  width: number
  /** providerID/modelID of the session's current model. */
  currentKey: string
}) {
  const theme = props.ctx.theme
  const state = props.actions.state
  const settings = props.actions.settings
  let scrollEl: ScrollHandle | undefined

  const rows = createMemo(() => props.actions.visibleRows())
  const showProvider = createMemo(() => props.width >= 52)
  const showContext = createMemo(() => props.width >= 34)
  const listFocused = createMemo(() => state.focus === "list")
  const selectionBackground = () =>
    theme.background.selection ?? theme.diff.background.context

  const items = createMemo((): RowItem[] => {
    const list = rows()
    if (settings.sort !== "provider") {
      return list.map((row) => ({ kind: "row", row }))
    }
    const result: RowItem[] = []
    let previous = ""
    for (const row of list) {
      if (row.provider !== previous) {
        result.push({ kind: "header", label: row.provider })
        previous = row.provider
      }
      result.push({ kind: "row", row })
    }
    return result
  })

  createEffect(() => {
    const key = state.selectedKey
    scrollToIndex(
      scrollEl,
      items().findIndex((item) => item.kind === "row" && item.row.key === key),
    )
  })

  const emptyMessage = () => {
    if (state.rows.length === 0) return "No models in the catalog."
    const hidden = state.rows.length - rows().length
    const reasons: string[] = []
    if (settings.freeOnly !== false) reasons.push("free only")
    if ((settings.provider || "all") !== "all") reasons.push(`provider ${settings.provider}`)
    if (state.filter) reasons.push(`"${state.filter}"`)
    if (settings.showDisabled !== true) reasons.push("disabled hidden")
    const why = reasons.length > 0 ? ` (${reasons.join(" · ")})` : ""
    return `No models match${why} · ${hidden} hidden · f/p/d adjust`
  }

  const nameColor = (row: ModelRow) => {
    if (!listFocused() || row.disabled) return theme.text.muted
    if (row.status === "deprecated") return theme.text.feedback.error.base
    if (row.status === "alpha" || row.status === "beta") return theme.text.feedback.warning.base
    return theme.text.base
  }

  return (
    <box flexDirection="column" flexGrow={1} minHeight={0} minWidth={0}>
      <Show when={state.filter}>
        <text fg={theme.text.feedback.warning.base} wrapMode="none">
          filter: {state.filter} (esc clears)
        </text>
      </Show>
      <Show when={state.loading && !state.loaded}>
        <text fg={theme.text.muted}>Loading models…</text>
      </Show>
      <Show when={state.loaded && rows().length === 0}>
        <text fg={theme.text.muted}>{emptyMessage()}</text>
      </Show>
      <Show when={rows().length > 0}>
        <box flexDirection="row" width="100%" gap={1}>
          <text fg={theme.text.muted} width={11} flexShrink={0} wrapMode="none">
            price
          </text>
          <text fg={theme.text.muted} flexGrow={1} wrapMode="none">
            name
          </text>
          <Show when={showProvider()}>
            <text fg={theme.text.muted} width={14} flexShrink={0} wrapMode="none">
              provider
            </text>
          </Show>
          <Show when={showContext()}>
            <text fg={theme.text.muted} width={6} flexShrink={0} wrapMode="none">
              ctx
            </text>
          </Show>
        </box>
      </Show>
      <scrollbox
        width="100%"
        flexGrow={1}
        minHeight={0}
        scrollY
        ref={(el: ScrollHandle) => {
          scrollEl = el
        }}
        contentOptions={{ flexDirection: "column", gap: 0 }}
      >
        <For each={items()}>
          {(item) =>
            item.kind === "header" ? (
              <text fg={theme.text.muted} wrapMode="none">
                ── {item.label} ──
              </text>
            ) : (
              <box
                flexDirection="row"
                width="100%"
                gap={1}
                backgroundColor={
                  item.row.key === state.selectedKey
                    ? selectionBackground()
                    : undefined
                }
                onMouseDown={() => props.actions.selectRow(item.row.key)}
              >
                <text
                  fg={
                    item.row.free
                      ? theme.text.feedback.success.base
                      : theme.text.muted
                  }
                  width={11}
                  flexShrink={0}
                  wrapMode="none"
                >
                  {item.row.key === state.selectedKey ? "▸" : " "}
                  {priceBadge(item.row.free, item.row.inputPrice, item.row.outputPrice)}
                </text>
                <text fg={nameColor(item.row)} flexGrow={1} wrapMode="none">
                  {item.row.name}
                </text>
                <Show when={showProvider()}>
                  <text fg={theme.text.muted} width={14} flexShrink={0} wrapMode="none">
                    {item.row.provider}
                  </text>
                </Show>
                <Show when={showContext()}>
                  <text fg={theme.text.muted} width={6} flexShrink={0} wrapMode="none">
                    {formatTokens(item.row.context)}
                  </text>
                </Show>
                <text
                  fg={theme.text.feedback.success.base}
                  flexShrink={0}
                  wrapMode="none"
                >
                  {item.row.key === props.currentKey
                    ? props.width >= 60
                      ? "current"
                      : "●"
                    : ""}
                </text>
              </box>
            )
          }
        </For>
      </scrollbox>
    </box>
  )
}
