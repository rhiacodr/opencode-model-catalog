import type { Context } from "@opencode/plugin/tui/context"
import { PANEL_NAME, SETTINGS_STORE_KEY, STATE_STORE_KEY } from "../config"
import { resolveModelOrigin } from "../data/model-metadata"
import {
  basePrice,
  cycleSort,
  filterRows,
  isFreeCost,
  nextSelection,
  sortRows,
  uniqueProviders,
} from "../lib/filter"
import type {
  CatalogSettings,
  CatalogState,
  ModelRow,
  SortMode,
  Tab,
  UsageBudgetState,
  UsageMeterState,
  UsageSnapshot,
} from "../types"

const REFRESH_EVENTS = ["model.updated", "provider.updated", "models-dev.refreshed"] as const
const REFRESH_DEBOUNCE_MS = 400
const USAGE_STALE_MS = 60_000

type ModelList = ReturnType<Context["data"]["location"]["model"]["list"]>
type Model = NonNullable<ModelList>[number]
type ProviderList = ReturnType<Context["data"]["location"]["provider"]["list"]>
type Provider = NonNullable<ProviderList>[number]

/** Minimal structural shapes for the (experimental) usage endpoint. */
interface RawMeter {
  percent: number
  limited: boolean
  resetsAt: number
}
interface RawBudgetModel {
  providerID: string
  modelID: string
  name: string
  spent?: number
}
interface RawBudget {
  id: string
  limit: number
  spent: number
  scope: string
  per: string
  coverage: string
  models: RawBudgetModel[]
  vendors?: string[]
  inputPriceAtLeast?: number
  resetsAt: number
  picked: boolean
  shared: boolean
}
interface RawUsage {
  workspace: { id: string; name?: string; usageURL: string }
  go?: { rolling: RawMeter; weekly: RawMeter; monthly: RawMeter }
  budgets: RawBudget[]
}
type UsageLimits = (input?: {
  location?: { directory?: string }
}) => Promise<{ data: RawUsage | null }>
interface UsageClient {
  experimental?: { usage?: { limits?: UsageLimits } }
  usage?: { limits?: UsageLimits }
}

export interface CatalogActions {
  state: CatalogState
  settings: CatalogSettings
  visibleRows(): ModelRow[]
  selectedRow(): ModelRow | undefined
  providers(): string[]
  modelLabel(providerID: string, modelID: string): string
  refresh(): Promise<void>
  refreshUsage(): Promise<void>
  openPanel(tab?: Tab): void
  togglePanel(): void
  closePanel(): void
  setTab(tab: Tab): void
  toggleTab(): void
  setFilter(filter: string): void
  selectRow(key: string): void
  navRow(dir: 1 | -1): void
  setFocus(focus: "list" | "details"): void
  toggleFocus(): void
  toggleFreeOnly(): void
  setProvider(provider: string): void
  pickProvider(): Promise<void>
  promptFilter(): Promise<void>
  resetFilters(): void
  cycleSortMode(): void
  toggleFlags(): void
  toggleShowDisabled(): void
  copySelectedID(): void
  focusModel(providerID: string, modelID: string): void
  dispose(): void
}

export function friendlyError(error: unknown): string {
  if (error instanceof Error) return error.message
  if (typeof error === "string") return error
  try {
    return JSON.stringify(error).slice(0, 300)
  } catch {
    return String(error)
  }
}

const initialState = (): CatalogState => ({
  tab: "models",
  focus: "list",
  loading: false,
  loaded: false,
  error: "",
  rows: [],
  selectedKey: "",
  filter: "",
  usageLoading: false,
  usageLoaded: false,
  usageError: "",
  usage: null,
})

function toMeter(meter: RawMeter | undefined): UsageMeterState {
  return {
    percent: meter?.percent ?? 0,
    limited: meter?.limited === true,
    resetsAt: meter?.resetsAt ?? 0,
  }
}

function toBudget(budget: RawBudget): UsageBudgetState {
  return {
    id: budget.id,
    limit: budget.limit,
    spent: budget.spent,
    scope: budget.scope,
    per: budget.per,
    coverage: budget.coverage,
    models: (budget.models ?? []).map((model) => ({
      name: model.name,
      providerID: model.providerID,
      modelID: model.modelID,
      spent: model.spent,
    })),
    vendors: budget.vendors ?? [],
    inputPriceAtLeast: budget.inputPriceAtLeast,
    resetsAt: budget.resetsAt,
    picked: budget.picked === true,
    shared: budget.shared === true,
  }
}

