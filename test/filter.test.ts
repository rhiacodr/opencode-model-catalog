import { describe, expect, test } from "bun:test"
import {
  basePrice,
  cycleSort,
  filterRows,
  isFreeCost,
  matchesFilter,
  nextSelection,
  sortRows,
  uniqueProviders,
} from "../src/lib/filter"
import type { ModelRow } from "../src/types"

const row = (overrides: Partial<ModelRow> = {}): ModelRow => ({
  key: "p/m",
  id: "p/m",
  providerID: "p",
  provider: "Provider",
  name: "Model",
  family: "",
  developer: "Dev",
  country: "United States",
  countryCode: "US",
  free: false,
  disabled: false,
  inputPrice: 1,
  outputPrice: 2,
  cacheReadPrice: 0.1,
  cacheWritePrice: 1,
  context: 1000,
  output: 100,
  released: 0,
  status: "active",
  tools: true,
  temperature: true,
  freeform: [],
  inputModalities: ["text"],
  outputModalities: ["text"],
  variants: [],
  ...overrides,
})

const options = (overrides: Partial<Parameters<typeof filterRows>[1]> = {}) => ({
  freeOnly: false,
  provider: "all",
  filter: "",
  showDisabled: false,
  ...overrides,
})

describe("isFreeCost", () => {
  test("true only when every tier is zero", () => {
    expect(isFreeCost([{ input: 0, output: 0, cache: { read: 0, write: 0 } }])).toBe(true)
  })
  test("false when any tier costs money", () => {
    expect(
      isFreeCost([
        { input: 0, output: 0, cache: { read: 0, write: 0 } },
        { input: 3, output: 15, cache: { read: 0.3, write: 3.75 } },
      ]),
    ).toBe(false)
  })
  test("false when cache costs money", () => {
    expect(
      isFreeCost([{ input: 0, output: 0, cache: { read: 1, write: 0 } }]),
    ).toBe(false)
  })
  test("empty or missing cost is unknown, not free", () => {
    expect(isFreeCost([])).toBe(false)
    expect(isFreeCost(undefined)).toBe(false)
  })
})

describe("basePrice", () => {
  test("prefers the untiered entry", () => {
    expect(
      basePrice([
        { input: 7, output: 8, tier: { type: "context", size: 200000 } } as never,
        { input: 3, output: 15, cache: { read: 0.3, write: 3.75 } },
      ]),
    ).toEqual({ input: 3, output: 15, cacheRead: 0.3, cacheWrite: 3.75 })
  })
  test("falls back to the first tier", () => {
    expect(basePrice([{ input: 1, output: 2 }])).toEqual({
      input: 1,
      output: 2,
      cacheRead: null,
      cacheWrite: null,
    })
  })
  test("nulls when missing", () => {
    expect(basePrice(undefined)).toEqual({
      input: null,
      output: null,
      cacheRead: null,
      cacheWrite: null,
    })
  })
})

describe("matchesFilter", () => {
  const model = row({
    name: "Claude Sonnet",
    developer: "Anthropic",
    country: "United States",
  })
  test("empty filter matches", () => {
    expect(matchesFilter(model, "")).toBe(true)
  })
  test("multi-word AND across columns", () => {
    expect(matchesFilter(model, "claude anthropic")).toBe(true)
    expect(matchesFilter(model, "claude qwen")).toBe(false)
  })
  test("searches country too", () => {
    expect(matchesFilter(model, "united")).toBe(true)
  })
  test("searches capabilities and free/paid", () => {
    expect(
      matchesFilter(row({ inputModalities: ["text", "image"], free: true }), "image"),
    ).toBe(true)
    expect(matchesFilter(row({ free: false }), "paid")).toBe(true)
    expect(matchesFilter(row({ free: true }), "free")).toBe(true)
  })
  test("is case-insensitive, trims and tolerates extra spaces", () => {
    expect(matchesFilter(model, "  CLAUDE   Anthropic ")).toBe(true)
  })
  test("matches the model id", () => {
    expect(matchesFilter(row({ id: "acme/turbo-9" }), "turbo-9")).toBe(true)
  })
})

