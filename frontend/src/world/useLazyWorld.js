// useLazyWorld: ties one lazy 3D world (world-lazy.js) to a React element. The world is made once when the host mounts and destroyed when it
// unmounts, so leaving the landing frees the GPU. `view` is what the page draws from: status 'poster' | 'loading' | 'on' | 'flat' and why.
import { useEffect, useState } from 'react'
import { createLazyWorld } from './world-lazy.js'

// opts are read once at mount (start, label, still): they describe the scene, not state, so changing them is a new scene, not a re-render.
export const useLazyWorld = (hostRef, opts) => {
  const [world, setWorld] = useState(null)
  const [view, setView] = useState({ status: 'poster', mode: '3d', why: '' })
  useEffect(() => {
    const w = createLazyWorld(hostRef.current, { ...opts, onMode: setView })
    setWorld(w)
    return () => {
      w.destroy()
      setWorld(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return { world, view }
}
