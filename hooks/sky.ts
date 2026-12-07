// The living sky, played on the GPU as a see-through veil over the vector scene.
// The scene below (tiny stars, bright stars) is drawn by the app at full
// resolution; this file adds only what moves:
// a nebula of thin glowing gas whose colors travel the whole wheel (blue, teal,
// green, gold, orange, rose, violet), each region at its own point on it;
// a rare faint shooting star, a small light under the pointer, one ring of
// light on each press, and sparse space dust.
import {
  buffer,
  clamp,
  cos,
  dot,
  exp,
  floor,
  fract,
  length,
  max,
  min,
  mix,
  picture,
  pointers,
  shader,
  shapes,
  sin,
  size,
  smoothstep,
  abs,
  time,
  vec2,
  vec3,
  vec4,
} from 'claude-code/shader'

const pow2 = (x: number) => x * x

// A hash with no sine in it, for whole-number lattice points.
const hash = (p: vec2) => {
  let p3 = vec3(fract(vec3(p.x, p.y, p.x) * 0.1031))
  p3 = vec3(p3 + dot(p3, vec3(p3.y + 33.33, p3.z + 33.33, p3.x + 33.33)))
  return fract((p3.x + p3.y) * p3.z)
}

// Smooth value noise on the lattice: four hashes, eased between.
const noise = (p: vec2) => {
  const i = vec2(floor(p))
  const f = vec2(fract(p))
  const u = vec2(f * f * (3 - 2 * f))
  const a = hash(i)
  const b = hash(vec2(i + vec2(1, 0)))
  const c = hash(vec2(i + vec2(0, 1)))
  const d = hash(vec2(i + vec2(1, 1)))
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y)
}
const OCTAVES = 6

const fbm = (p: vec2) => {
  let v = 0
  let amp = 0.5
  let q = p
  for (let i = 0; i < OCTAVES; i++) {
    v += amp * noise(q)
    q = vec2(vec2(q.x * 1.6 - q.y * 1.2, q.x * 1.2 + q.y * 1.6) * 1.07 + 3.1)
    amp *= 0.5
  }
  return v
}

// The whole color wheel, deepened so each hue stays rich rather than pastel.
const wheel = (t: number) => {
  const c = vec3(0.5 + 0.5 * cos(6.2832 * (t + vec3(0, 0.33, 0.67))))
  return vec3(c * c)
}

const aspectUv = (uv: vec2) => vec2(uv.x * (size.x / max(size.y, 1)), uv.y)

// As the sky starts, the gas and the dust come in over a second and a half, over the
// stars already there, rather than all at once.
const RISE = 1.5
const rise = () => smoothstep(0, RISE, time)

// The slow, broad part of the nebula: how it curls, where it is, which color region.
// It changes over many seconds and across hundreds of points: an eighth of the resolution.
const flow = buffer({ scale: 0.125, filter: 'linear', float: 16 }, p => {
  const uv = aspectUv(p.uv)
  const t = time * 0.008
  const q = vec2(uv * 1.3)
  const w = vec2(fbm(vec2(q + vec2(t, -t * 0.7))), fbm(vec2(q + vec2(5.2 - t * 0.5, 1.3 + t * 0.4))))
  // where the gas is at all: large patches, most of the sky stays dark
  const mask = smoothstep(0.45, 0.78, fbm(vec2(uv * 0.8 + w * 0.6 + vec2(-t * 0.3, 2))))
  const region = fbm(vec2(uv * 0.5 + 11))
  return vec4(w, mask, region)
})

// The fine part: the glowing body of the gas and its thin bright filaments, at one and a half texels a point.
// 16 bits a lane, so its faint dark tones blend smoothly instead of in steps.
const nebula = buffer({ scale: 1.5, filter: 'linear', float: 16 }, p => {
  const fl = flow.sample(p.uv)
  const mask = fl.z
  if (mask < 0.004) {
    return vec4(0, 0, 0, 1)
  }
  const w = vec2(fl.x, fl.y)
  const q = vec2(aspectUv(p.uv) * 1.3)
  const body = smoothstep(0.4, 0.95, fbm(vec2(q * 1.7 + w * 2.2))) * mask
  // thin bright filaments: the ridges of a warped noise
  const ridge = 1 - abs(2 * fbm(vec2(q * 2.3 + w * 3 + 7.1)) - 1)
  const r2 = ridge * ridge
  const fil = r2 * r2 * r2 * mask
  // Colors travel the whole wheel, once every seventy seconds; each region sits at
  // its own place on it, and a second hue threads through the filaments.
  const hueA = time / 70 + fl.w * 1.4
  const hueB = hueA + 0.2 + 0.3 * w.y
  const a = wheel(hueA)
  const b = wheel(hueB)
  let col = vec3(mix(a, b, 0.35) * body * 0.22)
  col = vec3(col + mix(a, b, smoothstep(0.45, 0.75, w.x)) * fil * 0.75)
  // the brightest threads run a little toward white, like hot gas
  col = vec3(col + vec3(fil * fil * 0.18))
  return vec4(col, 1)
})

