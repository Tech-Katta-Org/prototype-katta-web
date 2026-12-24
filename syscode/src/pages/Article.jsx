// Why this file: one article, in the places of a lesson: a title, the video's place, the text, what uses it, and where to go next
import { useEffect, useState } from 'react'
import * as backend from '../backend/index.js'
import example from '../data/article-example.js'
import { ARTICLE_FILES } from '../data/articles.js'
import { ArticleView } from '../learn/ArticleView.jsx'
import { neighbours } from '../learn/articleIndex.js'
import { lessonPath, trackPath } from '../learn/paths.jsx'
import { TRACK } from '../learn/system-design/track.js'
import '../learn/article.css'
import { href, navigate } from '../router.js'
import { useLoad } from '../useLoad.js'
import { LoadError, Skeleton } from '../Waiting.jsx'

// `onDone` tells the rail that this article is finished; `isDone` takes a slug
export function Article({ slug, isDone, onDone }) {
  // the router lets only listed slugs through, so the file is there
  const load = useLoad(async () => {
    const [file, progress] = await Promise.all([ARTICLE_FILES[slug](), backend.getLessons()])
    return { article: file.default, progress: progress[`${TRACK}/${slug}`] ?? null }
  }, slug)
  const [done, setDone] = useState(false)
  const [unsaved, setUnsaved] = useState(null)

  // Why on opening: the track page offers "Continue" for an article that was opened and not finished
  const fresh = load.status === 'ready' && !load.data.progress
  useEffect(() => {
    if (fresh) backend.saveLesson(TRACK, slug, { step: 0 }).catch((error) => setUnsaved(error.error))
  }, [fresh, slug])

  if (load.status === 'error') return <LoadError error={load.error} code={load.code} retry={load.retry} />
  if (load.status !== 'ready') return <Skeleton rows={6} />
  const { article, progress } = load.data
  const finished = done || Boolean(progress?.done)

  const finish = async () => {
    setDone(true)
    onDone()
    try {
      await backend.saveLesson(TRACK, slug, { done: new Date().toISOString() })
      setUnsaved(null)
      return true
    } catch (error) {
      setUnsaved(error.error)
      return false
    }
  }
  // Why it stays after a failed save: the message about it is on this page
  const finishAndGo = async () => {
    const { next } = neighbours(slug)
    if (finished || (await finish())) navigate(href(next ? lessonPath(next.slug) : trackPath()))
  }

  return <ArticleView article={article} example={example} finished={finished} unsaved={unsaved} isDone={isDone} onDone={finish} onFinish={finishAndGo} />
}
