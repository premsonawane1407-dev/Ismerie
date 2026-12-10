import { director, pauseShow, playShow, resumeShow, stopShow } from '../performance/instance'
import { useDirector } from '../state/director'

const SPEEDS = [0.5, 1, 2]

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/** The card for the performance: play, pause, stop, how fast, and whether to hear it and read it. */
export function ShowCard() {
  const state = useDirector((s) => s.state)
  const t = useDirector((s) => s.t)
  const duration = useDirector((s) => s.duration)
  const title = useDirector((s) => s.title)
  const speed = useDirector((s) => s.speed)
  const soundOn = useDirector((s) => s.soundOn)
  const captionsOn = useDirector((s) => s.captionsOn)
  const pausedBy = useDirector((s) => s.pausedBy)
  const running = state === 'playing' || state === 'paused'
  return (
    <section className="pc-moves pc-show" aria-label="The performance">
      <h3>A performance</h3>
      <p className="pc-title">{title}</p>
      <p className="pc-note">{director.show?.blurb}</p>
      <div className="pc-grid pc-transport">
        {state === 'playing' ? (
          <button onClick={pauseShow}>Pause</button>
        ) : state === 'paused' ? (
          <button onClick={resumeShow}>Resume</button>
        ) : (
          <button onClick={playShow}>{state === 'done' ? 'Again' : 'Play'}</button>
        )}
        <button onClick={stopShow} disabled={!running && state !== 'done'}>
          Stop
        </button>
      </div>
      <div className="pc-bar" role="progressbar" aria-valuemin={0} aria-valuemax={Math.round(duration)} aria-valuenow={Math.round(t)} aria-label="How far through the show">
        <span style={{ width: `${duration > 0 ? Math.min(100, (100 * t) / duration) : 0}%` }} />
      </div>
      <p className="pc-time">
        {clock(t)} / {clock(duration)}
        {pausedBy === 'hands' && ' · paused while you hold the strings'}
      </p>
      <h3>How fast</h3>
      <div className="pc-seg" role="group" aria-label="Playback speed">
        {SPEEDS.map((v) => (
          <button key={v} aria-pressed={v === speed} onClick={() => director.setSpeed(v)}>
            {v === 0.5 ? '½×' : `${v}×`}
          </button>
        ))}
      </div>
      <h3>Sound and words</h3>
      <div className="pc-seg pc-two" role="group" aria-label="Sound and captions">
        <button aria-pressed={soundOn} onClick={() => useDirector.setState({ soundOn: !soundOn })}>
          Sound {soundOn ? 'on' : 'off'}
        </button>
        <button aria-pressed={captionsOn} onClick={() => useDirector.setState({ captionsOn: !captionsOn })}>
          Words {captionsOn ? 'on' : 'off'}
        </button>
      </div>
      <p className="pc-note">Take hold of the bar or a string and the show waits for you. Press Resume when you are done.</p>
    </section>
  )
}

/** The line of dialogue, on a slip of paper above the dock. */
export function Captions() {
  const caption = useDirector((s) => s.caption)
  const on = useDirector((s) => s.captionsOn)
  return (
    <div className="pc-captions" role="status" aria-live="polite">
      {on && caption && <p key={caption}>{caption}</p>}
    </div>
  )
}
