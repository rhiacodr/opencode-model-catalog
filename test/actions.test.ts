import { describe, expect, test } from "bun:test"
import { createStore, produce } from "solid-js/store"
import type { Context } from "@opencode/plugin/tui/context"
import { createActions } from "../src/state/actions"

/** Minimal in-memory Context: real Solid stores, fake catalog data. */
function fakeContext(models: unknown[], providers: unknown[]): Context {
  const makeStore = <T extends object>(initial: T) => {
    const [store, setStore] = createStore<T>(structuredClone(initial))
    const mutate = (mutation: (draft: T) => void) => {
      setStore(produce(mutation))
    }
    return [store, mutate] as const
  }
  return {
    options: {},
    location: undefined,
    data: {
      location: {
        default: () => ({ directory: "/tmp/workspace" }),
        model: {
          list: () => models,
          sync: async () => {},
        },
        provider: {
          list: () => providers,
          sync: async () => {},
        },
      },
      on: () => () => {},
    },
    storage: {
      memory: <T extends object>(key: string, options: { initial: T }) => makeStore(options.initial),
      store: <T extends object>(key: string, options: { initial: T }) => {
        const [store, mutate] = makeStore(options.initial)
        return [store, async (mutation: (draft: T) => void) => mutate(mutation)] as const
      },
    },
    ui: {
      panel: {
        open: () => true,
        close: () => {},
        current: () => undefined,
      },
      toast: { show: () => {} },
      dialog: {
        select: async () => undefined,
        prompt: async () => undefined,
      },
    },
    client: {},
    theme: {},
    keymap: { layer: () => {} },
  } as unknown as Context
}

const model = (id: string, providerID: string, overrides: Record<string, unknown> = {}) => ({
  id,
  modelID: id,
  providerID,
  name: id,
  family: "",
  capabilities: { tools: true, input: ["text"], output: ["text"], temperature: true },
  variants: [],
  time: { released: 0 },
  cost: [{ input: 3, output: 15, cache: { read: 0.3, write: 3.75 } }],
  status: "active",
  enabled: true,
  limit: { context: 128000, output: 8000 },
  ...overrides,
})