describe("filterRows", () => {
  const rows = [
    row({ key: "a/1", name: "Alpha", provider: "A", free: true }),
    row({ key: "b/2", name: "Beta", provider: "B", free: false }),
    row({ key: "a/3", name: "Gamma", provider: "A", free: false }),
  ]
  test("free only", () => {
    expect(filterRows(rows, options({ freeOnly: true })).map((r) => r.key)).toEqual(["a/1"])
  })
  test("provider filter", () => {
    expect(filterRows(rows, options({ provider: "A" })).map((r) => r.key)).toEqual(["a/1", "a/3"])
  })
  test("text filter combines", () => {
    expect(filterRows(rows, options({ filter: "gamma" })).map((r) => r.key)).toEqual(["a/3"])
  })
  test("disabled models are hidden unless asked for", () => {
    const withDisabled = [...rows, row({ key: "d/4", name: "Delta", disabled: true })]
    expect(
      filterRows(withDisabled, options()).map((r) => r.key),
    ).toEqual(["a/1", "b/2", "a/3"])
    expect(
      filterRows(withDisabled, options({ showDisabled: true })).map((r) => r.key),
    ).toContain("d/4")
  })
})

describe("sortRows", () => {
  const rows = [
    row({ key: "a", name: "B", context: 100, provider: "Z", released: 10, inputPrice: 5 }),
    row({ key: "b", name: "A", context: 300, provider: "Y", released: 30, inputPrice: 0 }),
    row({ key: "c", name: "C", context: 200, provider: "X", released: 20, inputPrice: 2 }),
  ]
  test("name", () => {
    expect(sortRows(rows, "name").map((r) => r.key)).toEqual(["b", "a", "c"])
  })
  test("context descending", () => {
    expect(sortRows(rows, "context").map((r) => r.key)).toEqual(["b", "c", "a"])
  })
  test("released descending", () => {
    expect(sortRows(rows, "released").map((r) => r.key)).toEqual(["b", "c", "a"])
  })
  test("provider", () => {
    expect(sortRows(rows, "provider").map((r) => r.key)).toEqual(["c", "b", "a"])
  })
  test("price ascending, free first", () => {
    expect(sortRows(rows, "price").map((r) => r.key)).toEqual(["b", "c", "a"])
  })
  test("price puts unknown prices last", () => {
    const withUnknown = [...rows, row({ key: "d", name: "D", inputPrice: null, outputPrice: null })]
    expect(sortRows(withUnknown, "price").map((r) => r.key)).toEqual(["b", "c", "a", "d"])
  })
  test("does not mutate the input", () => {
    sortRows(rows, "context")
    expect(rows.map((r) => r.key)).toEqual(["a", "b", "c"])
  })
})

describe("cycleSort", () => {
  test("cycles through every mode and wraps", () => {
    expect(cycleSort("name")).toBe("provider")
    expect(cycleSort("provider")).toBe("context")
    expect(cycleSort("context")).toBe("released")
    expect(cycleSort("released")).toBe("price")
    expect(cycleSort("price")).toBe("name")
  })
})

describe("nextSelection", () => {
  const rows = [row({ key: "a" }), row({ key: "b" }), row({ key: "c" })]
  test("moves and clamps", () => {
    expect(nextSelection(rows, "a", 1)).toBe("b")
    expect(nextSelection(rows, "c", 1)).toBe("c")
    expect(nextSelection(rows, "a", -1)).toBe("a")
  })
  test("starts at an end when nothing is selected", () => {
    expect(nextSelection(rows, "nope", 1)).toBe("a")
    expect(nextSelection(rows, "nope", -1)).toBe("c")
  })
  test("empty list", () => {
    expect(nextSelection([], "a", 1)).toBe("")
  })
})

describe("uniqueProviders", () => {
  test("dedupes and sorts", () => {
    expect(uniqueProviders([row({ provider: "B" }), row({ provider: "A" }), row({ provider: "B" })])).toEqual(["A", "B"])
  })
})
