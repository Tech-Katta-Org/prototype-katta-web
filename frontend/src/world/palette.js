// palette: the one place the 3D engine reads part colours from. The same pastels live in styles/tokens.css for the HTML (legend chips,
// 2D cards, label dots); test/unit/world.test.mjs compares the two copies, because three.js cannot read CSS variables and a drift
// would make a part one colour in 3D and another in 2D (FRONTEND.md 3.9, 5.2).

// [fill, edge] per pastel and theme. The fill is the same in both themes (bright reads on both); the edge flips so outlines and
// text on the fill stay readable (darker on light, lighter on dark). Mist is the one exception: its fill darkens in dark mode.
export const PASTEL = {
  light: { sky: ['#3DB5FF', '#0B6FB8'], lilac: ['#C98BFF', '#7E3FC2'], peach: ['#FFA24D', '#C2620F'], mint: ['#3DDC97', '#12895A'],
    lemon: ['#FFD43B', '#B08A00'], rose: ['#FF7AC6', '#C2338A'], lime: ['#A3E635', '#4D7C0F'], mist: ['#D9D6E4', '#6F6A80'] },
  dark: { sky: ['#3DB5FF', '#BDE6FF'], lilac: ['#C98BFF', '#E8D2FF'], peach: ['#FFA24D', '#FFD7B0'], mint: ['#3DDC97', '#B4F3D6'],
    lemon: ['#FFD43B', '#FFF0A8'], rose: ['#FF7AC6', '#FFC6E6'], lime: ['#A3E635', '#E2F9B8'], mist: ['#5E5B68', '#CFCADB'] },
}

// Which pastel each model kind wears (FRONTEND.md 5.2). One map, so a kind has one colour in the story, the canvas and the legend.
export const KIND_PASTEL = { server: 'sky', lb: 'lilac', cache: 'peach', db: 'mint', queue: 'lemon', kafka: 'lemon', consumer: 'lime', globe: 'rose', laptop: 'mist', small: 'lilac' }

// The parts as a reader meets them in the story's colour key: [kind, name]. The colour comes from KIND_PASTEL, never repeated here.
export const LEGEND = [['server', 'Order server'], ['lb', 'Load balancer'], ['cache', 'Cache'], ['db', 'Database'], ['kafka', 'Topic'], ['consumer', 'Notifier']]

// An unknown kind falls back to lilac, the colour of the generic small block, so a new role never throws inside the render loop.
export const pastelOf = (kind) => KIND_PASTEL[kind] || 'lilac'

// [fill, edge] for a kind in a theme; world.js calls this every frame per part, so it is two lookups and no allocation.
export const kindColours = (kind, dark) => (dark ? PASTEL.dark : PASTEL.light)[pastelOf(kind)]
