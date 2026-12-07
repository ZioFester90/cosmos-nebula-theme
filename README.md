# Cosmos Nebula Theme

A living deep-space theme for the **Claude desktop app** (Code tab).

![Cosmos Nebula Theme](assets/preview.png)

Glowing nebula gas fades in over the stars as the sky starts, then drifts slowly across
a near-black sky and travels through the whole color wheel (blue, teal, green, gold, orange, rose and violet), each region of the sky
at its own point on it. Tiny stars twinkle in two parallax layers, a few bright stars
breathe with soft spikes, a faint shooting star crosses now and then, and sparse space
dust parts around your pointer. Panels sit on lightly frosted dark glass and messages
on near-opaque navy bubbles, so text stays easy to read.

![The nebula's colors change over time](assets/colors.png)

## Install

In the Claude desktop app, type this in a Code tab session:

```
/plugin install cosmos-nebula-theme --marketplace ZioFester90/cosmos-nebula-theme
```

Answer `y` to add the marketplace, then pick the **user** scope so the theme applies
to every session. Or, from a terminal:

```
claude plugin install cosmos-nebula-theme --marketplace ZioFester90/cosmos-nebula-theme
```

Open a new session (or send a message in an open one) to see it. Only one theme can be
active at a time, so turn off any other theme plugin first.

## Updating

New versions don't reach you on their own: Claude Code leaves auto-update off for
marketplaces outside Anthropic's own. To turn it on, once:

1. In a Code tab session, run `/plugin` and open the **Marketplaces** tab.
2. Select `cosmos-nebula-theme` and turn on auto-update.

From then on, Claude Code checks for a new version within about ten minutes of your first
message in a session and tells you when it installs one. Run `/reload-plugins`, or open a
new session, to see it.

To update by hand instead, pick **Update marketplace** in the same menu, or run this in a
terminal:

```
claude plugin update cosmos-nebula-theme@cosmos-nebula-theme
```

You never need to reinstall. You can also just ask Claude: the plugin comes with a short
help skill on updating and troubleshooting the theme.

## Commands

| Command | What it does |
| --- | --- |
| `/cosmos status` | Sets the theme again and reports whether the app draws it |
| `/cosmos planets` | Adds a distant ringed gas giant with an orbiting moon |
| `/cosmos noplanets` | Removes it again (the default) |
| `/cosmos svg` | Shows only the vector sky, with no GPU shader |
| `/cosmos shader` | Turns the GPU nebula back on (the default) |
| `/cosmos off` | Clears the theme, back to the app's own look |

Your choices are remembered across sessions.

![With /cosmos planets](assets/preview-planets.png)

## Requirements

- The Claude desktop app, Code tab. The terminal, VS Code and the mobile app draw no backdrop.
- Claude Code v2.1.329 or later (Shader backdrops and message styles). Check with `/status`.
- A reasonably fast GPU for the nebula shader. On a slower GPU, or with reduced motion
  turned on, the app shows the vector sky alone: stars without the moving nebula.

### If you don't see it

- **Windows:** turn on *Settings > Personalization > Colors > Transparency effects*.
  With it off, the app's panels cover the backdrop completely.
- In the Claude app, *Settings > Appearance > Animations* should be **System** (not reduced).
- Run `/cosmos status`: it reports `isDrawn true`, or the reason the app gives for not drawing.

### On a very big window

The stars keep the same size in every window: a wider window shows more sky, not bigger
stars. The desktop app, though, caps how many pixels the animated sky may use. On a very
big window, such as a maximized 3440 x 1440 screen, it draws the sky at a lower
resolution and scales it up, so stars look a little soft. Smaller windows stay sharp,
and `/cosmos svg` shows the sky sharp at any size, without the moving nebula.

## What it runs

Everything is local. The plugin sends nothing and fetches nothing: no network calls,
no data collection, no files read or written. It only:

- sets the app's theme (colors, backdrop and message style) when a session starts;
- registers the `/cosmos` command and remembers your two choices (shader or SVG, planets
  on or off) in the plugin's own store;
- draws the backdrop: a vector scene (`hooks/scene.ts`) under a GPU shader (`hooks/sky.ts`)
  that the app compiles and plays itself;
- adds a help skill (`skills/cosmos-theme/SKILL.md`): plain text Claude reads when you ask
  about the theme. It tells Claude to ask you before changing any setting.

## Files

| Path | What it is |
| --- | --- |
| `hooks/register.tsx` | The theme: colors, glass, message style, `/cosmos`, the backdrop |
| `hooks/sky.ts` | The shader: nebula, shooting star, pointer light, space dust |
| `hooks/scene.ts` | The vector sky (stars, optional planet), generated |
| `hooks/make-colors.js` | Claude Code's own palette helper from its mod kit, copied unchanged |
| `skills/cosmos-theme/SKILL.md` | The help skill: updating, `/cosmos`, troubleshooting |
| `tools/gen-scene.js` | Regenerates `hooks/scene.ts`: `node tools/gen-scene.js hooks/scene.ts` |

## License

MIT, see [LICENSE](LICENSE). `hooks/make-colors.js` and `hooks/make-colors.d.ts` come
from Claude Code's mod kit and are not covered by this license.
