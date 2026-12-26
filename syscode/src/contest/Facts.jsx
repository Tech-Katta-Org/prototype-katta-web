import { lengthWords, localWhen, problemCount, STATE_WORDS } from './words.js'

// Why the facts in one place: cards, rows and the head must say the same things. No problem is named before the start
export const Facts = ({ contest }) => (
  <span className="cfacts">
    <span>{localWhen(contest.start)}</span>
    <span>{lengthWords(contest)}</span>
    <span>
      {problemCount(contest.count)}: {contest.difficulties.join(', ')}
    </span>
    <span>{STATE_WORDS[contest.state]}</span>
  </span>
)
