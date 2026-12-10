import { CLIP_ORDER, CLIPS } from '../animation/clips'
import { usePuppet, type Cadence } from '../state/puppet'
import './playControls.css'

const CADENCE_LABEL: Record<Cadence, string> = { smooth: 'Smooth', handmade: 'Handmade', stopMotion: 'Stop-motion' }
const CADENCE_NOTE: Record<Cadence, string> = {
  smooth: 'The paper moves every frame.',
  handmade: 'The paper moves about 24 times a second, a touch unevenly.',
  stopMotion: 'The paper moves about 12 times a second.',
}

/** The slip of card at the bottom right: how to work the strings, a way to let go of them, and the moves she can make by herself. */
export function PlayControls() {
  const mode = usePuppet((s) => s.mode)
  const showRig = usePuppet((s) => s.showRig)
  const help = usePuppet((s) => s.help)
  const closeIn = usePuppet((s) => s.closeIn)
  const moves = usePuppet((s) => s.moves)
  const playing = usePuppet((s) => s.playing)
  const cadence = usePuppet((s) => s.cadence)
  const { toggle, letGo, playClip, setCadence } = usePuppet.getState()
  if (mode !== 'strings' || !showRig) return null
  return (
    <aside className="pc-dock" aria-label="Puppeteer controls">
      {help && (
        <section className="pc-help">
          <h3>With the mouse or a finger</h3>
          <ul>
            <li>
              <b>Drag the wooden bar</b> to walk her about.
            </li>
            <li>
              <b>Turn the brass knobs</b> at the bar's ends to tilt it.
            </li>
            <li>
              <b>Drag the small paddle</b> to turn and nod her head; its knobs tilt it.
            </li>
            <li>
              <b>Lift a brass ring</b> to draw in a hand or knee string.
            </li>
          </ul>
          <h3>With the keyboard</h3>
          <ul>
            <li>
              <kbd>←</kbd> <kbd>→</kbd> <kbd>↑</kbd> <kbd>↓</kbd> move the bar · <kbd>W</kbd> <kbd>S</kbd> forward and back
            </li>
            <li>
              <kbd>Q</kbd> <kbd>E</kbd> tilt · <kbd>R</kbd> <kbd>F</kbd> lean · <kbd>Z</kbd> <kbd>X</kbd> turn
            </li>
            <li>
              <kbd>J</kbd> <kbd>L</kbd> head turn · <kbd>I</kbd> <kbd>K</kbd> nod · <kbd>U</kbd> <kbd>O</kbd> tilt
            </li>
            <li>
              Hold <kbd>1</kbd> <kbd>2</kbd> for the hands, <kbd>3</kbd> <kbd>4</kbd> for the knees, <kbd>5</kbd> to bow
            </li>
            <li>
              <kbd>Space</kbd> lets go · <kbd>C</kbd> closes in · <kbd>M</kbd> moves · <kbd>H</kbd> this card
            </li>
          </ul>
        </section>
      )}
      {moves && (
        <section className="pc-moves" aria-label="Moves">
          <h3>Let her perform</h3>
          <div className="pc-grid">
            {CLIP_ORDER.map((n) => (
              <button key={n} aria-pressed={n === playing} onClick={() => playClip(n)}>
                {CLIPS[n].label}
              </button>
            ))}
            <button className="pc-stop" onClick={() => playClip(null)}>
              Stop
            </button>
          </div>
          <h3>How the paper moves</h3>
          <div className="pc-seg" role="group" aria-label="How the paper moves">
            {(Object.keys(CADENCE_LABEL) as Cadence[]).map((c) => (
              <button key={c} aria-pressed={c === cadence} onClick={() => setCadence(c)}>
                {CADENCE_LABEL[c]}
              </button>
            ))}
          </div>
          <p className="pc-note">{CADENCE_NOTE[cadence]} Hold the bar and she answers your hand.</p>
        </section>
      )}
      <div className="pc-row">
        {!help && !moves && <span className="pc-hint">Drag the bar, the knobs and the rings</span>}
        <button onClick={() => toggle('moves')} aria-expanded={moves}>
          Moves
        </button>
        <button onClick={() => toggle('closeIn')}>{closeIn ? 'Pull back' : 'Close in'}</button>
        <button onClick={letGo}>Let go</button>
        <button onClick={() => toggle('help')} aria-expanded={help}>
          {help ? 'Close' : 'How to play'}
        </button>
      </div>
    </aside>
  )
}
