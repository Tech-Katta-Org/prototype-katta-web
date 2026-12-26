import { ContestProblems } from './ContestProblems.jsx'
import { problemCount } from './words.js'

// Why nothing but how many and how hard before the start: the problems are drawn then, and nobody may know them sooner
export function ProblemsCard({ data, problems, ...list }) {
  return (
    <section className="ccard cproblems" aria-labelledby="problems-h">
      <h2 id="problems-h" className="ch">
        Problems
      </h2>
      {problems ? (
        <ContestProblems problems={problems} {...list} />
      ) : (
        <p>
          {problemCount(data.count)}: {data.difficulties.join(', ')}. Shown at the start.
        </p>
      )}
    </section>
  )
}
