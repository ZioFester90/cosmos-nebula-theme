// Generates hooks/scene.ts for the cosmos mod: the vector scenes under the shader
// (and the whole scene where no shader plays). Seeded, so it is reproducible.
// Run from the plugin folder: node tools/gen-scene.js hooks/scene.ts
//
// The stars keep one size in every window. The root <svg> has no viewBox, so one of
// its units is one CSS pixel of the window, and the star field, drawn STAR_SCALE CSS
// pixels to a unit of the original 1600 x 1000 design, covers windows up to
// 3840 x 2160 CSS pixels (a 4K screen at 100%) from the top-left corner. A wider
// window shows more sky, not bigger stars. (With a viewBox and `slice`, the scene
// scaled with the window, and on a 21:9 screen its stars came out a third bigger.)
const fs = require('fs')
const out = process.argv[2]

let seed = 20261129
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)

// CSS pixels to a unit of the design: the stars' size in every window.
const STAR_SCALE = 1.2
// The area the stars cover, in units.
const W = Math.ceil(3840 / STAR_SCALE)
const H = Math.ceil(2160 / STAR_SCALE)
// The design's density: 560 stars on 1680 x 1024 units, 4 bright ones on 1600 x 1000.
const STARS = Math.round((560 / (1680 * 1024)) * (W + 80) * (H + 24))
const BRIGHTS = Math.round((4 / (1600 * 1000)) * W * H)

// Tiny stars: pinpricks, most of them faint, a few warm. Two depths: the far layer
// drifts a little, the near one (the larger stars) a little more. Each layer and
// twinkle group holds one <g> per color, so a star is only its place, size and light.
const COLORS = ['#ffd9b8', '#dfe8ff', '#ffffff']
const layers = {}
for (const depth of ['far', 'near']) {
  layers[depth] = {}
  for (const bucket of ['still', 'tw1', 'tw2']) {
    layers[depth][bucket] = COLORS.map(() => [])
  }
}
const num = n => String(n).replace(/^0\./, '.')
for (let i = 0; i < STARS; i++) {
  // a margin past each edge, so drifting never leaves a bare strip
  const x = Math.round(rnd() * (W + 80) - 40)
  const y = Math.round(rnd() * (H + 24) - 12)
  const m = rnd()
  // never under about a pixel across: smaller ones blur into grey specks
  const r = m > 0.985 ? 1.3 : m > 0.9 ? 0.95 : m > 0.6 ? 0.7 : 0.55
  const o = num(+(0.35 + rnd() * 0.55).toFixed(2))
  const c = rnd() > 0.85 ? 0 : rnd() > 0.5 ? 1 : 2
  const g = rnd()
  const bucket = g < 0.08 ? 'tw1' : g < 0.16 ? 'tw2' : 'still'
  layers[r >= 0.95 ? 'near' : 'far'][bucket][c].push(`<circle cx="${x}" cy="${y}" r="${num(r)}" opacity="${o}"/>`)
}
const colorGroups = list =>
  list.map((stars, c) => (stars.length ? `<g fill="${COLORS[c]}">${stars.join('')}</g>` : '')).join('')
const layerSvg = l =>
  `<g>${colorGroups(l.still)}</g><g class="tw1">${colorGroups(l.tw1)}</g><g class="tw2">${colorGroups(l.tw2)}</g>`

// A few bright stars: a small core, a faint halo, and four short spikes, vertical and
// horizontal, each a thin ellipse that fades to nothing at its tips. The design's four
// stay where they were; the rest of the area gets its share, kept apart.
const brights = [
  [544, 370, 1.0, 'gl0'],
  [976, 700, 0.75, 'gl1'],
  [1408, 140, 0.6, 'gl2'],
  [160, 620, 0.5, 'gl1'],
]
for (let tries = 0; brights.length < BRIGHTS && tries < 5000; tries++) {
  const x = Math.round(60 + rnd() * (W - 120))
  const y = Math.round(60 + rnd() * (H - 120))
  const s = [1.0, 0.75, 0.6, 0.5][Math.floor(rnd() * 4)]
  const cls = ['gl0', 'gl1', 'gl2'][Math.floor(rnd() * 3)]
  if (brights.every(([bx, by]) => Math.hypot(bx - x, by - y) > 330)) {
    brights.push([x, y, s, cls])
  }
}
const glints = brights
  .map(
    ([x, y, s, cls]) =>
      `<g transform="translate(${x} ${y}) scale(${s})" class="${cls}"><circle r="8" fill="url(#glow)" opacity=".55"/><ellipse rx="16" ry=".8" fill="url(#spike)"/><ellipse rx=".8" ry="16" fill="url(#spike)"/><circle r="1.5" fill="#ffffff"/></g>`,
  )
  .join('')
const style = `<style>
.tw1{animation:tw 9s ease-in-out infinite}
.tw2{animation:tw 14s ease-in-out infinite 4s}
.far{animation:pan1 180s ease-in-out infinite alternate}
.near{animation:pan2 130s ease-in-out infinite alternate}
.gl0{animation:tw 11s ease-in-out infinite}
.gl1{animation:tw 16s ease-in-out infinite 5s}
.gl2{animation:tw 13s ease-in-out infinite 8s}
.orbit{transform-origin:1380px 210px;animation:spin 300s linear infinite}
.bands{animation:drift 160s linear infinite}
@keyframes pan1{from{transform:translate(-14px,-4px)}to{transform:translate(14px,4px)}}
@keyframes pan2{from{transform:translate(-36px,-10px)}to{transform:translate(36px,10px)}}
@keyframes tw{0%,100%{opacity:1}50%{opacity:.45}}
@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
@keyframes drift{from{transform:translateX(0px)}to{transform:translateX(-240px)}}
</style>`

