---
name: cosmos-theme
description: Help with the Cosmos Nebula theme for the Claude desktop app. Use when the user asks how to update it, how to turn its auto-update on, what the /cosmos commands do, or why the space backdrop (nebula, stars) doesn't show.
---

# Cosmos Nebula theme

The `cosmos-nebula-theme` plugin, from the marketplace of the same name
(github.com/ZioFester90/cosmos-nebula-theme), draws an animated deep-space backdrop in
the Claude desktop app's Code tab.

## Updating

Claude Code leaves auto-update off for marketplaces outside Anthropic's own, so a new
version of the theme doesn't arrive by itself. Tell the user how to turn it on, once:
`/plugin`, then the **Marketplaces** tab, select `cosmos-nebula-theme` and turn on
auto-update. From then on, Claude Code checks within about ten minutes of the first
message in a session and says when it installed one.

To update right away, either:

- `/plugin`, **Marketplaces**, `cosmos-nebula-theme`, **Update marketplace**; or
- in a terminal: `claude plugin marketplace update cosmos-nebula-theme`, then
  `claude plugin update cosmos-nebula-theme@cosmos-nebula-theme`.

Then `/reload-plugins` in an open session, or a new session, shows it. Reinstalling is
never needed.

If the user asks you to turn auto-update on for them, it changes their Claude Code
configuration: say what you will change and wait for their yes. The `/plugin` toggle
stores it as `"autoUpdate": true` on the `cosmos-nebula-theme` entry of
`~/.claude/plugins/known_marketplaces.json`. Add only that key and keep the rest of the
file as it is.

## Commands

| Command | What it does |
| --- | --- |
| `/cosmos status` | Sets the theme again and reports whether the app draws it |
| `/cosmos planets` / `/cosmos noplanets` | Adds or removes a distant ringed planet |
| `/cosmos svg` / `/cosmos shader` | Vector sky only, or with the GPU nebula (default) |
| `/cosmos off` | Clears the theme |

## When the backdrop doesn't show

- Only the desktop app's Code tab draws a backdrop: not the terminal, VS Code or mobile.
- Only one theme is active at a time: another theme plugin can take its place.
- Windows: *Settings > Personalization > Colors > Transparency effects* must be on.
- In the Claude app, *Settings > Appearance > Animations* should be **System**.
- On a slow GPU, or with reduced motion, the app shows the stars without the nebula.
- `/cosmos status` reports `isDrawn true`, or the reason the app gives.
