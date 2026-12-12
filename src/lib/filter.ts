import type { ModelRow, SortMode } from "../types"

export interface CostTierLike {
  input: number
  output: number
  cache?: { read: number; write: number }
}

/**
 * A model is free only when every cost tier is zero (input, output and both
 * cache prices). An empty or missing cost list means "unknown", not free.
 */
export function isFreeCost(cost: CostTierLike[] | undefined): boolean {
  if (!cost || cost.length === 0) return false
  return cost.every(
    (tier) =>
      tier.input === 0 &&
      tier.output === 0 &&
      (tier.cache?.read ?? 0) === 0 &&
      (tier.cache?.write ?? 0) === 0,
  )
}

export interface BasePrice {
  input: number | null
  output: number | null
  cacheRead: number | null
  cacheWrite: number | null
}

/** Cheapest base tier price (the untiered entry when present). */
export function basePrice(cost: CostTierLike[] | undefined): BasePrice {
  if (!cost || cost.length === 0) {
    return { input: null, output: null, cacheRead: null, cacheWrite: null }
  }
  const base =
    cost.find((tier) => !("tier" in tier) || !(tier as { tier?: unknown }).tier) ??
    cost[0]
  return {
    input: base.input,
    output: base.output,
    cacheRead: base.cache?.read ?? null,
    cacheWrite: base.cache?.write ?? null,
  }
}

export interface FilterOptions {
  freeOnly: boolean
  provider: string
  filter: string
  showDisabled: boolean
}

export type FilterableRow = Pick<
  ModelRow,
  | "name"
  | "id"
  | "provider"
  | "developer"
  | "country"
  | "family"
  | "free"
  | "inputModalities"
  | "outputModalities"
>

/** Case-insensitive, multi-word match across the useful columns. */
export function matchesFilter(row: FilterableRow, filter: string): boolean {
  const needle = filter.trim().toLowerCase()
  if (!needle) return true
  const haystack = [
    row.name,
    row.id,
    row.provider,
    row.developer,
    row.country,
    row.family,
    row.inputModalities.join(" "),
    row.outputModalities.join(" "),
    row.free ? "free" : "paid",
  ]
    .join(" ")
    .toLowerCase()
  return needle.split(/\s+/).every((part) => haystack.includes(part))
}

export function filterRows(rows: ModelRow[], options: FilterOptions): ModelRow[] {
  return rows.filter(
    (row) =>
      (!options.freeOnly || row.free) &&
      (options.showDisabled || !row.disabled) &&
      (options.provider === "all" || row.provider === options.provider) &&
      matchesFilter(row, options.filter),
  )
}

export function sortRows(rows: ModelRow[], sort: SortMode): ModelRow[] {
  const sorted = [...rows]
  switch (sort) {
    case "provider":
      sorted.sort(
        (a, b) => a.provider.localeCompare(b.provider) || a.name.localeCompare(b.name),
      )
      break
    case "context":
      sorted.sort((a, b) => b.context - a.context || a.name.localeCompare(b.name))
      break
    case "released":
      sorted.sort((a, b) => b.released - a.released || a.name.localeCompare(b.name))
      break
    case "price":
      // Free first, then cheapest input price; unknown prices last.
      sorted.sort(
        (a, b) =>
          Number(a.inputPrice ?? Number.POSITIVE_INFINITY) -
            Number(b.inputPrice ?? Number.POSITIVE_INFINITY) ||
          Number(a.outputPrice ?? Number.POSITIVE_INFINITY) -
            Number(b.outputPrice ?? Number.POSITIVE_INFINITY) ||
          a.name.localeCompare(b.name),
      )
      break
    default:
      sorted.sort((a, b) => a.name.localeCompare(b.name))
  }
  return sorted
}

const SORT_ORDER: SortMode[] = ["name", "provider", "context", "released", "price"]

export function cycleSort(sort: SortMode): SortMode {
  const index = SORT_ORDER.indexOf(sort)
  return SORT_ORDER[(index + 1) % SORT_ORDER.length]
}

export function uniqueProviders(rows: ModelRow[]): string[] {
  return [...new Set(rows.map((row) => row.provider))].sort((a, b) => a.localeCompare(b))
}

/** Next selection after navigating `dir` through the visible rows. */
export function nextSelection(
  rows: ModelRow[],
  selectedKey: string,
  dir: 1 | -1,
): string {
  if (rows.length === 0) return ""
  const index = rows.findIndex((row) => row.key === selectedKey)
  const next =
    index < 0
      ? dir === 1
        ? 0
        : rows.length - 1
      : Math.min(rows.length - 1, Math.max(0, index + dir))
  return rows[next]?.key ?? ""
}
