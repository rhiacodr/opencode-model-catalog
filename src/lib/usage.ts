import type { UsageMeterState } from "../types"

export type MeterLevel = "success" | "warning" | "error"

/** Percent as a solid/empty block bar of the requested width. */
export function meterBar(percent: number, width: number): string {
  const size = Math.max(1, Math.floor(width))
  const clamped = Math.min(100, Math.max(0, Number.isFinite(percent) ? percent : 0))
  const filled = Math.round((clamped / 100) * size)
  return "█".repeat(filled) + "░".repeat(size - filled)
}

/** Green under 70%, amber under 90%, red at/above 90% or when limited. */
export function meterLevel(percent: number, limited = false): MeterLevel {
  if (limited || percent >= 90) return "error"
  if (percent >= 70) return "warning"
  return "success"
}

/** "in 2h 14m" / "in 3d" / "now" for a reset timestamp. */
export function resetLabel(resetsAt: number, now: number): string {
  if (!Number.isFinite(resetsAt) || resetsAt <= 0) return "unknown"
  const delta = resetsAt - now
  if (delta <= 0) return "now"
  const minutes = Math.round(delta / 60_000)
  if (minutes < 60) return `in ${minutes}m`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours < 48) return rest > 0 ? `in ${hours}h ${rest}m` : `in ${hours}h`
  const days = Math.round(hours / 24)
  return `in ${days}d`
}

/**
 * Absolute local time for a reset: "18:32" when it lands today, otherwise
 * "01-05 09:00". Empty for unknown timestamps.
 */
export function resetShort(resetsAt: number, now: number): string {
  if (!Number.isFinite(resetsAt) || resetsAt <= 0) return ""
  const then = new Date(resetsAt)
  const today = new Date(now)
  if (Number.isNaN(then.getTime())) return ""
  const pad = (value: number) => String(value).padStart(2, "0")
  const time = `${pad(then.getHours())}:${pad(then.getMinutes())}`
  if (then.toDateString() === today.toDateString()) return time
  return `${pad(then.getMonth() + 1)}-${pad(then.getDate())} ${time}`
}

/** "in 2h 14m → 18:32" for meter and budget rows. */
export function resetHint(resetsAt: number, now: number): string {
  const label = resetLabel(resetsAt, now)
  const short = resetShort(resetsAt, now)
  return short ? `${label} → ${short}` : label
}

/** "62%" with no decimals. */
export function percentLabel(percent: number): string {
  if (!Number.isFinite(percent)) return "0%"
  return `${Math.round(Math.min(100, Math.max(0, percent)))}%`
}

/** "$3.20 / $10" for budget rows. */
export function budgetLabel(spent: number, limit: number): string {
  return `$${money(spent)} / $${money(limit)}`
}

/** Spent / limit as a 0-100 percentage (0 when the limit is unknown). */
export function budgetPercent(spent: number, limit: number): number {
  if (!Number.isFinite(limit) || limit <= 0) return 0
  const percent = (spent / limit) * 100
  return Math.min(100, Math.max(0, percent))
}

/** Money left in a budget, never below zero. */
export function remaining(limit: number, spent: number): number {
  if (!Number.isFinite(limit)) return 0
  return Math.max(0, limit - (Number.isFinite(spent) ? spent : 0))
}

/** Allowance left in a percentage meter. */
export function remainingPercent(percent: number): number {
  if (!Number.isFinite(percent)) return 100
  return Math.min(100, Math.max(0, 100 - percent))
}

export function meterSummary(meter: UsageMeterState): string {
  return `${percentLabel(meter.percent)}${meter.limited ? " LIMITED" : ""}`
}

function money(value: number): string {
  if (!Number.isFinite(value)) return "?"
  const rounded = Math.round(value * 100) / 100
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2)
}
