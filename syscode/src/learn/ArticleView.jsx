// Why apart from pages/Article.jsx: this needs no storage and no loading, so a test can render a whole page from its file
import { useMemo } from 'react'
import { PROBLEMS } from '../data/problems.js'
import { Link } from '../Link.jsx'
import { Icon } from '../shell/icons.jsx'
import { ArticleBlocks } from './ArticleBlocks.jsx'
import { articleOf, neighbours } from './articleIndex.js'
import { ArticleVideo } from './ArticleVideo.jsx'
import { inline } from './inline.jsx'
import { LessonAside, OnThisPage, UsedIn } from './LessonAside.jsx'
import { LessonBar, Neighbour } from './LessonBar.jsx'
import { Draft, trackPath } from './paths.jsx'
import { TRACK } from './system-design/track.js'
import { trackOf } from './tracks.js'

export function ArticleView({ article, example, finished, unsaved, isDone, onDone, onFinish }) {
  const { slug } = article
  const { no, group } = articleOf(slug)
  const { previous, next } = neighbours(slug)
  // Why kept: the list beside the text listens to scrolling, and a new array each render would restart it
  const parts = useMemo(() => article.headings.map(({ id, x }) => [id, inline(x)]), [article])
  const problems = useMemo(() => article.usedIn.map((used) => PROBLEMS.find((problem) => problem.slug === used)), [article])
  const onward = next ? 'Mark complete & next' : 'Mark complete'
  return (
    <article className="lesson alesson">
      <div className="lcol">
        <header className="lsheet">
          <p className="crumb">
            <Link className="link" to={trackPath()}>
              <Icon name="left" />
              {trackOf(TRACK).title}
            </Link>
            {` / ${group.title}`}
          </p>
          <p className="lno">{no}</p>
          <h1>{article.title}</h1>
          <p className="ldek">{inline(article.dek)}</p>
          <p className="ameta">{`${article.minutes} min read · Updated ${article.date}`}</p>
          {finished && <p className="done">Done</p>}
          <Draft />
          {unsaved && (
            <p className="warn" role="status">
              {unsaved}
            </p>
          )}
        </header>
        <ArticleVideo slug={slug} title={article.title} no={no} />
        <div className="lsheet lbody">
          {/* only where the list beside the text has no room */}
          {parts.length > 0 && (
            <details className="ltoc">
              <summary>On this page</summary>
              <OnThisPage parts={parts} />
            </details>
          )}
          <ArticleBlocks article={article} example={example} />
          {article.sources?.length > 0 && (
            <section className="asources" aria-labelledby="sources-h">
              <h2 id="sources-h">Sources</h2>
              <ul>
                {article.sources.map(({ label, url }) => (
                  <li key={url}>
                    <a className="link" href={url} target="_blank" rel="noopener noreferrer">
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        {/* only where there is no column beside the text */}
        <div className="lunder">
          <UsedIn problems={problems} />
        </div>
        <button type="button" className="btn primary lfinish" onClick={onFinish}>
          {finished ? (next ? 'Next' : 'All articles') : onward}
          <Icon name="right" />
        </button>
        <nav className="lmove" aria-label="Previous and next article">
          {previous && <Neighbour name="Previous" item={previous} />}
          {next && <Neighbour name="Next" item={next} />}
        </nav>
      </div>
      <LessonAside parts={parts} problems={problems} />
      <LessonBar slug={slug} group={group} previous={previous} next={next} finished={finished} isDone={isDone} onDone={onDone} />
    </article>
  )
}
