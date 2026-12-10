import { Atmosphere } from '../theatre/Atmosphere'
import { Bookshelf } from '../theatre/Bookshelf'
import { CameraManager } from '../theatre/CameraManager'
import { CurtainSystem } from '../theatre/CurtainSystem'
import { LibraryBackdrop } from '../theatre/LibraryBackdrop'
import { Puppet } from '../puppet/Puppet'
import { KeyboardInput } from '../input/KeyboardInput'
import { PuppeteerInput } from '../interaction/PuppeteerInput'
import { DirectorRunner } from '../performance/DirectorRunner'
import { MarionetteRig } from '../strings/MarionetteRig'
import { PropInput } from '../props/PropInput'
import { PropsLayer } from '../props/PropsLayer'
import { OverheadRig } from '../theatre/OverheadRig'
import { QualityMonitor } from '../theatre/QualityMonitor'
import { Apron, CaseFrames, Proscenium } from '../theatre/Proscenium'
import { StageFurniture } from '../theatre/StageFurniture'
import { ShadowCadence } from '../theatre/ShadowCadence'
import { StageLighting } from '../theatre/StageLighting'
import { TheatreStage } from '../theatre/TheatreStage'

/** The antique library theatre with the librarian hanging on her strings (milestones M1 to M3). */
export function TheatreScene() {
  return (
    <>
      <CameraManager />
      <StageLighting />
      <ShadowCadence />
      <QualityMonitor />
      <TheatreStage />
      <LibraryBackdrop />
      <Bookshelf x={-1.1} seed={1} />
      <Bookshelf x={1.1} seed={2} />
      <StageFurniture />
      <PropsLayer />
      <DirectorRunner />
      <MarionetteRig />
      <PuppeteerInput />
      <PropInput />
      <KeyboardInput />
      <Puppet />
      <OverheadRig />
      <CurtainSystem />
      <Proscenium />
      <Apron />
      <CaseFrames />
      <Atmosphere />
    </>
  )
}
