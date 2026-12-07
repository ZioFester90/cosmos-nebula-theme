import type { EngineInterface, Register, ThemeResult, ThemeSetArgs, ThemeStyle } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE, SCENE_PLANETS } from './scene'

// Deep navy night: surfaces tinted from the sky's own blue, close to each other.
const { theme, problems } = makeColors({
  label: 'Cosmos',
  only: 'dark',
  roles: { accent: '#7f9cff', danger: '#ff5c7a', success: '#4fd6a0', warning: '#f2b45c', pro: '#b394ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#03050f',
        'surface-1': '#080b19',
        'surface-2': '#0d1122',
        'surface-3': '#12172b',
        'text-primary': '#eef2ff',
        'text-secondary': '#c3cbe6',
        'text-muted': '#9aa3c4',
      },
    },
  },
})

// `shader` plays the GPU sky over the vector scene; `svg` shows the vector scene alone.
type Mode = 'shader' | 'svg'

type Prefs = { mode: Mode; planets: boolean }

// The scene's name carries the choices, since the backdrop redraws only when the name changes.
// LOOK goes up whenever the drawing changes, so an update shows after /reload-plugins.
const LOOK = 3
const sceneName = (prefs: Prefs) => `cosmos-${prefs.mode}-${prefs.planets ? 'planets' : 'stars'}-${LOOK}`

// The scene shows through frosted navy glass behind every panel.
const lookFor = (prefs: Prefs): ThemeSetArgs => ({
  colors: theme,
  // A small blur: enough to hide the stars behind text, but a wide one gets drawn
  // from a scaled-down copy of the sky and shows blocks and vertical bands.
  // The tint is the sky's own pure black (see tools/gen-scene.js): any other dark
  // color, faded over it, rounds to faint vertical stripes.
  backdrop: { scene: sceneName(prefs), glass: { blur: 4, tint: '#000000', opacity: 0.6 } },
})

// Messages sit on nearly opaque glass so the words stay readable over the sky.
const STYLE: ThemeStyle = {
  UserMessage: {
    backgroundColor: '#0f1430f2',
    radius: 16,
    borderColor: '#7f9cff55',
    borderWidth: 1,
    paddingX: 14,
    paddingY: 10,
    shadow: { x: 0, y: 0, blur: 16, color: '#3f5bd926' },
  },
  AssistantMessage: {
    backgroundColor: '#060914ee',
    radius: 14,
    borderColor: '#ffffff12',
    borderWidth: 1,
    paddingX: 14,
    paddingY: 10,
  },
  ToolUse: { backgroundColor: '#060914ee', radius: 10, paddingX: 8 },
}

const ALT = 'Deep space: a dark navy nebula of thin filaments and a dense field of tiny twinkling stars'
const ALT_PLANETS = `${ALT}, with a distant ringed gas giant and its moon`

const readPrefs = async ($: EngineInterface): Promise<Prefs> => {
  const mode = await $.store.get('mode')
  const planets = await $.store.get('planets')

  return { mode: mode === 'svg' ? 'svg' : 'shader', planets: planets === true }
}

// Sets the whole look and says, in a dim transcript line, what the app answered.
const apply = async ($: EngineInterface, prefs: Prefs): Promise<string> => {
  const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

  if (unpainted !== undefined) {
    $.ui.log(`cosmos: ${unpainted}`)
  }
  let set: ThemeResult
  let note = ''

  try {
    set = await $.theme.set({ ...lookFor(prefs), style: STYLE })
  } catch (error) {
    note = ` (style refused: ${String(error)})`
    set = await $.theme.set(lookFor(prefs))
  }
  const what = `${prefs.mode}, planets ${prefs.planets ? 'on' : 'off'}`
  const line = set.isDrawn
    ? `cosmos: look set (${what}), isDrawn true${note}`
    : `cosmos: look set (${what}), isDrawn false: ${set.reason}${note}`
  $.ui.log(line, { to: 'debug' })

  return line
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'cosmos',
      description: 'Cosmos look: /cosmos shader | svg | planets | noplanets | status | off',
    })
    await apply($, await readPrefs($))

    return next(e)
  })

  on('command.run', { command: 'cosmos' }, async ($, e) => {
    const arg = e.args.trim().toLowerCase()

    if (arg === 'off') {
      await $.theme.clear()

      return { text: 'Cosmos look cleared. /cosmos status sets it again.' }
    }
    const prefs = await readPrefs($)

    if (arg === 'shader' || arg === 'svg') {
      prefs.mode = arg
      await $.store.set('mode', arg)
    } else if (arg === 'planets' || arg === 'noplanets') {
      prefs.planets = arg === 'planets'
      await $.store.set('planets', prefs.planets)
    }

    return { text: await apply($, prefs) }
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }
    const scene = e.props.scene
    const match = /^cosmos-(shader|svg)-(planets|stars)(?:-\d+)?$/.exec(scene)

    if (match === null) {
      return next(e)
    }
    const { Shader, Svg } = $.ui.resolve(e)
    const planets = match[2] === 'planets'
    const svg = <Svg source={planets ? SCENE_PLANETS : SCENE} alt={planets ? ALT_PLANETS : ALT} isInteractive />

    if (match[1] === 'svg') {
      return svg
    }

    return <Shader module="./sky.ts">{svg}</Shader>
  })
}
