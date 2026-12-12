/** Stable identifiers for the plugin, its panel, commands, and stores. */
export const PANEL_NAME = "opencode-model-catalog.panel"
export const COMMAND_ID = "opencode-model-catalog.open"
export const STATE_STORE_KEY = "opencode-model-catalog-state"
export const SETTINGS_STORE_KEY = "opencode-model-catalog-settings"

/**
 * Default keybind. `<leader>m` is OpenCode's model picker, so the catalog uses
 * `<leader>h`; override with the `keybind` plugin option when registering.
 */
export const DEFAULT_KEYBIND = "<leader>h"

/** Below this panel width the model list and details stack vertically. */
export const WIDE_MIN_WIDTH = 80
