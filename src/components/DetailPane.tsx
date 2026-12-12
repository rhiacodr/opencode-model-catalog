/** @jsxImportSource @opentui/solid */
import { createMemo, Show, type JSX } from "solid-js"
import type { Context } from "@opencode/plugin/tui/context"
import { flagEmoji } from "../data/model-metadata"
import { formatDate, formatPrice, formatTokens } from "../lib/format"
import type { CatalogActions } from "../state/actions"
import type { ModelRow, ScrollHandle } from "../types"

export function DetailPane(props: {
  ctx: Context
  actions: CatalogActions
  /** providerID/modelID of the session's current model. */
  currentKey: string
}) {
  const theme = props.ctx.theme
  const settings = props.actions.settings
  const state = props.actions.state
  const row = createMemo(() => props.actions.selectedRow())
  let scrollEl: ScrollHandle | undefined

  const scrollBy = (delta: number) => {
    try {
      scrollEl?.scrollTo({ x: 0, y: Math.max(0, (scrollEl?.scrollTop ?? 0) + delta) })
    } catch {
      // Panel closed; ignore.
    }
  }

  // Details own scrolling only while focused (Enter toggles focus). The
  // panel layer disables its list bindings in that state.
  props.ctx.keymap.layer(() => ({
    priority: 21,
    enabled: () => state.focus === "details",
    commands: [
      { id: "model-catalog.details.down", title: "Details: Scroll Down", group: "Model Catalog", bind: "j", run: () => scrollBy(1) },
      { id: "model-catalog.details.down-arrow", title: "Details: Scroll Down (Arrow)", group: "Model Catalog", bind: "down", run: () => scrollBy(1) },
      { id: "model-catalog.details.up", title: "Details: Scroll Up", group: "Model Catalog", bind: "k", run: () => scrollBy(-1) },
      { id: "model-catalog.details.up-arrow", title: "Details: Scroll Up (Arrow)", group: "Model Catalog", bind: "up", run: () => scrollBy(-1) },
      { id: "model-catalog.details.page-down", title: "Details: Page Down", group: "Model Catalog", bind: "pagedown", run: () => scrollBy(10) },
      { id: "model-catalog.details.page-up", title: "Details: Page Up", group: "Model Catalog", bind: "pageup", run: () => scrollBy(-10) },
      { id: "model-catalog.details.home", title: "Details: Scroll to Top", group: "Model Catalog", bind: "home", run: () => scrollBy(-Number.MAX_SAFE_INTEGER) },
      { id: "model-catalog.details.end", title: "Details: Scroll to Bottom", group: "Model Catalog", bind: "end", run: () => scrollBy(Number.MAX_SAFE_INTEGER) },
    ],
  }))

  const field = (label: string, value: string, color = theme.text.base) => (
    <box flexDirection="row" width="100%">
      <text fg={theme.text.muted} width={13} flexShrink={0} wrapMode="none">
        {label}
      </text>
      <text fg={color} flexGrow={1}>
        {value}
      </text>
    </box>
  )

  const section = (title: string, children: JSX.Element) => (
    <>
      <text fg={theme.text.base} wrapMode="none">
        {title}
      </text>
      {children}
      <text> </text>
    </>
  )

  const countryLabel = (model: ModelRow) => {
    if (model.country === "Unknown") return "Unknown"
    const flag = settings.flags !== false ? flagEmoji(model.countryCode) : ""
    const code = settings.flags !== false ? "" : ` (${model.countryCode})`
    return `${flag} ${model.country}${code}`.trim()
  }

  const capabilityLabel = (model: ModelRow) => {
    const parts = [model.tools ? "tools ✓" : "tools ✗"]
    parts.push(model.temperature ? "temperature ✓" : "temperature ✗")
    if (model.freeform.length > 0) parts.push(`freeform: ${model.freeform.join(", ")}`)
    return parts.join(" · ")
  }

  return (
    <box flexDirection="column" flexGrow={1} minWidth={0} minHeight={0}>
      <box
        flexDirection="row"
        gap={1}
        width="100%"
        backgroundColor={
          state.focus === "details" ? theme.diff.background.context : undefined
        }
      >
        <text
          fg={
            state.focus === "details"
              ? theme.text.feedback.info.base
              : theme.text.base
          }
          flexGrow={1}
          wrapMode="none"
        >
          {row()?.name ?? "Nothing selected"}
        </text>
        <Show when={row()}>
          <box flexShrink={0} onMouseDown={() => props.actions.toggleFlags()}>
            <text fg={theme.text.muted} wrapMode="none">
              {`[flags${settings.flags !== false ? " ✓" : ""} g]`}
            </text>
          </box>
          <box flexShrink={0} onMouseDown={() => props.actions.copySelectedID()}>
            <text fg={theme.text.muted} wrapMode="none">[y copy id]</text>
          </box>
        </Show>
      </box>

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
        <Show
          when={row()}
          keyed
          fallback={
            <text fg={theme.text.muted}>
              Select a model with j/k, or press / to filter the catalog.
            </text>
          }
        >
          {(model: ModelRow) => (
            <>
              <text fg={theme.text.muted} wrapMode="none">
                {model.id}
                {model.disabled ? " · disabled" : ""}
                {model.key === props.currentKey ? " · current model" : ""}
              </text>
              <text> </text>

              {section(
                "Origin",
                <>
                  {field("Developer", model.developer)}
                  {field("Country", countryLabel(model))}
                  {field("Provider", model.provider)}
                  {field("Family", model.family || "unknown")}
                </>,
              )}

              {section(
                "Capabilities",
                <>
                  {field("Features", capabilityLabel(model))}
                  {field(
                    "Modalities",
                    `${model.inputModalities.join(", ") || "?"} → ${model.outputModalities.join(", ") || "?"}`,
                  )}
                  {field(
                    "Variants",
                    model.variants.length > 0 ? model.variants.join(", ") : "none",
                  )}
                  {field(
                    "Context",
                    `${formatTokens(model.context)} in · ${formatTokens(model.output)} out`,
                  )}
                </>,
              )}

              {section(
                "Pricing",
                <>
                  {field(
                    "Price",
                    model.free
                      ? "FREE (all tiers)"
                      : `${formatPrice(model.inputPrice ?? 0)} in · ${formatPrice(model.outputPrice ?? 0)} out per 1M tokens`,
                    model.free ? theme.text.feedback.success.base : theme.text.base,
                  )}
                  <Show when={!model.free && (model.cacheReadPrice !== null || model.cacheWritePrice !== null)}>
                    {field(
                      "Cache",
                      `${formatPrice(model.cacheReadPrice ?? 0)} read · ${formatPrice(model.cacheWritePrice ?? 0)} write per 1M tokens`,
                    )}
                  </Show>
                </>,
              )}

              {section(
                "Meta",
                <>
                  {field("Released", formatDate(model.released))}
                  {field(
                    "Status",
                    model.status,
                    model.status === "deprecated"
                      ? theme.text.feedback.error.base
                      : model.status === "alpha" || model.status === "beta"
                        ? theme.text.feedback.warning.base
                        : theme.text.base,
                  )}
                  {field("Session", model.key === props.currentKey ? "current model" : "not selected")}
                </>,
              )}
            </>
          )}
        </Show>
      </scrollbox>
    </box>
  )
}
