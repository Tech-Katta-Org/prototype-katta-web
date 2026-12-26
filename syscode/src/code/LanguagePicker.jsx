import { LANGUAGE_NAMES } from '../backend/languages.js'

// Why its own component: the code screen is one language at a time, and this is the only place that changes it.
// `offered` are the server's languages, `ready` whether this problem has been proven in C++; `busy` while something is judged, whose answer a change
// would throw away. Nothing at all where only Python is offered: a choice of one is noise
export function LanguagePicker({ value, offered, ready, busy, onPick }) {
  if (!offered.includes('cpp')) return null
  return (
    <div className="seg langs" role="group" aria-label="Language">
      {['python', 'cpp'].map((language) => {
        const soon = language === 'cpp' && !ready
        return (
          <button
            key={language}
            type="button"
            aria-pressed={value === language}
            disabled={soon || (busy && value !== language)}
            title={soon ? 'This problem has no C++ yet' : busy ? 'Wait for the result, or stop it' : 'Each language keeps its own code'}
            onClick={() => value !== language && onPick(language)}
          >
            {LANGUAGE_NAMES[language]}
            {soon && ' (soon)'}
          </button>
        )
      })}
    </div>
  )
}
