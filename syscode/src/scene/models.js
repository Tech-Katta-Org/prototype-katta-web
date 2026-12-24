// Why: each kind has its own model, so a drawing reads at a glance. The shapes are in shapes.js; this file gives them their materials and states
import * as THREE from 'three'
import { SHAPES } from './shapes.js'
import { sculptor } from './solid.js'

// Why red is turned down here: the lamps and the glow lift every colour, and a lifted red would outshine the "Solve it" button
const LIT = { traffic: 0.8 }

// Why from the tokens: the look, and the black strip, change the body and the colour together.
// body, inset, trim and face are the black material; every tone starting with `light` is the part's one colour
function tonesOf(T, colour) {
  const c = (name) => new THREE.Color(T(name))
  const [body, inset, trim, key] = [c('m-body'), c('m-body2'), c('m-trim'), c(`k-${colour}`).multiplyScalar(LIT[colour] ?? 1)]
  const black = new THREE.Color('#000000')
  return {
    body,
    inset,
    trim,
    // the same black a step lighter, so a blade or a drawer separates from its housing
    face: body.clone().lerp(trim, 0.4),
    light: key,
    // the lit detail on a coloured piece
    lightHi: key.clone().lerp(new THREE.Color('#ffffff'), 0.55),
    lightBar: key.clone().lerp(black, 0.3),
    // dark lines on a coloured face, as the text on the laptop's screen
    lightInk: key.clone().lerp(black, 0.82),
  }
}

// Why a rim in the shader: black on a black floor needs its edges lit, and another lamp would change every older part too.
// `glow` adds a share of a piece's own colour, so a coloured piece stays strong on its shaded sides and still has its highlight
function rimmed(material, rim, glow = 0) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRim = { value: rim }
    shader.uniforms.uGlow = { value: glow }
    shader.fragmentShader = `uniform vec3 uRim;\nuniform float uGlow;\n${shader.fragmentShader}`.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uRim * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0) + diffuseColor.rgb * uGlow;',
    )
  }
  material.customProgramCacheKey = () => 'rim'
  return material
}

// Why T: colours are read from the CSS tokens, so the parts follow the look.
// One merged mesh for everything lit and one for the colour, shared by every part that looks the same
export function model(T, kit, look, { fine = true } = {}) {
  const tones = tonesOf(T, look.colour)
  // Why the colours are in the key: they are baked into the vertices, and the looks differ
  const key = ['detailed', look.shape, look.layers, look.partitions, fine, ...Object.values(tones).map((c) => c.getHexString())].join(' ')
  const made = kit.geo(key, () => {
    const p = sculptor(tones)
    const top = SHAPES[look.shape](p, { look, fine })
    const { solid, light } = p.done()
    // Why `dispose`: the kit frees what it holds by that name
    return { solid, light, top, dispose: () => [solid, light].forEach((g) => g.dispose()) }
  })
  const rim = new THREE.Color(T('m-rim'))
  // Why not tone mapped: the curve takes the near-black to pure black and dulls the colour
  const solid = rimmed(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.1, toneMapped: false }), rim)
  const lit = rimmed(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0, toneMapped: false }), new THREE.Color(0), 0.3)
  // Why materials of their own for a state: a tint over dark vertex colours would stay dark, so failed swaps the whole body to plum
  const stated = new THREE.MeshStandardMaterial({ roughness: 0.5 })
  // Why the coloured pieces take it too: a failing part keeps nothing of its own colour, or black and red would look failed
  const marked = new THREE.MeshStandardMaterial({ roughness: 0.5 })

  const group = new THREE.Group()
  const body = new THREE.Mesh(made.solid, solid)
  body.castShadow = true
  body.receiveShadow = true
  const lights = new THREE.Mesh(made.light, lit)
  lights.castShadow = true
  lights.receiveShadow = true
  group.add(body, lights)

  // Why recolour and not rebuild: failed, warned and hovered come and go while a part stays; failed is plum, never red
  function paint(state, hover) {
    body.material = state ? stated : solid
    lights.material = state ? marked : lit
    solid.emissive.set(T('white'))
    solid.emissiveIntensity = hover ? 0.07 : 0
    if (!state) return
    stated.color.set(state === 'bad' ? T('s-fail') : T('med'))
    stated.emissive.set(state === 'bad' ? T('s-fail-glow') : T('white'))
    stated.emissiveIntensity = state === 'bad' ? 0.45 : hover ? 0.18 : 0
    // a touch lighter, so the working pieces can still be made out under the one tint
    marked.color.copy(stated.color).lerp(new THREE.Color(T('white')), 0.22)
    marked.emissive.copy(stated.emissive)
    marked.emissiveIntensity = stated.emissiveIntensity
  }
  const dispose = () => [solid, lit, stated, marked].forEach((m) => m.dispose())
  return { group, hits: [body, lights], top: made.top, paint, dispose }
}

