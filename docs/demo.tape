# Demo GIF for the README.
#
# Requirements: brew install vhs, this plugin installed (npm package or a
# local cli.json entry), and a few providers/models configured. Uses the
# default keybind (<leader>h with the ctrl+x leader); adjust the keystrokes if
# you overrode `keybind`.
#
#   vhs docs/demo.tape
#
# A fresh session is created so your history never appears in the recording.

Output docs/demo.gif

Set FontSize 16
Set Width 1200
Set Height 700
Set Padding 20
Set Theme "Catppuccin Mocha"

Type "opencode"
Enter
Sleep 10s

# Start a clean session.
Ctrl+X
Sleep 400ms
Type "n"
Sleep 4s

# Open the Model Catalog (ctrl+x, then h).
Ctrl+X
Sleep 400ms
Type "h"
Sleep 3s

# Show paid models too, then back to free-only.
Type "f"
Sleep 2s
Type "f"
Sleep 1s

# Cycle the sort to context window.
Type "s"
Sleep 1s
Type "s"
Sleep 2s

# Focus the details pane, scroll it, and come back.
Enter
Sleep 1s
Type "j"
Sleep 500ms
Type "j"
Sleep 2s
Enter
Sleep 1s

# Copy the selected model id (OSC52), then open the Usage tab.
Type "y"
Sleep 2s
Tab
Sleep 5s

# Back to the catalog and close.
Tab
Sleep 1s
Escape
Sleep 2s
