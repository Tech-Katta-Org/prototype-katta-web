// Why stills of our own 3D parts (made by dev/contest-art.mjs): a contest looks like the rest of the site, and a list page needs no three.js
import { useLook } from '../learn/useLook.js'
// Why imported one by one: Vite gives each file a hashed name. no-inline: an inlined picture would put both looks into the JavaScript.
import dark1 from './art/1-dark.webp?no-inline'
import light1 from './art/1-light.webp?no-inline'
import dark2 from './art/2-dark.webp?no-inline'
import light2 from './art/2-light.webp?no-inline'
import dark3 from './art/3-dark.webp?no-inline'
import light3 from './art/3-light.webp?no-inline'
import dark4 from './art/4-dark.webp?no-inline'
import light4 from './art/4-light.webp?no-inline'

// Why in the designs' order (dev/contest-designs.js): the file's number says which design it shows
const ART = [
  { light: light1, dark: dark1 },
  { light: light2, dark: dark2 },
  { light: light3, dark: dark3 },
  { light: light4, dark: dark4 },
]

// Why the number first: weekly contests in a row must never share a picture, which a hash alone cannot promise; the hash serves any other id
const pick = (id) => Number(/\d+$/.exec(id)?.[0] ?? [...id].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 997, 0)) % ART.length

// Why empty alt: the picture is decoration and says nothing the title does not. `lazy` for thumbnails, which may be far down a long list
export function ContestArt({ id, lazy = false }) {
  const look = useLook()
  return <img className="art" src={ART[pick(id)][look]} width="532" height="280" alt="" draggable="false" loading={lazy ? 'lazy' : undefined} decoding="async" />
}
