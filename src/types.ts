export type Tab = "models" | "usage"

export type SortMode = "name" | "provider" | "context" | "released" | "price"

/** One model flattened from the OpenCode catalog plus curated origin data. */
export interface ModelRow {
  /** Stable selection key: providerID/modelID. */
  key: string
  /** providerID/modelID. */
  id: string
  providerID: string
  provider: string
  name: string
  family: string
  developer: string
  country: string
  countryCode: string
  free: boolean
  disabled: boolean
  inputPrice: number | null
  outputPrice: number | null
  cacheReadPrice: number | null
  cacheWritePrice: number | null
  context: number
  output: number
  released: number
  status: string
  tools: boolean
  temperature: boolean
  freeform: string[]
  inputModalities: string[]
  outputModalities: string[]
  variants: string[]
}

export interface UsageMeterState {
  percent: number
  limited: boolean
  resetsAt: number
}

export interface UsageBudgetModelState {
  name: string
  providerID: string
  modelID: string
  spent?: number
}

export interface UsageBudgetState {
  id: string
  limit: number
  spent: number
  scope: string
  per: string
  coverage: string
  models: UsageBudgetModelState[]
  vendors: string[]
  inputPriceAtLeast?: number
  resetsAt: number
  picked: boolean
  shared: boolean
}

/** Snapshot of `client.experimental.usage.limits` for the current account. */
export interface UsageSnapshot {
  workspaceName: string
  usageURL: string
  go?: {
    rolling: UsageMeterState
    weekly: UsageMeterState
    monthly: UsageMeterState
  }
  budgets: UsageBudgetState[]
  fetchedAt: number
}

export interface CatalogState {
  tab: Tab
  /** Which pane owns keyboard scrolling on the Models tab. */
  focus: "list" | "details"
  loading: boolean
  loaded: boolean
  error: string
  rows: ModelRow[]
  selectedKey: string
  filter: string
  usageLoading: boolean
  usageLoaded: boolean
  usageError: string
  usage: UsageSnapshot | null
}

export interface CatalogSettings {
  freeOnly: boolean
  /** True once the user pressed `f`; stops the auto default from adjusting. */
  freeOnlyTouched: boolean
  sort: SortMode
  provider: string
  tab: Tab
  /** Render country flag emoji (falls back to the plain country name). */
  flags: boolean
  /** Include models disabled in the provider config. */
  showDisabled: boolean
}

export type ScrollHandle = {
  scrollTop: number
  scrollTo: (position: { x: number; y: number }) => void
}
