import { useDirector } from '../state/director'
import { Director } from './Director'
import { WELCOME } from './shows'
import { Stagehand } from './stagehand'

export const stagehand = new Stagehand()

function sync() {
  useDirector.setState({
    state: director.mode,
    t: director.t,
    duration: director.show?.duration ?? 0,
    title: director.show?.title ?? '',
    speed: director.speed,
    ...(director.mode === 'playing' || director.mode === 'idle' ? { pausedBy: null } : {}),
  })
}

/** The one director. A show is played here whether the audience started it or a script did. */
export const director = new Director(stagehand, sync)
director.load(WELCOME)

/** Pauses the show because a hand took the strings (so the clips yield and the hand has her), not because the button was pressed. */
export function pauseForHands() {
  if (director.mode !== 'playing') return
  director.pause()
  useDirector.setState({ pausedBy: 'hands' })
}

export function pauseShow() {
  if (director.mode !== 'playing') return
  director.pause()
  useDirector.setState({ pausedBy: 'button' })
}

/** How fast her moves run: the show's speed while it plays, none while the button has it paused. */
export function clipRate() {
  if (director.mode === 'playing') return director.speed
  if (director.mode === 'paused' && useDirector.getState().pausedBy === 'button') return 0
  return 1
}

import { usePuppet } from '../state/puppet'
import { useProps } from '../state/props'
import { useStage } from '../state/stage'
import { sound } from './sound'

/** Starts the show from the top. Call it from a click or key press, which is when the browser lets the page make sound. */
export function playShow() {
  sound.unlock()
  stagehand.clipId = usePuppet.getState().clipReq.id
  director.play()
}

export function resumeShow() {
  sound.unlock()
  director.resume()
}

/** One key for the lot: starts the show, pauses it, or goes on with it. */
export function toggleShow() {
  if (director.mode === 'playing') pauseShow()
  else if (director.mode === 'paused') resumeShow()
  else playShow()
}

export function stopShow() {
  director.stop()
}

if (import.meta.env.DEV && typeof window !== 'undefined') (window as unknown as { __show: unknown }).__show = { director, stagehand, playShow, stopShow, toggleShow, pauseShow, stage: useStage, props: useProps, sound }
