// TopBar: the problem page's own top bar (FRONTEND.md 4.2): where to go on the left, the actions in the middle, the page's settings on the right. It also owns
// the keyboard shortcuts, because they are the same actions as its buttons and must never differ from them.
import { useEffect, useRef, useState } from 'react'
import { loadProblemList } from '../hooks.js'
import { navigate } from '../router.js'
import { useProgress } from '../progress.jsx'
import { Logo } from '../shell/Logo.jsx'
import { Icon } from '../shell/icons.jsx'
import { ThemeButton } from '../shell/ThemeButton.jsx'
import { AccountControl, requestSignIn } from '../shell/AccountControl.jsx'
import { NotesDialog } from './NotesDialog.jsx'
import { SettingsPanel } from './SettingsPanel.jsx'
import { Timer } from './Timer.jsx'
import { hasNote } from './notes.js'
import { SHORTCUTS, shortcutFor } from './shortcuts.js'
import { phaseOf } from './submit.js'
import { actionNames, listName, randomProblem } from './topbar.js'
import { useSettings } from './useSettings.js'

const goTo = (p) => p && navigate(`/problems/${encodeURIComponent(p.slug)}`)
const keysOf = (action) => SHORTCUTS.find((s) => s.action === action).keys

export const TopBar = ({ slug, nav, signedIn, canRun, running, submitting, onRun, onSubmit, onSave, onUndo, onRedo, onList, onResetLayout, loaded = true, lld = null }) => {
  const { progress } = useProgress()
  const [shuffling, setShuffling] = useState(false)
  const { settings } = useSettings()
  const [panel, setPanel] = useState(null)
  // Why one phase for both buttons and both shortcuts: they are the same actions, and with "Code each part" on they judge the code instead of the design
  // A problem with an LLD screen goes by the screen, not by "Code each part": the design screen judges the design, the code screen the code (lld.js)
  const phase = lld ? lld.screen : phaseOf(settings)
  const names = actionNames(phase)
  // the dot on My notes says a note exists; it is read once per problem and then follows the dialog
  const [noted, setNoted] = useState(() => hasNote(window.localStorage, slug))
  useEffect(() => setNoted(hasNote(window.localStorage, slug)), [slug])
  // Signed out, Submit is the way into sign-in (the work stays on this device and follows the reader after sign-in); signed in it judges. Never while one is pending: the button is
  // disabled then, and this guard stops the Ctrl/Cmd + Enter shortcut, which would otherwise bypass the disabled button.
  const submit = () => {
    // Why: with no problem description there is nothing to judge against, signed in or out, and the shortcut would otherwise pass the disabled button
    if (!loaded) return
    // Why before sign-in: an empty endpoint stops the submit either way, so a signed-out reader hears that first and is not sent to sign in for nothing
    if (lld && lld.blocked()) return
    if (!signedIn) requestSignIn()
    // Why canRun too: the shortcut must send nothing the disabled button would not (an unopened workspace has no drawing)
    else if (!submitting && canRun) onSubmit(phase)
  }

  // ⤮: the list is the shared once-per-visit fetch, so the first press may wait for it and later ones do not
  const random = async () => {
    setShuffling(true)
    try {
      const list = await loadProblemList()
      goTo(randomProblem(list, progress.problems, slug))
    } catch {
      /* the list could not load: nothing to jump to, and the drawer shows the error when it is opened */
    } finally {
      setShuffling(false)
    }
  }

  // The shortcuts act on the newest handlers without re-registering the window listener on every render.
  const act = useRef({})
  act.current = { run: () => canRun && onRun(phase), submit, save: onSave, undo: onUndo, redo: onRedo }
  useEffect(() => {
    // Ctrl/Cmd+S is claimed even inside the answer box so the browser's "save page" dialog never opens over a design; the other two do nothing in a browser.
    const onKey = (e) => {
      const action = shortcutFor(e)
      if (!action) return
      // in a text box (or the Monaco editor, whose input is not a real text box) Ctrl+Z is the box's own undo of what was typed, not the canvas's; leave it alone
      const t = e.target
      if ((action === 'undo' || action === 'redo') && t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable || (t.closest && t.closest('.monaco-editor')))) return
      e.preventDefault()
      act.current[action]()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <>
    <header className="topbar">
      <div className="topbar-group">
        <Logo />
        <button type="button" className="btn sm topbar-list" onClick={onList} aria-label={`Problem list: ${listName()}`} title="Problem list">
          <Icon name="list" size={16} />
          <span className="topbar-word">{listName()}</span>
        </button>
        <button type="button" className="icon-btn sm" aria-label="Previous problem" disabled={!nav.prev} title={nav.prev ? nav.prev.title : 'No previous problem'} onClick={() => goTo(nav.prev)}>
          <Icon name="prev" size={16} />
        </button>
        <button type="button" className="icon-btn sm" aria-label="Next problem" disabled={!nav.next} title={nav.next ? nav.next.title : 'No next problem'} onClick={() => goTo(nav.next)}>
          <Icon name="next" size={16} />
        </button>
        <button type="button" className="icon-btn sm topbar-random" aria-label="A random unsolved problem" title="Random unsolved problem" disabled={shuffling} onClick={random}>
          <Icon name="random" size={16} />
        </button>
      </div>

      <div className="topbar-group topbar-mid">
        {lld && lld.screen === 'lld' && (
          <button type="button" className="btn sm" onClick={lld.onBack}>
            <Icon name="prev" size={14} />
            Back to HLD
          </button>
        )}
        <button type="button" className="btn sm" onClick={() => onRun(phase)} disabled={!canRun || running} aria-label={names.run} title={`${names.run} (${keysOf('run')})`}>
          <Icon name="play" size={14} />
          {/* Why two words: a narrow desktop bar has no room for the full name, so it shows the short one; the full name stays the accessible one */}
          <span className="lbl-full">Run for {phase.toUpperCase()}</span><span className="lbl-short" aria-hidden="true">{names.runShort}</span>
        </button>
        <button type="button" className="btn sm submit" onClick={submit} disabled={!loaded || (signedIn && (submitting || !canRun))} aria-label={submitting ? 'Judging' : names.submit} title={signedIn ? `${names.submit} (${keysOf('submit')})` : `Sign in to submit (${keysOf('submit')})`}>
          <Icon name="upload" size={14} />
          {submitting ? 'Judging' : <><span className="lbl-full">Submit for {phase.toUpperCase()}</span><span className="lbl-short" aria-hidden="true">{names.submitShort}</span></>}
        </button>
        {/* Why `always` for the new HLD judge: Go for LLD is shown from the start and answers "Finish the HLD first" itself (21 section 1, D2), so it is never greyed out */}
        {lld && lld.screen === 'hld' && (
          <button type="button" className={`btn sm go-lld${lld.locked ? ' locked' : ''}`} onClick={lld.onGo} disabled={!lld.always && !canRun} title={lld.locked || undefined}>
            Go for LLD
            <Icon name="next" size={14} />
          </button>
        )}
        {settings.timer && <Timer />}
      </div>

      <div className="topbar-group topbar-end">
        <button type="button" className={`icon-btn sm ${noted ? 'has-note' : ''}`} onClick={() => setPanel('notes')} aria-label={noted ? 'My notes (a note is saved)' : 'My notes'} title="My notes: private, kept in this browser">
          <Icon name="note" size={16} />
        </button>
        <button type="button" className="icon-btn sm" onClick={() => setPanel('settings')} aria-label="Settings" title="Settings">
          <Icon name="settings" size={16} />
        </button>
        <button type="button" className="icon-btn sm topbar-layout" onClick={onResetLayout} aria-label="Reset the panel layout" title="Layout: reset panels">
          <Icon name="layout" size={16} />
        </button>
        {/* the shell's header is not on this page, so the theme and the account live in this bar */}
        <ThemeButton />
        <AccountControl />
      </div>
      {/* why a status line and not a dialog: "Add a server first" and "Write create_link first" are one sentence, and the reader needs to keep typing */}
      {lld && lld.note && <p className="topbar-note" role="status">{lld.note}</p>}
    </header>
    {/* outside the header, so a dialog is never inside a bar that could clip it or trap its fixed position */}
    {panel === 'settings' && <SettingsPanel onClose={() => setPanel(null)} />}
    {panel === 'notes' && <NotesDialog slug={slug} onClose={() => setPanel(null)} onChange={setNoted} />}
    </>
  )
}
