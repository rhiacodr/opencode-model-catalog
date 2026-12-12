/** Human-readable formatting helpers shared by the list, details and sidebar. */

/** 131072 -> "128K", 1048576 -> "1M", 1500 -> "1.5K". */
export function formatTokens(tokens: number): string {
  if (!Number.isFinite(tokens) || tokens <= 0) return "?"
  if (tokens >= 1_000_000) {
    const millions = tokens / 1_000_000
    return `${millions >= 10 ? Math.round(millions) : trim(millions)}M`
  }
  // 999_500..999_999 would round to "1000K"; promote to "1M" instead.
  if (tokens >= 999_500) return `${trim(tokens / 1_000_000)}M`
  if (tokens >= 1_000) {
    const thousands = tokens / 1_000
    return `${thousands >= 10 ? Math.round(thousands) : trim(thousands)}K`
  }
  return String(Math.round(tokens))
}

/** 12_345 -> "12.3K" (compact counts for the usage view). */
export function formatCount(count: number): string {
  if (!Number.isFinite(count) || count <= 0) return "0"
  if (count >= 1_000_000) return `${trim(count / 1_000_000)}M`
  if (count >= 1_000) return `${trim(count / 1_000)}K`
  return String(Math.round(count))
}

/** USD per million tokens: 3 -> "$3", 0.15 -> "$0.15", 0 -> "$0". */
export function formatPrice(price: number): string {
  if (!Number.isFinite(price) || price < 0) return "?"
  if (price === 0) return "$0"
  if (price >= 1) {
    const rounded = Math.round(price * 100) / 100
    return `$${Number.isInteger(rounded) ? rounded : rounded.toFixed(2)}`
  }
  return `$${price.toFixed(2).replace(/0+$/, "").replace(/\.$/, "")}`
}

/** Epoch ms -> "2025-11-20"; 0/unknown -> "unknown". */
export function formatDate(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return "unknown"
  const date = new Date(ms)
  if (Number.isNaN(date.getTime())) return "unknown"
  return date.toISOString().slice(0, 10)
}

/** List-row price cell: "FREE" or "$3/$15" (input/output per MTok). */
export function priceBadge(free: boolean, input: number | null, output: number | null): string {
  if (free) return "FREE"
  if (input === null && output === null) return "?"
  const inLabel = input === null ? "?" : formatPrice(input)
  const outLabel = output === null ? "?" : formatPrice(output)
  return `${inLabel}/${outLabel}`
}

function trim(value: number): string {
  return String(Math.round(value * 10) / 10)
}
