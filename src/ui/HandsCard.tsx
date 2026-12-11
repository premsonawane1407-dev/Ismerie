import { useEffect, useRef } from 'react'
import { tracker } from '../tracking/tracker'
import { useTracking } from '../state/tracking'

const SENSITIVITY: [string, number][] = [
  ['Gentle', 0.6],
  ['Normal', 1],
  ['Quick', 1.6],
]

/** The card for working the strings with your hands in front of the camera. */
export function HandsCard() {
  const status = useTracking((s) => s.status)
  const message = useTracking((s) => s.message)
  const hands = useTracking((s) => s.hands)
  const fps = useTracking((s) => s.fps)
  const holdingBar = useTracking((s) => s.holdingBar)
  const holdingHead = useTracking((s) => s.holdingHead)
  const calibrating = useTracking((s) => s.calibrating)
  const calibrated = useTracking((s) => s.calibrated)
  const calStep = useTracking((s) => s.calStep)
  const calProgress = useTracking((s) => s.calProgress)
  const calMessage = useTracking((s) => s.calMessage)
  const sensitivity = useTracking((s) => s.sensitivity)
  const preview = useTracking((s) => s.preview)
  const pinch = useTracking((s) => s.pinch)
  const pinchOn = useTracking((s) => s.pinchOn)
  const pinchOff = useTracking((s) => s.pinchOff)
  const cameras = useTracking((s) => s.cameras)
  const cameraId = useTracking((s) => s.cameraId)
  const watching = status === 'ready' || status === 'tracking'
  const busy = status === 'loading'
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    tracker.setPreview(watching && preview ? canvas.current : null)
    return () => tracker.setPreview(null)
  }, [watching, preview])

  return (
    <section className="pc-moves pc-hands" aria-label="Hands and camera">
      <h3>Work the strings with your hands</h3>
      <p className="pc-note">
        This uses your camera. The picture stays on this computer: it is not recorded and not sent anywhere. You can still play with the mouse, a finger or the keys.
      </p>
      <div className="pc-grid pc-transport">
        {watching || busy ? (
          <button onClick={() => tracker.stop()}>
            {busy ? 'Cancel' : 'Turn the camera off'}
          </button>
        ) : (
          <button onClick={() => void tracker.start()}>Turn the camera on</button>
        )}
        <button aria-pressed={preview} onClick={() => useTracking.setState({ preview: !preview })} disabled={!watching}>
          Picture
        </button>
      </div>
      {cameras.length > 1 && (
        <label className="ui-field">
          <span>Camera</span>
          <select value={cameraId ?? ''} onChange={(e) => void tracker.selectCamera(e.target.value)} aria-label="Which camera to use">
            {!cameras.some((c) => c.id === cameraId) && (
              <option value="" disabled>
                Choose a camera
              </option>
            )}
            {cameras.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
      )}
      <p className={status === 'error' ? 'pc-note pc-error' : 'pc-note'} role="status" aria-live="polite">
        {message || 'The camera is off.'}
      </p>
      {watching && preview && <canvas ref={canvas} className="pc-preview" width={240} height={180} aria-label="What the camera sees, as in a mirror" />}
      {watching && (
        <div className="pc-pinch">
          <div className="pc-meter" role="meter" aria-label="How far apart your thumb and finger are" aria-valuemin={0} aria-valuemax={1.2} aria-valuenow={pinch ?? 0} aria-valuetext={pinch === null ? 'no hand in view' : pinch < pinchOn ? 'pinched' : pinch > pinchOff ? 'open' : 'nearly'}>
            <span className={pinch !== null && pinch < pinchOn ? 'on' : ''} style={{ width: `${Math.min(100, ((pinch ?? 0) / 1.2) * 100)}%` }} />
            <i className="grab" style={{ left: `${(pinchOn / 1.2) * 100}%` }} />
            <i className="let" style={{ left: `${(pinchOff / 1.2) * 100}%` }} />
          </div>
          <p className="pc-note">
            {pinch === null ? 'Show a hand to see how far apart your thumb and finger are.' : pinch < pinchOn ? `Pinched (${pinch.toFixed(2)}): ${holdingBar ? 'holding the bar. Move your hand.' : 'taking hold…'}` : `Gap ${pinch.toFixed(2)}. Bring your thumb and first finger together, under ${pinchOn.toFixed(2)}, to take hold.`}
          </p>
        </div>
      )}
      {watching && (
        <p className="pc-time">
          {hands === 0 ? 'No hand in view' : hands === 1 ? '1 hand in view' : '2 hands in view'}
          {holdingBar && ' · holding the bar'}
          {holdingHead && ' · holding the head'}
          {fps > 0 && ` · ${fps} looks a second`}
        </p>
      )}
      <h3>Calibrate</h3>
      {calibrating ? (
        <>
          <p className="pc-note" role="status" aria-live="polite">
            {calMessage}
          </p>
          <div className="pc-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(calProgress * 100)} aria-label="Calibration">
            <span style={{ width: `${calProgress * 100}%` }} />
          </div>
          <div className="pc-grid pc-two-wide">
            <button onClick={() => tracker.cancelCalibration()}>Cancel</button>
          </div>
        </>
      ) : (
        <>
          {(calStep === 'done' || calStep === 'failed') && <p className={calStep === 'failed' ? 'pc-note pc-error' : 'pc-note'}>{calMessage}</p>}
          <div className="pc-grid pc-two-wide">
            <button onClick={() => tracker.startCalibration()} disabled={!watching}>
              {calibrated ? 'Calibrate again' : 'Calibrate'}
            </button>
          </div>
          <p className="pc-note">{calibrated ? 'Calibrated to your pinch and your reach.' : 'Not calibrated: a typical pinch and reach are assumed. If the bar does not take hold when you pinch, calibrate.'}</p>
        </>
      )}
      <h3>How far the bar goes</h3>
      <div className="pc-seg" role="group" aria-label="How far the bar goes for a movement of your hand">
        {SENSITIVITY.map(([label, v]) => (
          <button key={label} aria-pressed={v === sensitivity} onClick={() => tracker.setSensitivity(v)}>
            {label}
          </button>
        ))}
      </div>
      <p className="pc-note">
        Pinch your thumb and finger to take hold of the bar, move your hand, and open it to let go. Tilt your hand to tilt the bar; bring it closer to the camera to bring her forward. Pinch with a second hand to turn and nod her head.
      </p>
    </section>
  )
}
