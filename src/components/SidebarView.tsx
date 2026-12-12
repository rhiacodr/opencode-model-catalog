/** @jsxImportSource @opentui/solid */
import { createMemo, For, Show } from "solid-js"
import type { Context } from "@opencode/plugin/tui/context"
import { formatPrice } from "../lib/format"
import { resetLabel } from "../lib/usage"
import type { CatalogActions } from "../state/actions"
import type { UsageSnapshot } from "../types"

/** "<leader>h" -> "ctrl+x then h"; anything else is shown as configured. */
function leaderSequenceLabel(bind: string): string {
  const match = /^<leader>(.+)$/.exec(bind)
  return match ? `ctrl+x then ${match[1]}` : bind
}

export function SidebarView(props: {
  ctx: Context
  actions: CatalogActions
  bindLabel: string
  sessionID: string
}) {
  const theme = props.ctx.theme
  const state = props.actions.state

  const freeCount = createMemo(() => state.rows.filter((row) => row.free).length)
  const freePreview = createMemo(() =>
    state.rows
      .filter((row) => row.free && !row.disabled)
      .slice(0, 3)
      .map((row) => ({ name: row.name, provider: row.provider })),
  )
  const sessionCost = () =>
    props.sessionID ? props.ctx.data.session.cost(props.sessionID) : 0

  return (
    <box flexDirection="column" gap={0} width="100%">
      <box
        flexDirection="row"
        width="100%"
        onMouseDown={() => props.actions.openPanel()}
      >
        <text fg={theme.text.muted} flexGrow={1}>
          Model Catalog
        </text>
        <text fg={theme.text.muted}>
          {state.loaded ? `${freeCount()} free` : ""}
        </text>
      </box>

      <For each={freePreview()}>
        {(entry) => (
          <box
            flexDirection="row"
            gap={1}
            width="100%"
            onMouseDown={() => props.actions.openPanel()}
          >
            <text fg={theme.text.muted} flexGrow={1} wrapMode="none">
              · {entry.name}
            </text>
            <text fg={theme.text.muted} wrapMode="none">
              {entry.provider}
            </text>
          </box>
        )}
      </For>

      <Show when={sessionCost() > 0}>
        <text fg={theme.text.muted} wrapMode="none">
          session: {formatPrice(sessionCost())}
        </text>
      </Show>

      <Show when={state.usage?.go} keyed>
        {(go: NonNullable<UsageSnapshot["go"]>) => (
          <box
            width="100%"
            onMouseDown={() => props.actions.openPanel("usage")}
          >
            <text fg={theme.text.muted} wrapMode="none">
              Go {Math.round(go.rolling.percent)}% · resets{" "}
              {resetLabel(go.rolling.resetsAt, Date.now())}
            </text>
          </box>
        )}
      </Show>

      <Show when={state.loading && !state.loaded}>
        <text fg={theme.text.muted}>Loading…</text>
      </Show>
      <Show when={state.error}>
        <text fg={theme.text.muted}>{state.error}</text>
      </Show>

      <box width="100%" onMouseDown={() => props.actions.togglePanel()}>
        <text fg={theme.text.muted} wrapMode="none">
          {`open catalog: ${leaderSequenceLabel(props.bindLabel)} (or click here)`}
        </text>
      </box>
    </box>
  )
}