describe("createActions", () => {
  test("refresh builds rows from the catalog", async () => {
    const ctx = fakeContext(
      [model("claude-x", "anthropic"), model("qwen-x", "opencode", { family: "qwen" })],
      [
        { id: "anthropic", name: "Anthropic" },
        { id: "opencode", name: "OpenCode" },
      ],
    )
    const actions = createActions(ctx)
    await actions.refresh()
    expect(actions.state.loaded).toBe(true)
    expect(actions.state.error).toBe("")
    expect(actions.state.rows.length).toBe(2)
    const qwen = actions.state.rows.find((row) => row.key === "opencode/qwen-x")
    expect(qwen?.developer).toBe("Alibaba (Qwen)")
    expect(qwen?.country).toBe("China")
    actions.dispose()
  })

  test("disabled models are hidden by default and shown on demand", async () => {
    const ctx = fakeContext(
      [model("on", "p"), model("off", "p", { enabled: false })],
      [{ id: "p", name: "P" }],
    )
    const actions = createActions(ctx)
    await actions.refresh()
    expect(actions.state.rows.length).toBe(2)
    expect(actions.visibleRows().map((row) => row.key)).toEqual(["p/on"])
    actions.toggleShowDisabled()
    expect(actions.visibleRows().map((row) => row.key)).toEqual(["p/off", "p/on"])
    actions.dispose()
  })

  test("free-only stays on when the catalog has free models", async () => {
    const ctx = fakeContext(
      [
        model("free", "p", { cost: [{ input: 0, output: 0, cache: { read: 0, write: 0 } }] }),
        model("paid", "p"),
      ],
      [{ id: "p", name: "P" }],
    )
    const actions = createActions(ctx)
    await actions.refresh()
    expect(actions.settings.freeOnly).toBe(true)
    expect(actions.visibleRows().map((row) => row.key)).toEqual(["p/free"])
    actions.toggleFreeOnly()
    expect(actions.settings.freeOnlyTouched).toBe(true)
    expect(actions.visibleRows().length).toBe(2)
    actions.dispose()
  })

  test("free-only auto-disables on first load when there are no free models", async () => {
    const ctx = fakeContext([model("paid", "p")], [{ id: "p", name: "P" }])
    const actions = createActions(ctx)
    await actions.refresh()
    expect(actions.settings.freeOnly).toBe(false)
    expect(actions.visibleRows().map((row) => row.key)).toEqual(["p/paid"])
    actions.dispose()
  })

  test("filter and provider narrow the visible rows", async () => {
    const ctx = fakeContext(
      [model("alpha", "a"), model("beta", "b")],
      [
        { id: "a", name: "A" },
        { id: "b", name: "B" },
      ],
    )
    const actions = createActions(ctx)
    await actions.refresh()
    actions.setFilter("beta")
    expect(actions.visibleRows().map((row) => row.key)).toEqual(["b/beta"])
    actions.setFilter("")
    actions.setProvider("A")
    expect(actions.visibleRows().map((row) => row.key)).toEqual(["a/alpha"])
    actions.dispose()
  })

  test("a filter that hides the selection clamps it to the first visible row", async () => {
    const ctx = fakeContext(
      [model("alpha", "a"), model("beta", "b")],
      [
        { id: "a", name: "A" },
        { id: "b", name: "B" },
      ],
    )
    const actions = createActions(ctx)
    await actions.refresh()
    actions.selectRow("b/beta")
    actions.setFilter("alpha")
    expect(actions.state.selectedKey).toBe("a/alpha")
    actions.dispose()
  })

  test("selection navigation follows the visible list", async () => {
    const ctx = fakeContext(
      [model("b", "p"), model("a", "p")],
      [{ id: "p", name: "P" }],
    )
    const actions = createActions(ctx)
    await actions.refresh()
    // Selection sticks to the remembered model; navigation follows the
    // visible (name-sorted) order: a then b.
    expect(actions.state.selectedKey).toBe("p/b")
    actions.navRow(-1)
    expect(actions.state.selectedKey).toBe("p/a")
    actions.navRow(-1)
    expect(actions.state.selectedKey).toBe("p/a")
    actions.navRow(1)
    expect(actions.state.selectedKey).toBe("p/b")
    actions.dispose()
  })

  test("flags toggle", async () => {
    const actions = createActions(fakeContext([], []))
    expect(actions.settings.flags).toBe(true)
    actions.toggleFlags()
    expect(actions.settings.flags).toBe(false)
    actions.dispose()
  })

  test("refresh keeps the selection while it exists and repairs it when removed", async () => {
    const models = [model("a", "p"), model("b", "p")]
    const ctx = fakeContext(models, [{ id: "p", name: "P" }])
    const actions = createActions(ctx)
    await actions.refresh()
    actions.selectRow("p/b")
    await actions.refresh()
    expect(actions.state.selectedKey).toBe("p/b")
    models.length = 0
    models.push(model("a", "p"))
    await actions.refresh()
    expect(actions.state.selectedKey).toBe("p/a")
    actions.dispose()
  })

  test("a provider filter with no matches clears the selection", async () => {
    const ctx = fakeContext([model("a", "p")], [{ id: "p", name: "P" }])
    const actions = createActions(ctx)
    await actions.refresh()
    actions.setProvider("ghost")
    expect(actions.visibleRows().length).toBe(0)
    expect(actions.state.selectedKey).toBe("")
    actions.dispose()
  })

  test("focusModel with an unknown model falls back to a text filter", async () => {
    const ctx = fakeContext([model("alpha", "p")], [{ id: "p", name: "P" }])
    const actions = createActions(ctx)
    await actions.refresh()
    actions.focusModel("x", "nope")
    expect(actions.state.tab).toBe("models")
    expect(actions.state.filter).toBe("nope")
    actions.dispose()
  })

  test("catalog events trigger a debounced refresh and dispose unsubscribes", async () => {
    const models = [model("a", "p")]
    const ctx = fakeContext(models, [{ id: "p", name: "P" }])
    const handlers = new Set<() => void>()
    ;(
      ctx.data as unknown as {
        on: (type: string, handler: () => void) => () => void
      }
    ).on = (_type, handler) => {
      handlers.add(handler)
      return () => handlers.delete(handler)
    }
    const actions = createActions(ctx)
    await actions.refresh()
    models.push(model("b", "p"))
    for (const handler of handlers) handler()
    await Bun.sleep(500)
    expect(actions.state.rows.some((row) => row.key === "p/b")).toBe(true)
    actions.dispose()
    expect(handlers.size).toBe(0)
  })

  test("focus toggles between list and details", () => {
    const actions = createActions(fakeContext([], []))
    expect(actions.state.focus).toBe("list")
    actions.toggleFocus()
    expect(actions.state.focus).toBe("details")
    actions.setFocus("list")
    expect(actions.state.focus).toBe("list")
    actions.dispose()
  })

  test("resetFilters clears text/provider and restores a sensible free default", async () => {
    const ctx = fakeContext(
      [
        model("free", "p", { cost: [{ input: 0, output: 0, cache: { read: 0, write: 0 } }] }),
        model("paid", "p"),
      ],
      [{ id: "p", name: "P" }],
    )
    const actions = createActions(ctx)
    await actions.refresh()
    actions.setFilter("free")
    actions.setProvider("P")
    actions.toggleFreeOnly()
    expect(actions.settings.freeOnly).toBe(false)
    actions.resetFilters()
    expect(actions.state.filter).toBe("")
    expect(actions.settings.provider).toBe("all")
    expect(actions.settings.freeOnly).toBe(true)
    actions.dispose()
  })

  test("provider picker options carry model and free counts", async () => {
    const ctx = fakeContext(
      [
        model("free", "p", { cost: [{ input: 0, output: 0, cache: { read: 0, write: 0 } }] }),
        model("paid", "p"),
        model("other", "q"),
      ],
      [
        { id: "p", name: "P" },
        { id: "q", name: "Q" },
      ],
    )
    let captured: { options?: Array<{ title: string; description?: string }> } = {}
    const dialog = ctx.ui.dialog as unknown as {
      select: (input: unknown) => Promise<unknown>
    }
    dialog.select = async (input) => {
      captured = input as typeof captured
      return undefined
    }
    const actions = createActions(ctx)
    await actions.refresh()
    await actions.pickProvider()
    expect(captured.options?.[0]?.title).toBe("all providers")
    expect(captured.options?.[0]?.description).toBe("3 models · 1 free")
    expect(captured.options?.find((option) => option.title === "P")?.description).toBe(
      "2 models · 1 free",
    )
    actions.dispose()
  })

  test("usage without an API reports a friendly message", async () => {
    const ctx = fakeContext([], [])
    const actions = createActions(ctx)
    await actions.refreshUsage()
    expect(actions.state.usageLoaded).toBe(true)
    expect(actions.state.usageError).toContain("isn't available")
    actions.dispose()
  })

  test("usage API failure is reported, not thrown", async () => {
    const ctx = fakeContext([], [])
    ;(ctx as unknown as { client: unknown }).client = {
      experimental: {
        usage: {
          limits: async () => {
            throw new Error("401 unauthorized")
          },
        },
      },
    }
    const actions = createActions(ctx)
    await actions.refreshUsage()
    expect(actions.state.usage).toBeNull()
    expect(actions.state.usageError).toContain("Usage unavailable")
    expect(actions.state.usageError).toContain("401")
    actions.dispose()
  })

  test("legacy usage.limits is used when the experimental API is missing", async () => {
    const ctx = fakeContext([], [])
    ;(ctx as unknown as { client: unknown }).client = {
      usage: {
        limits: async () => ({
          data: { workspace: { id: "w", name: "Legacy", usageURL: "" }, budgets: [] },
        }),
      },
    }
    const actions = createActions(ctx)
    await actions.refreshUsage()
    expect(actions.state.usageError).toBe("")
    expect(actions.state.usage?.workspaceName).toBe("Legacy")
    actions.dispose()
  })

  test("usage snapshot is normalized", async () => {
    const ctx = fakeContext([], [])
    ;(ctx as unknown as { client: unknown }).client = {
      experimental: {
        usage: {
          limits: async () => ({
            data: {
              workspace: { id: "ws", name: "Personal", usageURL: "https://opencode.ai" },
              go: {
                rolling: { percent: 62, limited: false, resetsAt: 5 },
                weekly: { percent: 24, limited: false, resetsAt: 6 },
                monthly: { percent: 11, limited: true, resetsAt: 7 },
              },
              budgets: [
                {
                  id: "main",
                  limit: 10,
                  spent: 3.2,
                  scope: "combined",
                  per: "model",
                  coverage: "all",
                  models: [{ providerID: "p", modelID: "m", name: "M", spent: 1.5 }],
                  vendors: ["Acme"],
                  inputPriceAtLeast: 2,
                  resetsAt: 8,
                  picked: true,
                  shared: false,
                },
              ],
            },
          }),
        },
      },
    }
    const actions = createActions(ctx)
    await actions.refreshUsage()
    expect(actions.state.usageError).toBe("")
    expect(actions.state.usage?.workspaceName).toBe("Personal")
    expect(actions.state.usage?.go?.rolling.percent).toBe(62)
    expect(actions.state.usage?.budgets[0]?.models[0]?.spent).toBe(1.5)
    expect(actions.state.usage?.budgets[0]?.vendors).toEqual(["Acme"])
    expect(actions.state.usage?.budgets[0]?.inputPriceAtLeast).toBe(2)
    actions.dispose()
  })
})