export function createActions(ctx: Context): CatalogActions {
  const [state, setState] = ctx.storage.memory<CatalogState>(STATE_STORE_KEY, {
    initial: initialState(),
  })
  const [settings, setSettings] = ctx.storage.store<CatalogSettings>(SETTINGS_STORE_KEY, {
    initial: {
      freeOnly: true,
      freeOnlyTouched: false,
      sort: "name",
      provider: "all",
      tab: "models",
      flags: true,
      showDisabled: false,
    },
  })

  const location = () => {
    const loc = ctx.location ?? ctx.data.location.default()
    return { directory: loc.directory }
  }

  const freeOnly = () => settings.freeOnly !== false
  const sortMode = (): SortMode => settings.sort ?? "name"
  const providerFilter = () => settings.provider || "all"
  const showDisabled = () => settings.showDisabled === true

  const toRow = (model: Model, providerNames: Map<string, string>): ModelRow => {
    const provider = providerNames.get(model.providerID) ?? model.providerID
    const origin = resolveModelOrigin({ family: model.family })
    const prices = basePrice(model.cost)
    return {
      key: `${model.providerID}/${model.modelID}`,
      id: `${model.providerID}/${model.modelID}`,
      providerID: model.providerID,
      provider,
      name: model.name,
      family: model.family ?? "",
      developer: origin.developer,
      country: origin.country,
      countryCode: origin.countryCode,
      free: isFreeCost(model.cost),
      disabled: model.enabled === false,
      inputPrice: prices.input,
      outputPrice: prices.output,
      cacheReadPrice: prices.cacheRead,
      cacheWritePrice: prices.cacheWrite,
      context: model.limit?.context ?? 0,
      output: model.limit?.output ?? 0,
      released: model.time?.released ?? 0,
      status: model.status ?? "active",
      tools: model.capabilities?.tools === true,
      temperature: model.capabilities?.temperature === true,
      freeform: model.capabilities?.freeform ?? [],
      inputModalities: model.capabilities?.input ?? [],
      outputModalities: model.capabilities?.output ?? [],
      variants: (model.variants ?? []).map((variant) => variant.id).filter(Boolean),
    }
  }

  let disposed = false
  let refreshInFlight = false
  let refreshQueued = false
  let usageInFlight = false
  let autoAdjustedFreeOnly = false
  let timer: ReturnType<typeof setTimeout> | undefined

  const visibleRows = (): ModelRow[] =>
    sortRows(
      filterRows(state.rows, {
        freeOnly: freeOnly(),
        provider: providerFilter(),
        filter: state.filter,
        showDisabled: showDisabled(),
      }),
      sortMode(),
    )

  /** Keep the selection on a visible row after any filter change. */
  const clampSelection = () => {
    const rows = visibleRows()
    if (rows.some((row) => row.key === state.selectedKey)) return
    setState((draft) => {
      draft.selectedKey = rows[0]?.key ?? ""
    })
  }

  const refresh = async (): Promise<void> => {
    if (disposed) return
    if (refreshInFlight) {
      refreshQueued = true
      return
    }
    refreshInFlight = true
    setState((draft) => {
      draft.loading = true
    })
    try {
      if (!ctx.data.location.model.list()) await ctx.data.location.model.sync()
      if (!ctx.data.location.provider.list()) await ctx.data.location.provider.sync()
      if (disposed) return
      const providers: Provider[] = ctx.data.location.provider.list() ?? []
      const providerNames = new Map(providers.map((provider) => [provider.id, provider.name]))
      const models: Model[] = ctx.data.location.model.list() ?? []
      const rows = models.map((model) => toRow(model, providerNames))
      setState((draft) => {
        draft.loading = false
        draft.loaded = true
        draft.error = ""
        draft.rows = rows
        if (!rows.some((row) => row.key === draft.selectedKey)) {
          draft.selectedKey = rows[0]?.key ?? ""
        }
      })
      // First load: don't open on an empty list just because free-only is on
      // and the account has no free models.
      if (!autoAdjustedFreeOnly) {
        autoAdjustedFreeOnly = true
        if (
          !rows.some((row) => row.free) &&
          settings.freeOnly === true &&
          settings.freeOnlyTouched !== true
        ) {
          await setSettings((draft) => {
            draft.freeOnly = false
          }).catch(() => {})
        }
      }
      clampSelection()
    } catch (error) {
      if (disposed) return
      setState((draft) => {
        draft.loading = false
        draft.loaded = true
        draft.error = friendlyError(error)
      })
    } finally {
      refreshInFlight = false
      if (refreshQueued && !disposed) {
        refreshQueued = false
        void refresh()
      }
    }
  }

  const scheduleRefresh = () => {
    if (timer !== undefined) clearTimeout(timer)
    timer = setTimeout(() => {
      timer = undefined
      void refresh()
    }, REFRESH_DEBOUNCE_MS)
  }

  const stops = REFRESH_EVENTS.map((type) => ctx.data.on(type, scheduleRefresh))

  const usageLimits = (): UsageLimits | undefined => {
    const client = ctx.client as unknown as UsageClient
    const experimental = client.experimental?.usage?.limits
    if (typeof experimental === "function") return experimental
    const legacy = client.usage?.limits
    if (typeof legacy === "function") return legacy
    return undefined
  }

  const usageStale = (): boolean =>
    !state.usageLoaded || Date.now() - (state.usage?.fetchedAt ?? 0) > USAGE_STALE_MS

  const refreshUsage = async (): Promise<void> => {
    if (disposed || usageInFlight) return
    const limits = usageLimits()
    if (!limits) {
      setState((draft) => {
        draft.usageLoaded = true
        draft.usageLoading = false
        draft.usage = null
        draft.usageError = "Usage isn't available in this OpenCode version."
      })
      return
    }
    usageInFlight = true
    setState((draft) => {
      draft.usageLoading = true
    })
    try {
      const result = await limits({ location: { directory: location().directory } })
      if (disposed) return
      const data = result?.data ?? null
      setState((draft) => {
        draft.usageLoading = false
        draft.usageLoaded = true
        if (!data) {
          draft.usage = null
          draft.usageError =
            "No usage data for this account. Sign in to OpenCode, then press r to retry."
          return
        }
        const snapshot: UsageSnapshot = {
          workspaceName: data.workspace?.name ?? "workspace",
          usageURL: data.workspace?.usageURL ?? "",
          go: data.go
            ? {
                rolling: toMeter(data.go.rolling),
                weekly: toMeter(data.go.weekly),
                monthly: toMeter(data.go.monthly),
              }
            : undefined,
          budgets: (data.budgets ?? []).map(toBudget),
          fetchedAt: Date.now(),
        }
        draft.usage = snapshot
        draft.usageError = ""
      })
    } catch (error) {
      if (disposed) return
      setState((draft) => {
        draft.usageLoading = false
        draft.usageLoaded = true
        draft.usage = null
        draft.usageError = `Usage unavailable: ${friendlyError(error)}. Sign in to OpenCode, then press r to retry.`
      })
    } finally {
      usageInFlight = false
    }
  }

  const selectedRow = (): ModelRow | undefined =>
    visibleRows().find((row) => row.key === state.selectedKey)

  const actions: CatalogActions = {
    state,
    settings,
    visibleRows,
    selectedRow,
    providers() {
      return uniqueProviders(state.rows)
    },
    modelLabel(providerID, modelID) {
      const key = `${providerID}/${modelID}`
      return state.rows.find((row) => row.key === key)?.name ?? key
    },
    refresh,
    refreshUsage,
    openPanel(tab) {
      if (tab) {
        actions.setTab(tab)
      }
      const opened = ctx.ui.panel.open(PANEL_NAME, { presentation: "panel" })
      if (!opened) {
        ctx.ui.toast.show({
          title: "Model Catalog",
          message: "Open a session to use the model catalog panel.",
          variant: "warning",
        })
        return
      }
      if (!state.loaded) void refresh()
      if ((tab ?? state.tab) === "usage" && usageStale()) void refreshUsage()
    },
    togglePanel() {
      if (ctx.ui.panel.current()?.name === PANEL_NAME) {
        ctx.ui.panel.close()
        return
      }
      actions.openPanel()
    },
    closePanel() {
      ctx.ui.panel.close()
    },
    setTab(tab) {
      setState((draft) => {
        draft.tab = tab
        draft.focus = "list"
      })
      void setSettings((draft) => {
        draft.tab = tab
      }).catch(() => {})
      if (tab === "usage" && usageStale()) void refreshUsage()
    },
    toggleTab() {
      actions.setTab(state.tab === "models" ? "usage" : "models")
    },
    setFilter(filter) {
      setState((draft) => {
        draft.filter = filter
      })
      clampSelection()
    },
    selectRow(key) {
      setState((draft) => {
        draft.selectedKey = key
      })
    },
    navRow(dir) {
      const next = nextSelection(visibleRows(), state.selectedKey, dir)
      if (next) {
        setState((draft) => {
          draft.selectedKey = next
        })
      }
    },
    setFocus(focus) {
      setState((draft) => {
        draft.focus = focus
      })
    },
    toggleFocus() {
      setState((draft) => {
        draft.focus = draft.focus === "list" ? "details" : "list"
      })
    },
    toggleFreeOnly() {
      void setSettings((draft) => {
        draft.freeOnly = !(draft.freeOnly !== false)
        draft.freeOnlyTouched = true
      }).catch(() => {})
      clampSelection()
    },
    setProvider(provider) {
      void setSettings((draft) => {
        draft.provider = provider
      }).catch(() => {})
      clampSelection()
    },
    async pickProvider() {
      const all = state.rows
      const options = [
        {
          title: "all providers",
          value: "all",
          description: `${all.length} models · ${all.filter((row) => row.free).length} free`,
        },
        ...actions.providers().map((provider) => {
          const models = all.filter((row) => row.provider === provider)
          return {
            title: provider,
            value: provider,
            description: `${models.length} models · ${models.filter((row) => row.free).length} free`,
          }
        }),
      ]
      const provider = await ctx.ui.dialog.select<string>({
        title: "Filter by provider",
        options,
        current: providerFilter(),
      })
      if (provider !== undefined) actions.setProvider(provider)
    },
    async promptFilter() {
      const value = await ctx.ui.dialog.prompt({
        title: "Filter models",
        placeholder: "name, provider, developer, country, modality…",
        value: state.filter,
      })
      if (value !== undefined) actions.setFilter(value)
    },
    resetFilters() {
      setState((draft) => {
        draft.filter = ""
      })
      void setSettings((draft) => {
        draft.freeOnly = state.rows.some((row) => row.free)
        draft.freeOnlyTouched = true
        draft.provider = "all"
      }).catch(() => {})
      clampSelection()
    },
    cycleSortMode() {
      void setSettings((draft) => {
        draft.sort = cycleSort(draft.sort ?? "name")
      }).catch(() => {})
    },
    toggleFlags() {
      void setSettings((draft) => {
        draft.flags = !(draft.flags !== false)
      }).catch(() => {})
    },
    toggleShowDisabled() {
      void setSettings((draft) => {
        draft.showDisabled = draft.showDisabled !== true
      }).catch(() => {})
      clampSelection()
    },
    copySelectedID() {
      const row = selectedRow()
      if (!row) {
        ctx.ui.toast.show({
          title: "Model Catalog",
          message: "Select a model first.",
          variant: "warning",
        })
        return
      }
      const renderer = ctx.renderer as unknown as {
        copyToClipboardOSC52?: (text: string) => boolean
      }
      let copied = false
      try {
        copied = renderer.copyToClipboardOSC52?.(row.id) === true
      } catch {
        copied = false
      }
      if (!copied) {
        // No OSC52 support: show the id in a prompt so it can be copied by hand.
        void ctx.ui
          .dialog.prompt({
            title: "Copy model ID",
            placeholder: row.id,
            value: row.id,
          })
          .catch(() => {})
        return
      }
      ctx.ui.toast.show({
        title: "Model Catalog",
        message: `Copied ${row.id}`,
        variant: "success",
      })
    },
    focusModel(providerID, modelID) {
      actions.setTab("models")
      const key = `${providerID}/${modelID}`
      const exists = state.rows.some((row) => row.key === key)
      setState((draft) => {
        draft.filter = exists ? "" : modelID
        draft.focus = "list"
        if (exists) draft.selectedKey = key
      })
    },
    dispose() {
      disposed = true
      for (const stop of stops) stop()
      if (timer !== undefined) clearTimeout(timer)
    },
  }

  if (settings.tab === "usage") {
    setState((draft) => {
      draft.tab = "usage"
    })
  }

  return actions
}
