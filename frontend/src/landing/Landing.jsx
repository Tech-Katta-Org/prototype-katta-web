// Landing (/): the pinned story, the canvas glimpse, what's inside and the call to start (FRONTEND.md 3.3). The footer is the shell's, which
// also carries the example's disclaimer. The page lifts itself under the transparent header so the 3D story is the first thing on screen.
import { Story } from './Story.jsx'
import { Glimpse } from './Glimpse.jsx'
import { Inside } from './Inside.jsx'
import { Beta } from './Beta.jsx'

export const Landing = () => (
  <div className="landing">
    <Story />
    <Glimpse />
    <Inside />
    <Beta />
  </div>
)
