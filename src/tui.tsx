/** @jsxImportSource @opentui/solid */
import { Plugin } from "@opencode/plugin/tui"
import { CatalogPanel } from "./components/CatalogPanel"
import { SidebarView } from "./components/SidebarView"
import { COMMAND_ID, DEFAULT_KEYBIND } from "./config"
import { createActions } from "./state/actions"

export default Plugin.define({
  id: "opencode-model-catalog.cli",
  setup(ctx) {
    const actions = createActions(ctx)
    const bindOption =
      typeof ctx.options.keybind === "string" ? ctx.options.keybind : undefined
    const bindLabel = bindOption ?? DEFAULT_KEYBIND

    const stopSidebar = ctx.ui.slot({
      append: "sidebar.content",
      render: (input) => (
        <SidebarView
          ctx={ctx}
          actions={actions}
          bindLabel={bindLabel}
          sessionID={input.sessionID}
        />
      ),
    })

    const stopPanel = ctx.ui.slot({
      append: "session.panel",
      render: (input) => <CatalogPanel ctx={ctx} input={input} actions={actions} />,
    })

    ctx.keymap.layer(() => ({
      mode: "global",
      priority: 15,
      commands: [
        {
          id: COMMAND_ID,
          title: "Model Catalog: Toggle Panel",
          group: "Model Catalog",
          bind: bindLabel,
          palette: true,
          slash: { name: "model-catalog", aliases: ["mc", "catalog"] },
          run: () => actions.togglePanel(),
        },
      ],
    }))

    void actions.refresh()
    void actions.refreshUsage()

    return () => {
      stopSidebar()
      stopPanel()
      actions.dispose()
    }
  },
})
