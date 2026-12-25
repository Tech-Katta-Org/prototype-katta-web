import { Canvas } from '../canvas/Canvas.jsx'
import { useLoad } from '../useLoad.js'
import { LoadError } from '../Waiting.jsx'
import { FullButton, Panel } from './Panel.jsx'
import { useWork } from './work.js'

// Why the slug travels with the answer: right after a problem changes, the hook still holds the last one's drawing
export function CanvasPanel({ problem, onEditor, hidden, full, onFull, locks }) {
  const { backend } = useWork()
  const slug = problem?.slug
  const load = useLoad(() => (slug ? backend.getWorkspace(slug).then((workspace) => ({ slug, workspace })) : new Promise(() => {})), slug)
  if (load.status === 'ready' && load.data.slug === slug) return <Canvas key={slug} problem={problem} workspace={load.data.workspace} onEditor={onEditor} hidden={hidden} full={full} onFull={onFull} locks={locks} />
  return (
    <Panel
      kind="canvas"
      label="Design"
      hidden={hidden}
      full={full}
      head={
        <>
          <h2>Design</h2>
          <div className="grow" />
          <FullButton name="design" full={full} onFull={onFull} />
        </>
      }
    >
      <div className="soon">{load.status === 'error' ? <LoadError error={load.error} code={load.code} retry={load.retry} /> : <p>Loading the drawing.</p>}</div>
    </Panel>
  )
}
