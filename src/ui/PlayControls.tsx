import { CLIP_ORDER, CLIPS } from '../animation/clips'
import { usePuppet, type Cadence } from '../state/puppet'
import { pauseShow, playShow, resumeShow } from '../performance/instance'
import { useDirector } from '../state/director'
import { useProps } from '../state/props'
import { useQuality, type QualityChoice } from '../state/quality'
import { useLook, type Look } from '../state/look'
import { HandsCard } from './HandsCard'
import { useTracking } from '../state/tracking'
import { Icon } from './Icons'
import { ShowCard } from './ShowControls'
import './playControls.css'

const LOOK_LABEL: Record<Look, string> = { paper: 'Paper cut-out', textured: 'Textured' }
const QUALITY_LABEL: Record<QualityChoice, string> = { auto: 'Auto', high: 'High', medium: 'Medium', low: 'Low' }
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
  const superClose = usePuppet((s) => s.superClose)
  const moves = usePuppet((s) => s.moves)
  const showCard = usePuppet((s) => s.show)
  const handsCard = usePuppet((s) => s.hands)
  const camera = useTracking((s) => s.status)
  const showState = useDirector((s) => s.state)
  const playing = usePuppet((s) => s.playing)
  const cadence = usePuppet((s) => s.cadence)
  const look = useLook((s) => s.look)
  const lookStatus = useLook((s) => s.status)
  const lookMessage = useLook((s) => s.message)
  const quality = useQuality((s) => s.choice)
  const tier = useQuality((s) => s.tier)
  const notice = useQuality((s) => s.notice)
  const booksReady = useProps((s) => s.ready)
  const reach = useProps((s) => s.reach)
  const holding = useProps((s) => s.holding)
  const { hold, tidy } = useProps.getState()
  const { toggle, letGo, playClip, setCadence } = usePuppet.getState()
  if (mode !== 'strings' || !showRig) return null
  const transport =
    showState === 'playing'
      ? { icon: 'pause' as const, label: 'Pause the show (P)', run: pauseShow }
      : showState === 'paused'
        ? { icon: 'play' as const, label: 'Resume the show (P)', run: resumeShow }
        : { icon: 'play' as const, label: showState === 'done' ? 'Play the show again (P)' : 'Play the show (P)', run: playShow }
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
            <li>
              <b>Drag a book</b> to move it, or throw it. Bring her hand to a book and press <kbd>G</kbd> to have her take it.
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
              <kbd>G</kbd> takes a book in reach, or lets it go · <kbd>T</kbd> tidies the books
            </li>
            <li>
              <kbd>P</kbd> plays, pauses or goes on with the show · <kbd>Space</kbd> lets go (and ends the show)
            </li>
            <li>
              <kbd>C</kbd> closes in · <kbd>B</kbd> comes right in on her and follows her · <kbd>M</kbd> moves · <kbd>H</kbd> this card
            </li>
            <li>
              <kbd>V</kbd> switches her between the paper and the textured design
            </li>
          </ul>
        </section>
      )}
      {showCard && <ShowCard />}
      {handsCard && <HandsCard />}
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
          <h3>Her design</h3>
          <div className="pc-seg" role="group" aria-label="Her design">
            {(Object.keys(LOOK_LABEL) as Look[]).map((l) => (
              <button key={l} aria-pressed={l === look} aria-busy={l === 'textured' && lookStatus === 'loading'} onClick={() => useLook.getState().setLook(l)}>
                {LOOK_LABEL[l]}
              </button>
            ))}
          </div>
          <p className="pc-note">{lookStatus === 'loading' ? 'Fetching the textured librarian…' : look === 'textured' ? 'The painted, textured Ismerie. Press V to go back to paper.' : 'The cut-paper librarian. Press V for the textured Ismerie.'}</p>
          <h3>Picture</h3>
          <div className="pc-seg pc-four" role="group" aria-label="Picture quality">
            {(Object.keys(QUALITY_LABEL) as QualityChoice[]).map((c) => (
              <button key={c} aria-pressed={c === quality} onClick={() => useQuality.getState().choose(c)}>
                {QUALITY_LABEL[c]}
              </button>
            ))}
          </div>
          <p className="pc-note">{quality === 'auto' ? `Starts high and steps down by itself if the stage cannot keep up. Now: ${tier}.` : 'Fixed. Lower it if the show stutters.'}</p>
          <h3>The books</h3>
          <div className="pc-grid pc-books">
            <button onClick={hold} disabled={!booksReady}>
              {holding > 0 && !reach ? 'Drop the book' : 'Take a book'}
            </button>
            <button onClick={tidy} disabled={!booksReady}>
              Tidy the books
            </button>
          </div>
        </section>
      )}
      {lookStatus === 'error' && lookMessage && (
        <div className="pc-toast" role="status">
          {lookMessage}
        </div>
      )}
      {notice && (
        <div className="pc-toast" role="status">
          {notice}
        </div>
      )}
      <div className="pc-row" role="toolbar" aria-label="Theatre controls">
        {!help && !moves && !showCard && !handsCard && (
          <span className="pc-hint">
            {showState === 'playing' ? 'The show is on (P pauses it)' : showState === 'paused' ? 'The show is waiting (P goes on)' : reach ? 'A book is in reach (G)' : holding > 0 ? 'Press G to put it down' : 'Drag the bar, the knobs and the rings'}
          </span>
        )}
        {booksReady && (reach || holding > 0) && (
          <button className="chip" onClick={hold}>
            <Icon name="book" />
            {reach ? 'Take book' : 'Put down'}
          </button>
        )}
        <button className="ib" onClick={transport.run} aria-label={transport.label} title={transport.label}>
          <Icon name={transport.icon} />
        </button>
        <button className="ib" onClick={() => toggle('show')} aria-expanded={showCard} aria-label="Show controls" title="Show controls">
          <Icon name="sliders" />
        </button>
        <span className="pc-sep" aria-hidden="true" />
        <button className="ib" onClick={() => toggle('hands')} aria-expanded={handsCard} data-live={camera === 'ready' || camera === 'tracking'} aria-label="Hands and camera" title="Hands and camera">
          <Icon name="hand" />
        </button>
        <button className="ib" onClick={() => toggle('moves')} aria-expanded={moves} aria-label="Moves" title="Moves (M)">
          <Icon name="dancer" />
        </button>
        <button className="ib" onClick={() => toggle('closeIn')} aria-pressed={closeIn} aria-label={closeIn ? 'Pull back' : 'Close in'} title={closeIn ? 'Pull back (C)' : 'Close in (C)'}>
          <Icon name={closeIn ? 'zoomOut' : 'zoomIn'} />
        </button>
        <button className="ib" onClick={() => toggle('superClose')} aria-pressed={superClose} aria-label={superClose ? 'Pull back from super close' : 'Super close on her'} title={superClose ? 'Pull back from super close (B)' : 'Super close on her (B)'}>
          <Icon name="expand" />
        </button>
        <span className="pc-sep" aria-hidden="true" />
        <button className="ib" onClick={() => useLook.getState().toggle()} aria-pressed={look === 'textured'} aria-busy={lookStatus === 'loading'} aria-label={look === 'textured' ? 'Switch her to the paper design' : 'Switch her to the textured design'} title={look === 'textured' ? 'Textured design: switch to paper (V)' : 'Paper design: switch to textured (V)'}>
          <Icon name="swatch" />
        </button>
        <button className="ib" onClick={letGo} aria-label="Let go of the strings" title="Let go (Space)">
          <Icon name="reset" />
        </button>
        <button className="ib" onClick={() => toggle('help')} aria-expanded={help} aria-label="How to play" title="How to play (H)">
          <Icon name="help" />
        </button>
      </div>
    </aside>
  )
}
