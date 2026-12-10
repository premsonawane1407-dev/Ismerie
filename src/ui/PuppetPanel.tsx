import { useEffect } from 'react'
import { CLIP_ORDER, CLIPS } from '../animation/clips'
import { CONTROL_LABEL, CONTROL_PRESETS, CONTROL_RANGE, type ControlKey } from '../rig/control'
import { usePuppet } from '../state/puppet'
import {
  EXPRESSION_LABEL,
  EXPRESSION_NAMES,
  HAND_POSES,
  POSE_LABEL,
  POSE_RANGE,
  PRESETS,
  REST_POSE,
  type PoseKey,
} from '../puppet/spec'
import { Icon } from './Icons'
import './puppetPanel.css'

const GROUPS: { title: string; keys: PoseKey[] }[] = [
  { title: 'Body', keys: ['hover', 'torsoLean', 'torsoTwist', 'torsoBow'] },
  { title: 'Head', keys: ['headYaw', 'headPitch', 'headRoll'] },
  { title: 'Left arm', keys: ['armLRaise', 'armLFwd', 'armLElbow'] },
  { title: 'Right arm', keys: ['armRRaise', 'armRFwd', 'armRElbow'] },
  { title: 'Left leg', keys: ['legLLift', 'legLKnee', 'legLSpread'] },
  { title: 'Right leg', keys: ['legRLift', 'legRKnee', 'legRSpread'] },
]

const CONTROL_GROUPS: { title: string; keys: ControlKey[] }[] = [
  { title: 'Bar position', keys: ['x', 'y', 'z'] },
  { title: 'Bar tilt', keys: ['roll', 'pitch', 'yaw'] },
  { title: 'Head paddle', keys: ['headTurn', 'headNod', 'headTilt'] },
  { title: 'Hand strings', keys: ['handL', 'handR'] },
  { title: 'Knee strings', keys: ['kneeL', 'kneeR'] },
  { title: 'Back string', keys: ['bow'] },
]

function ControlSlider({ k }: { k: ControlKey }) {
  const v = usePuppet((s) => s.control[k])
  const setControl = usePuppet((s) => s.setControl)
  const [lo, hi] = CONTROL_RANGE[k]
  return (
    <label className="pp-row">
      <span>{CONTROL_LABEL[k]}</span>
      <input type="range" min={lo} max={hi} step={0.005} value={v} onChange={(e) => setControl(k, Number(e.target.value))} />
    </label>
  )
}

function Slider({ k }: { k: PoseKey }) {
  const v = usePuppet((s) => s.pose[k])
  const setPose = usePuppet((s) => s.setPose)
  const [lo, hi] = POSE_RANGE[k]
  return (
    <label className="pp-row">
      <span>{POSE_LABEL[k]}</span>
      <input type="range" min={lo} max={hi} step={0.01} value={v} onChange={(e) => setPose(k, Number(e.target.value))} />
    </label>
  )
}

/** A small paper-styled panel for posing the puppet. Press D to show or hide it. */
export function PuppetPanel() {
  const open = usePuppet((s) => s.panelOpen)
  const expr = usePuppet((s) => s.expr)
  const handL = usePuppet((s) => s.handL)
  const handR = usePuppet((s) => s.handR)
  const idle = usePuppet((s) => s.idle)
  const autoTurn = usePuppet((s) => s.autoTurn)
  const mode = usePuppet((s) => s.mode)
  const playing = usePuppet((s) => s.playing)
  const showRig = usePuppet((s) => s.showRig)
  const { toggle, setExpr, setHand, preset, setMode, playClip, controlPreset, nudge } = usePuppet.getState()
  const strung = mode === 'strings'

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return
      if (e.key === 'd' || e.key === 'D') usePuppet.getState().toggle('panelOpen')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  if (!open) {
    return (
      <button className="pp-tab" onClick={() => toggle('panelOpen')} title="Pose the puppet (D)" aria-label="Pose the puppet (D)">
        <Icon name="puppet" />
      </button>
    )
  }

  return (
    <aside className="pp-panel" aria-label="Puppet controls">
      <header>
        <strong>The Librarian</strong>
        <button onClick={() => toggle('panelOpen')} aria-label="Close the posing panel" title="Close">
          <Icon name="close" />
        </button>
      </header>

      <h3>Drive</h3>
      <div className="pp-buttons">
        <button className={strung ? 'on' : ''} onClick={() => setMode('strings')}>
          On strings
        </button>
        <button className={strung ? '' : 'on'} onClick={() => setMode('pose')}>
          Pose directly
        </button>
      </div>

      {strung ? (
        <>
          <h3>Puppeteer</h3>
          <div className="pp-buttons">
            {Object.keys(CONTROL_PRESETS).map((name) => (
              <button key={name} onClick={() => controlPreset(name)}>
                {name}
              </button>
            ))}
          </div>
          <h3>Moves</h3>
          <div className="pp-buttons">
            {CLIP_ORDER.map((n) => (
              <button key={n} className={n === playing ? 'on' : ''} onClick={() => playClip(n)}>
                {CLIPS[n].label}
              </button>
            ))}
            <button onClick={() => playClip(null)}>Stop</button>
          </div>
          <h3>Shove</h3>
          <div className="pp-buttons">
            <button onClick={() => nudge(-0.7)}>Push left</button>
            <button onClick={() => nudge(0.7)}>Push right</button>
            <button onClick={() => nudge(0, -0.6)}>Push back</button>
          </div>
          <label className="pp-check">
            <input type="checkbox" checked={showRig} onChange={() => toggle('showRig')} /> Show the bar and strings
          </label>
        </>
      ) : (
        <>
          <h3>Poses</h3>
          <div className="pp-buttons">
            {Object.keys(PRESETS).map((name) => (
              <button key={name} onClick={() => preset(name)}>
                {name}
              </button>
            ))}
          </div>
        </>
      )}

      <h3>Expression</h3>
      <div className="pp-buttons">
        {EXPRESSION_NAMES.map((n) => (
          <button key={n} className={n === expr ? 'on' : ''} onClick={() => setExpr(n)}>
            {EXPRESSION_LABEL[n]}
          </button>
        ))}
      </div>

      <h3>Hands</h3>
      <div className="pp-hands">
        {(['L', 'R'] as const).map((side) => (
          <label key={side}>
            <span>{side === 'L' ? 'Left' : 'Right'}</span>
            <select value={side === 'L' ? handL : handR} onChange={(e) => setHand(side, e.target.value as (typeof HAND_POSES)[number])}>
              {HAND_POSES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>

      <h3>Motion</h3>
      <label className="pp-check">
        <input type="checkbox" checked={idle} onChange={() => toggle('idle')} /> Breathing and blinking
      </label>
      {!strung && (
        <label className="pp-check">
          <input type="checkbox" checked={autoTurn} onChange={() => toggle('autoTurn')} /> Sweep the head (parallax)
        </label>
      )}

      {strung
        ? CONTROL_GROUPS.map((g) => (
            <section key={g.title}>
              <h3>{g.title}</h3>
              {g.keys.map((k) => (
                <ControlSlider key={k} k={k} />
              ))}
            </section>
          ))
        : GROUPS.map((g) => (
            <section key={g.title}>
              <h3>{g.title}</h3>
              {g.keys.map((k) => (
                <Slider key={k} k={k} />
              ))}
            </section>
          ))}
      <button
        className="pp-reset"
        onClick={() => (strung ? usePuppet.getState().letGo() : usePuppet.setState({ pose: { ...REST_POSE } }))}
      >
        {strung ? 'Let go (hang)' : 'Reset pose'}
      </button>
    </aside>
  )
}