const defs = `<defs>
<radialGradient id="glow"><stop offset="0" stop-color="#ffffff" stop-opacity=".9"/><stop offset=".2" stop-color="#bcd0ff" stop-opacity=".3"/><stop offset="1" stop-color="#bcd0ff" stop-opacity="0"/></radialGradient>
<radialGradient id="spike"><stop offset="0" stop-color="#ffffff" stop-opacity=".85"/><stop offset=".3" stop-color="#dbe6ff" stop-opacity=".35"/><stop offset="1" stop-color="#bcd0ff" stop-opacity="0"/></radialGradient>
<linearGradient id="giantBands" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="#8a9bc4"/><stop offset=".14" stop-color="#5d6f9e"/><stop offset=".24" stop-color="#a2b1d4"/><stop offset=".36" stop-color="#4a5a88"/><stop offset=".46" stop-color="#8797c0"/><stop offset=".58" stop-color="#55669a"/><stop offset=".68" stop-color="#9aaad0"/><stop offset=".8" stop-color="#435282"/><stop offset=".9" stop-color="#7c8cb8"/><stop offset="1" stop-color="#36436e"/>
</linearGradient>
<radialGradient id="giantShade" cx=".3" cy=".3" r=".85"><stop offset="0" stop-color="#ffffff" stop-opacity=".12"/><stop offset=".42" stop-color="#000000" stop-opacity="0"/><stop offset=".78" stop-color="#01020a" stop-opacity=".8"/><stop offset="1" stop-color="#01020a" stop-opacity=".93"/></radialGradient>
<linearGradient id="rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e4ecff" stop-opacity=".9"/><stop offset=".35" stop-color="#a9bdf5" stop-opacity=".45"/><stop offset=".6" stop-color="#6f86d6" stop-opacity=".05"/><stop offset="1" stop-color="#6f86d6" stop-opacity="0"/></linearGradient>
<linearGradient id="ring" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b8c4e6" stop-opacity=".08"/><stop offset=".3" stop-color="#d4ddf5" stop-opacity=".45"/><stop offset=".7" stop-color="#9eaad0" stop-opacity=".38"/><stop offset="1" stop-color="#b8c4e6" stop-opacity=".08"/></linearGradient>
<radialGradient id="moon" cx=".35" cy=".35" r=".8"><stop offset="0" stop-color="#d6deff"/><stop offset=".6" stop-color="#6f7aa6"/><stop offset="1" stop-color="#151a36"/></radialGradient>
<clipPath id="giantClip"><circle cx="0" cy="0" r="120"/></clipPath>
</defs>`

// One flat color under everything: a near-black gradient has too few steps and shows
// as bands. The shader's nebula, worked out in 16 bits, brings all the color.
// Pure black, not a navy near-black: the desktop app lays a fading veil over the
// backdrop, and in 8 bits even a veil of the sky's own color rounds to stripes one
// step apart. Black over black is exact.
const sky = `<rect width="100%" height="100%" fill="#000000"/>
<g transform="scale(${STAR_SCALE})"><g class="far">${layerSvg(layers.far)}</g>
<g class="near">${layerSvg(layers.near)}${glints}</g></g>`

// A cold, distant ringed giant in the top right corner: muted blue-grey, mostly in
// shadow. It keeps the design's frame, so it sizes with the window's height.
const planets = `<svg x="0" y="0" width="100%" height="100%" viewBox="0 0 1600 1000" preserveAspectRatio="xMaxYMin meet">
<g transform="translate(1380 210) rotate(-16)">
<path d="M-230 0A230 46 0 0 1 230 0" fill="none" stroke="url(#ring)" stroke-width="11"/>
<path d="M-205 0A205 40 0 0 1 205 0" fill="none" stroke="url(#ring)" stroke-width="5" opacity=".7"/>
<path d="M-238 0A238 48 0 0 1 238 0" fill="none" stroke="#dfe6fa" stroke-opacity=".35" stroke-width=".9"/>
</g>
<g transform="translate(1380 210)">
<g clip-path="url(#giantClip)">
<g class="bands"><rect x="-120" y="-120" width="480" height="240" fill="url(#giantBands)"/></g>
<circle r="120" fill="url(#giantShade)"/>
</g>
<circle r="121" fill="none" stroke="#9fb4f0" stroke-opacity=".12" stroke-width="5"/>
<circle r="120" fill="none" stroke="url(#rim)" stroke-width="1.6"/>
</g>
<g transform="translate(1380 210) rotate(-16)">
<path d="M-230 0A230 46 0 0 0 230 0" fill="none" stroke="url(#ring)" stroke-width="11"/>
<path d="M-205 0A205 40 0 0 0 205 0" fill="none" stroke="url(#ring)" stroke-width="5" opacity=".7"/>
<path d="M-238 0A238 48 0 0 0 238 0" fill="none" stroke="#dfe6fa" stroke-opacity=".35" stroke-width=".9"/>
</g>
<g class="orbit"><circle cx="1380" cy="-60" r="14" fill="url(#moon)"/></g>
</svg>`

const wrap = body =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">${style}${defs}${body}</svg>`.replace(/\n/g, '')

const plain = wrap(sky)
const withPlanets = wrap(sky + planets)
for (const s of [plain, withPlanets]) {
  if (s.length > 131072) throw new Error('scene too long: ' + s.length)
}
fs.writeFileSync(
  out,
  `// Generated by gen-scene.js: the vector scenes under the shader, and the whole scene where no shader plays.\n` +
    `export const SCENE = ${JSON.stringify(plain)}\n` +
    `export const SCENE_PLANETS = ${JSON.stringify(withPlanets)}\n`,
)
console.log('stars', STARS, 'bright', brights.length, 'scene chars', plain.length, withPlanets.length)
