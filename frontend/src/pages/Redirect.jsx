// Redirect: the old /articles addresses forward to their /learn homes with `replace`, so the old URL does not stay in the
// back-button history and shared links keep working (FRONTEND.md 3.1).
import { useEffect } from 'react'
import { navigate } from '../router.js'
import { useContent } from '../content.jsx'
import { lessonPath } from '../learn/sections.js'
import { Loading, ErrorBox } from '../ui.jsx'
import { NotFound } from './NotFound.jsx'

export const Redirect = ({ to }) => {
  useEffect(() => {
    navigate(to, { replace: true })
  }, [to])
  return <div className="page narrow"><Loading what="Taking you there" /></div>
}

// /articles/:slug needs the article's section to know where it lives. The shared list already carries it, so this costs no request
// of its own; a slug that is not in the list is a real 404.
export const LegacyArticle = ({ slug }) => {
  const { articles } = useContent()
  if (articles.data) {
    const article = articles.data.find((a) => a.slug === slug)
    return article ? <Redirect to={lessonPath(article)} /> : <NotFound what="article" />
  }
  if (articles.error) return <div className="page narrow"><ErrorBox error={articles.error} onRetry={articles.retry} /></div>
  return <div className="page narrow"><Loading /></div>
}
