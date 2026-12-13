import { useEffect, useMemo } from 'react'
import { hideBootNote } from './boot'
import { TheatreCanvas } from '../scene/TheatreCanvas'
import { TheatreScene } from '../scene/TheatreScene'
import { PlayControls } from '../ui/PlayControls'
import { Captions } from '../ui/ShowControls'
import { PuppetPanel } from '../ui/PuppetPanel'
import { StudioVeil } from '../ui/StudioVeil'
import './app.css'

function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

export function App() {
  const ok = useMemo(webglAvailable, [])
  // with no WebGL there is no stage to wait for: show the explanation at once
  useEffect(() => {
    if (!ok) hideBootNote()
  }, [ok])
  if (!ok) {
    return (
      <div className="paper-note paper-note--center">
        <h1>The stage needs WebGL</h1>
        <p>This theatre is built in 3D. Please try a current desktop browser with hardware acceleration switched on.</p>
      </div>
    )
  }
  return (
    <main className="stage-root">
      <h1 className="sr-only">The Librarian's Theatre</h1>
      <TheatreCanvas>
        <TheatreScene />
      </TheatreCanvas>
      <StudioVeil />
      <Captions />
      <PlayControls />
      <PuppetPanel />
    </main>
  )
}