const sky = picture(p => {
  const pt = p.point
  let ring = 0
  let light = 0

  for (const ptr of pointers) {
    const d = length(vec2(pt - ptr.at))
    // a small soft light under the pointer
    light += exp(-(d * d) / (2 * 45 * 45)) * (1 - min(ptr.gone, 1))
    // one ring of light a press, gone within a second
    if (ptr.down > 0.5) {
      const r = ptr.age * 420
      const fade = clamp(1 - ptr.age, 0, 1)
      ring += exp(-pow2((d - r) / 14)) * fade
    }
  }

  const neb = vec3(nebula.sample(p.uv).rgb)

  // a rare shooting star, one every fourteen seconds, thin and quick
  const k = floor(time / 14)
  const lt = time - k * 14
  let streak = 0
  if (lt < 0.7) {
    const start = vec2(hash(vec2(k, 3.1)) * size.x, size.y * (0.45 + 0.5 * hash(vec2(k, 8.7))))
    const dir = vec2(-0.92, -0.38)
    const head = vec2(start + dir * lt * 900)
    const rel = vec2(pt - head)
    const along = clamp(dot(rel, -dir), 0, 140)
    const off = length(vec2(rel + dir * along))
    streak = exp(-off * off * 1.4) * (1 - along / 140) * smoothstep(0.7, 0.45, lt) * 0.7
  }

  let col = vec3(neb)
  col = vec3(col + vec3(0.9, 0.95, 1) * streak)
  col = vec3(col + vec3(0.35, 0.45, 0.9) * light * 0.035)
  col = vec3(col + vec3(0.5, 0.65, 1) * ring * 0.1)
  // A grain too faint to see, laid only where there is gas, to hide steps in its
  // darkest tones. Its pattern (the R2 sequence) has no rows or columns.
  const lum = max(col.r, max(col.g, col.b))
  const grain = fract(dot(p.pixel, vec2(0.7548777, 0.5698403))) - 0.5
  col = vec3(max(col + (grain / 255) * smoothstep(0, 0.03, lum), vec3(0)) * rise())
  // A veil, premultiplied: as opaque as it is bright, so the crisp scene shows through the dark.
  const a = clamp(max(col.r, max(col.g, col.b)), 0, 1)
  return vec4(min(col, vec3(a)), a)
})

// Space dust: sparse faint points that drift and part around the pointer.
const dust = shapes(
  { count: 1, instances: 120, cover: 1, draw: 'points', blend: 'add' },
  (vertex, instance) => {
    const h1 = hash(vec2(instance, 1.3))
    const h2 = hash(vec2(instance, 7.9))
    const h3 = hash(vec2(instance, 4.2))
    const speed = 0.003 + 0.008 * h3
    const p = vec2(fract(vec2(h1 + time * speed, h2 + time * speed * 0.35 + 0.02 * sin(time * 0.2 + h1 * 30))))
    let at = vec2(p * size)
    for (const ptr of pointers) {
      const rel = vec2(at - ptr.at)
      const d = max(length(rel), 1)
      at = vec2(at + (rel / d) * 40 * exp(-(d * d) / (2 * 70 * 70)) * (1 - min(ptr.gone, 1)))
    }
    const glow = (0.2 + 0.6 * h3 * h3) * (0.6 + 0.4 * sin(time * (0.3 + h2) + h1 * 50)) * rise()
    return {
      at: vec2((at / size) * 2 - 1),
      size: 1.5 + 2 * h3 * h3,
      a: vec4(glow, h2, 0, 0),
    }
  },
  spot => {
    const d = length(vec2(spot.coord - 0.5)) * 2
    const alpha = clamp(1 - d, 0, 1) * spot.a.x * 0.35
    const tint = vec3(mix(vec3(0.6, 0.72, 1), vec3(0.8, 0.7, 1), spot.a.y))
    return vec4(tint * alpha, alpha)
  },
)

export default shader({ fps: 30, passes: [flow, nebula, sky, dust] })
