import { describe, expect, test } from "bun:test"
import {
  budgetLabel,
  budgetPercent,
  meterBar,
  meterLevel,
  percentLabel,
  remaining,
  remainingPercent,
  resetHint,
  resetLabel,
  resetShort,
} from "../src/lib/usage"
import {
  formatCount,
  formatDate,
  formatPrice,
  formatTokens,
  priceBadge,
} from "../src/lib/format"

describe("meterBar", () => {
  test("fills proportionally", () => {
    expect(meterBar(50, 10)).toBe("█████░░░░░")
    expect(meterBar(0, 4)).toBe("░░░░")
    expect(meterBar(100, 4)).toBe("████")
  })
  test("clamps out-of-range values", () => {
    expect(meterBar(-10, 4)).toBe("░░░░")
    expect(meterBar(140, 4)).toBe("████")
    expect(meterBar(Number.NaN, 4)).toBe("░░░░")
  })
})

describe("meterLevel", () => {
  test("thresholds", () => {
    expect(meterLevel(10)).toBe("success")
    expect(meterLevel(69)).toBe("success")
    expect(meterLevel(70)).toBe("warning")
    expect(meterLevel(90)).toBe("error")
    expect(meterLevel(10, true)).toBe("error")
  })
})

describe("resetLabel", () => {
  const now = 1_000_000_000_000
  test("formats deltas", () => {
    expect(resetLabel(now + 30_000, now)).toBe("in 1m")
    expect(resetLabel(now + 2 * 60 * 60_000 + 14 * 60_000, now)).toBe("in 2h 14m")
    expect(resetLabel(now + 3 * 24 * 60 * 60_000, now)).toBe("in 3d")
    expect(resetLabel(now - 1, now)).toBe("now")
    expect(resetLabel(0, now)).toBe("unknown")
  })
})

describe("resetShort / resetHint", () => {
  const now = new Date(2026, 0, 5, 9, 0, 0).getTime() // Jan 5 2026, 09:00 local
  test("same day shows only the clock time", () => {
    const later = new Date(2026, 0, 5, 18, 32).getTime()
    expect(resetShort(later, now)).toBe("18:32")
  })
  test("another day includes the date", () => {
    const later = new Date(2026, 0, 7, 8, 5).getTime()
    expect(resetShort(later, now)).toBe("01-07 08:05")
  })
  test("unknown timestamps are empty", () => {
    expect(resetShort(0, now)).toBe("")
  })
  test("hint combines relative and absolute", () => {
    const later = new Date(2026, 0, 5, 11, 0).getTime()
    expect(resetHint(later, now)).toBe("in 2h → 11:00")
  })
})

describe("percentLabel / budgetLabel", () => {
  test("percent clamps and rounds", () => {
    expect(percentLabel(61.6)).toBe("62%")
    expect(percentLabel(-5)).toBe("0%")
    expect(percentLabel(120)).toBe("100%")
  })
  test("budget money", () => {
    expect(budgetLabel(3.2, 10)).toBe("$3.20 / $10")
    expect(budgetLabel(0, 5)).toBe("$0 / $5")
  })
  test("budget percent clamps", () => {
    expect(budgetPercent(3.2, 10)).toBe(32)
    expect(budgetPercent(12, 10)).toBe(100)
    expect(budgetPercent(1, 0)).toBe(0)
  })
  test("remaining money and percent", () => {
    expect(remaining(10, 3.2)).toBeCloseTo(6.8)
    expect(remaining(10, 12)).toBe(0)
    expect(remaining(Number.NaN, 1)).toBe(0)
    expect(remainingPercent(62)).toBe(38)
    expect(remainingPercent(120)).toBe(0)
    expect(remainingPercent(Number.NaN)).toBe(100)
  })
})

describe("format helpers", () => {
  test("tokens", () => {
    expect(formatTokens(131072)).toBe("131K")
    expect(formatTokens(262144)).toBe("262K")
    expect(formatTokens(1_048_576)).toBe("1M")
    expect(formatTokens(200_000)).toBe("200K")
    expect(formatTokens(0)).toBe("?")
  })
  test("token boundaries", () => {
    expect(formatTokens(999)).toBe("999")
    expect(formatTokens(1000)).toBe("1K")
    expect(formatTokens(1500)).toBe("1.5K")
    expect(formatTokens(10_000_000)).toBe("10M")
    expect(formatTokens(Number.NaN)).toBe("?")
  })
  test("token unit promotion at the rounding boundary", () => {
    expect(formatTokens(999_499)).toBe("999K")
    expect(formatTokens(999_500)).toBe("1M")
    expect(formatTokens(999_999)).toBe("1M")
  })
  test("counts", () => {
    expect(formatCount(12_345)).toBe("12.3K")
    expect(formatCount(0)).toBe("0")
    expect(formatCount(999)).toBe("999")
    expect(formatCount(15_000_000)).toBe("15M")
  })
  test("prices", () => {
    expect(formatPrice(3)).toBe("$3")
    expect(formatPrice(15)).toBe("$15")
    expect(formatPrice(0.15)).toBe("$0.15")
    expect(formatPrice(0)).toBe("$0")
    expect(formatPrice(0.005)).toBe("$0.01")
    expect(formatPrice(1.5)).toBe("$1.50")
    expect(formatPrice(Number.NaN)).toBe("?")
  })
  test("dates", () => {
    expect(formatDate(0)).toBe("unknown")
    expect(formatDate(Number.NaN)).toBe("unknown")
    expect(formatDate(Date.UTC(2025, 10, 20))).toBe("2025-11-20")
  })
  test("price badge", () => {
    expect(priceBadge(true, 0, 0)).toBe("FREE")
    expect(priceBadge(false, null, null)).toBe("?")
    expect(priceBadge(false, 3, 15)).toBe("$3/$15")
  })
})
