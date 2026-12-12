/** @jsxImportSource @opentui/solid */
import { createEffect, createMemo, createSignal, For, onCleanup, Show } from "solid-js"
import type { Context } from "@opencode/plugin/tui/context"
import { formatCount, formatPrice } from "../lib/format"
import {
  budgetLabel,
  budgetPercent,
  meterBar,
  meterLevel,
  percentLabel,
  remaining,
  remainingPercent,
  resetHint,
} from "../lib/usage"
import type { CatalogActions } from "../state/actions"
import type { ScrollHandle, UsageBudgetState, UsageMeterState, UsageSnapshot } from "../types"

const TICK_MS = 30_000
const AUTO_REFRESH_MS = 60_000

export function UsageView(props: {
  ctx: Context
  actions: CatalogActions
  sessionID: string
  width: number
}) {
  const theme = props.ctx.theme
  const state = props.actions.state
  let scrollEl: ScrollHandle | undefined

  // Reset countdowns and "updated Xm ago" should not freeze between fetches.
  const [now, setNow] = createSignal(Date.now())
  const tick = setInterval(() => setNow(Date.now()), TICK_MS)
  onCleanup(() => clearInterval(tick))

  // While the tab is visible, refresh stale usage automatically.
  const autoRefresh = setInterval(() => {
    const usage = state.usage
    if (usage && Date.now() - usage.fetchedAt > AUTO_REFRESH_MS) {
      void props.actions.refreshUsage()
    }
  }, AUTO_REFRESH_MS)
  onCleanup(() => clearInterval(autoRefresh))

  const scrollTo = (y: number) => {
    try {
      scrollEl?.scrollTo({ x: 0, y: Math.max(0, y) })
    } catch {
      // Panel closed; ignore.
    }
  }
  const scrollBy = (delta: number) => scrollTo((scrollEl?.scrollTop ?? 0) + delta)

  /**
   * Budget model rows with their rendered line offset, so the keyboard cursor
   * can scroll them into view. Every usage line renders one row tall.
   */
  const modelRows = createMemo(() => {
    const usage = state.usage
    if (!usage) return [] as Array<{ providerID: string; modelID: string; y: number }>
    let y = 1 // workspace line
    if (usage.usageURL) y += 1 // console line
    y += 1 // blank
    y += 1 // "Subscription · OpenCode Go"
    if (usage.go) y += 3 // meters
    y += 1 // blank
    if (usage.budgets.length > 0) {
      y += 1 // "Budgets"
      const rows: Array<{ providerID: string; modelID: string; y: number }> = []
      for (const budget of usage.budgets) {
        y += 2 // header + description
        for (const model of budget.models) {
          rows.push({ providerID: model.providerID, modelID: model.modelID, y })
          y += 1
        }
      }
      return rows
    }
    return [] as Array<{ providerID: string; modelID: string; y: number }>
  })

  const [cursor, setCursor] = createSignal(-1)
  createEffect(() => {
    const length = modelRows().length
    if (length === 0) {
      if (cursor() !== -1) setCursor(-1)
      return
    }
    if (cursor() >= length) setCursor(length - 1)
  })

  const move = (dir: 1 | -1) => {
    const rows = modelRows()
    if (rows.length === 0) {
      scrollBy(dir)
      return
    }
    const current = cursor()
    const next =
      current < 0
        ? dir === 1
          ? 0
          : rows.length - 1
        : Math.min(rows.length - 1, Math.max(0, current + dir))
    setCursor(next)
    scrollTo(rows[next].y - 3)
  }

  const jump = () => {
    const row = modelRows()[cursor()]
    if (row) props.actions.focusModel(row.providerID, row.modelID)
  }

  // Selection-driven scrolling on this tab; the panel layer leaves j/k
  // unbound here, so this layer owns movement while the usage view is mounted.
  props.ctx.keymap.layer(() => ({
    priority: 21,
    commands: [
      { id: "model-catalog.usage.down", title: "Usage: Next", group: "Model Catalog", bind: "j", run: () => move(1) },
      { id: "model-catalog.usage.down-arrow", title: "Usage: Next (Arrow)", group: "Model Catalog", bind: "down", run: () => move(1) },
      { id: "model-catalog.usage.up", title: "Usage: Previous", group: "Model Catalog", bind: "k", run: () => move(-1) },
      { id: "model-catalog.usage.up-arrow", title: "Usage: Previous (Arrow)", group: "Model Catalog", bind: "up", run: () => move(-1) },
      { id: "model-catalog.usage.jump", title: "Usage: Show Model in Catalog", group: "Model Catalog", bind: "return", enabled: () => cursor() >= 0, run: jump },
      { id: "model-catalog.usage.page-down", title: "Usage: Page Down", group: "Model Catalog", bind: "pagedown", run: () => scrollBy(10) },
      { id: "model-catalog.usage.page-up", title: "Usage: Page Up", group: "Model Catalog", bind: "pageup", run: () => scrollBy(-10) },
      { id: "model-catalog.usage.home", title: "Usage: Scroll to Top", group: "Model Catalog", bind: "g", run: () => scrollTo(0) },
      { id: "model-catalog.usage.end", title: "Usage: Scroll to Bottom", group: "Model Catalog", bind: "shift+g", run: () => scrollTo(Number.MAX_SAFE_INTEGER) },
    ],
  }))

  const barWidth = createMemo(() => Math.max(8, Math.min(20, props.width - 52)))
  const budgetBarWidth = createMemo(() => Math.max(8, Math.min(16, props.width - 62)))
  const sessionCost = () =>
    props.sessionID ? props.ctx.data.session.cost(props.sessionID) : 0
  const sessionTokens = () =>
    props.sessionID ? props.ctx.data.session.get(props.sessionID)?.tokens : undefined

  const sessionLine = () => {
    const base = `this session: ${formatPrice(sessionCost())}`
    const tokens = sessionTokens()
    if (!tokens) return base
    return `${base} · ${formatCount(tokens.input)} in / ${formatCount(tokens.output)} out`
  }

  const updatedLabel = (fetchedAt: number) => {
    const minutes = Math.max(0, Math.round((now() - fetchedAt) / 60_000))
    return minutes < 1 ? "just now" : `${minutes}m ago`
  }

  const levelColor = (percent: number, limited = false) => {
    const level = meterLevel(percent, limited)
    if (level === "error") return theme.text.feedback.error.base
    if (level === "warning") return theme.text.feedback.warning.base
    return theme.text.feedback.success.base
  }

  const MeterRow = (meterProps: { label: string; meter: UsageMeterState }) => (
    <box flexDirection="row" gap={1} width="100%">
      <text fg={theme.text.muted} width={8} flexShrink={0} wrapMode="none">
        {meterProps.label}
      </text>
      <text
        fg={levelColor(meterProps.meter.percent, meterProps.meter.limited)}
        flexShrink={0}
        wrapMode="none"
      >
        {meterBar(meterProps.meter.percent, barWidth())}
      </text>
      <text fg={theme.text.base} flexShrink={0} wrapMode="none">
        {percentLabel(meterProps.meter.percent)} used ·{" "}
        {percentLabel(remainingPercent(meterProps.meter.percent))} left
      </text>
      <text fg={theme.text.muted} flexGrow={1} wrapMode="none">
        {meterProps.meter.limited ? "· LIMITED" : ""} · resets{" "}
        {resetHint(meterProps.meter.resetsAt, now())}
      </text>
    </box>
  )

  const BudgetHeader = (budgetProps: { budget: UsageBudgetState }) => {
    const budget = budgetProps.budget
    const percent = () => budgetPercent(budget.spent, budget.limit)
    return (
      <>
        <box flexDirection="row" gap={1} width="100%">
          <text fg={theme.text.base} width={10} flexShrink={0} wrapMode="none">
            {budget.id}
          </text>
          <text fg={levelColor(percent())} flexShrink={0} wrapMode="none">
            {meterBar(percent(), budgetBarWidth())}
          </text>
          <text fg={theme.text.base} width={18} flexShrink={0} wrapMode="none">
            {budgetLabel(budget.spent, budget.limit)}
          </text>
          <text fg={theme.text.feedback.success.base} flexShrink={0} wrapMode="none">
            ${formatLeft(remaining(budget.limit, budget.spent))} left
          </text>
          <text fg={theme.text.muted} flexGrow={1} wrapMode="none">
            · resets {resetHint(budget.resetsAt, now())}
          </text>
        </box>
        <text fg={theme.text.muted} wrapMode="none">
          {"  "}
          {budgetDescription(budget)}
        </text>
      </>
    )
  }

  return (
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
      <Show when={state.usageLoading}>
        <text fg={theme.text.muted}>Loading usage…</text>
      </Show>

      <Show when={state.usageError}>
        <text fg={theme.text.feedback.warning.base}>{state.usageError}</text>
      </Show>

      <Show when={state.usage} keyed>
        {(usage: UsageSnapshot) => (
          <>
            <box flexDirection="row" width="100%">
              <text fg={theme.text.muted} flexGrow={1} wrapMode="none">
                workspace: {usage.workspaceName} · updated {updatedLabel(usage.fetchedAt)}
              </text>
            </box>
            <Show when={usage.usageURL}>
              <text fg={theme.text.muted} wrapMode="none">
                console: {usage.usageURL}
              </text>
            </Show>
            <text> </text>

            <text fg={theme.text.base}>Subscription · OpenCode Go</text>
            <Show
              when={usage.go}
              fallback={
                <text fg={theme.text.muted}>
                  No OpenCode Go subscription on this workspace.
                </text>
              }
            >
              {(go: () => NonNullable<UsageSnapshot["go"]>) => (
                <>
                  <MeterRow label="rolling" meter={go().rolling} />
                  <MeterRow label="weekly" meter={go().weekly} />
                  <MeterRow label="monthly" meter={go().monthly} />
                </>
              )}
            </Show>
            <text> </text>

            <Show when={usage.budgets.length > 0}>
              <text fg={theme.text.base}>Budgets</text>
              <For each={usage.budgets}>
                {(budget, budgetIndex) => {
                  const offset = () =>
                    usage.budgets
                      .slice(0, budgetIndex())
                      .reduce((count, item) => count + item.models.length, 0)
                  return (
                    <>
                      <BudgetHeader budget={budget} />
                      <For each={budget.models}>
                        {(model, modelIndex) => {
                          const selected = () => cursor() === offset() + modelIndex()
                          const left = () =>
                            budget.per === "model" && model.spent !== undefined
                              ? ` · $${formatLeft(remaining(budget.limit, model.spent))} left`
                              : ""
                          return (
                            <box
                              flexDirection="row"
                              gap={1}
                              width="100%"
                              backgroundColor={
                                selected() ? theme.diff.background.context : undefined
                              }
                              onMouseDown={() => {
                                setCursor(offset() + modelIndex())
                                jump()
                              }}
                            >
                              <text fg={theme.text.muted} flexGrow={1} wrapMode="none">
                                {selected() ? " ▸ " : "   "}
                                {props.actions.modelLabel(model.providerID, model.modelID)}
                              </text>
                              <Show when={props.width >= 100}>
                                <text fg={theme.text.muted} wrapMode="none">
                                  {model.providerID}/{model.modelID}
                                </text>
                              </Show>
                              <text fg={theme.text.muted} wrapMode="none">
                                {model.spent === undefined
                                  ? "no spend data"
                                  : `$${formatLeft(model.spent)} spent${left()}`}
                              </text>
                            </box>
                          )
                        }}
                      </For>
                    </>
                  )
                }}
              </For>
              <text> </text>
            </Show>

            <text fg={theme.text.muted} wrapMode="none">
              {sessionLine()}
            </text>
          </>
        )}
      </Show>

      <Show when={!state.usage && !state.usageLoading && !state.usageError}>
        <text fg={theme.text.muted}>Press r to load usage for this account.</text>
      </Show>
    </scrollbox>
  )
}

/** "$" amount helper that keeps two decimals only when needed. */
function formatLeft(value: number): string {
  if (!Number.isFinite(value)) return "?"
  const rounded = Math.round(value * 100) / 100
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2)
}

function budgetDescription(budget: UsageBudgetState): string {
  const parts: string[] = [budget.scope === "combined" ? "combined" : "each member"]
  parts.push(budget.per === "model" ? "per model" : "shared limit")
  parts.push(budget.coverage === "all" ? "all models" : "selected models")
  if (budget.shared) parts.push("pooled with workspace")
  if (budget.vendors.length > 0) parts.push(`vendors: ${budget.vendors.join(", ")}`)
  if (budget.inputPriceAtLeast !== undefined) {
    parts.push(`input ≥ $${formatLeft(budget.inputPriceAtLeast)}/1M`)
  }
  if (budget.picked) parts.push("picked models")
  return parts.join(" · ")
}
