import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Group } from 'three'
import { disposeObject } from '../engine/disposal'
import { onPaperStep } from '../engine/paperClock'
import { simSlices } from '../engine/simSlices'
import { usePuppet } from '../state/puppet'
import { useProps } from '../state/props'
import { readHands } from './hands'
import type { Side } from './hold'
import { BOOK_START, FLOOR_Y, STAGE_HALF_X, TABLE_X, TABLE_Z } from './layout'
import { setProps } from './instance'
import { PROPS } from './registry'
import { buildReadingTable, TABLE_SOLIDS } from './ReadingTable'
import { PropSystem } from './system'
import { PropWorld } from './world'

/**
 * The books and the little tables they stand on. Rapier (loaded when this first mounts, because it is a large WebAssembly
 * file) gives them weight; the paper pieces follow their bodies at the paper's own cadence, in time with her.
 */
export function PropsLayer() {
  const root = useMemo(() => {
    const g = new Group()
    g.name = 'props'
    return g
  }, [])

  /** What the frame loop drives once the physics has loaded: the world's step, and a refresh while a pointer holds a book. */
  const live = useRef<{ step: (dt: number) => void; whileDragging: () => void } | null>(null)

  useEffect(() => {
    let dead = false
    let sys: PropSystem | null = null
    let pw: PropWorld | null = null
    const cleanup: (() => void)[] = []
    const priorHand: Record<Side, 'relaxed' | 'open' | 'point' | 'hold'> = { L: 'relaxed', R: 'relaxed' }

    ;(async () => {
      const R = await import('@dimforge/rapier3d-compat')
      await R.init()
      if (dead) return
      pw = new PropWorld(R)
      // the floor (under the rug), the walls of the set, and the tables
      pw.addStatic(0, -0.25 + FLOOR_Y, STAGE_HALF_X + 0.5, 0.25)
      for (const s of [-1, 1]) pw.addStatic(s * (STAGE_HALF_X + 0.1), 1, 0.1, 1.5)
      for (const s of [-1, 1]) {
        const table = buildReadingTable(s < 0 ? 400 : 410)
        table.position.set(s * TABLE_X, 0, TABLE_Z)
        root.add(table)
        for (const [cx, cy, hw, hh] of TABLE_SOLIDS) pw.addStatic(s * TABLE_X + cx, cy, hw, hh)
      }
      sys = new PropSystem(pw)
      for (const b of BOOK_START) {
        const def = PROPS[b.def]
        const visual = def.build()
        visual.name = b.id
        root.add(visual)
        sys.add(b.id, def, visual, { x: b.x, y: b.y, a: 0 })
      }
      // her hand closes on a book she takes, and goes back to how it was when she lets go
      sys.onHeld = (side, holding) => {
        const st = usePuppet.getState()
        if (holding) {
          priorHand[side] = side === 'L' ? st.handL : st.handR
          st.setHand(side, 'hold')
        } else st.setHand(side, priorHand[side])
        useProps.setState({ holding: sys!.holding.length })
      }
      setProps(sys)
      useProps.setState({ ready: true })

      let last = performance.now()
      const refresh = () => {
        const now = performance.now()
        const dt = Math.min((now - last) / 1000, 0.1)
        last = now
        sys!.refresh(dt, readHands())
        const reach = sys!.reach?.side ?? null
        if (useProps.getState().reach !== reach) useProps.setState({ reach })
      }
      // the paper moves in time with her; a pointer holding a book moves it every frame, so it follows the hand
      cleanup.push(onPaperStep(refresh))
      live.current = {
        step: (dt) => sys!.step(dt),
        whileDragging: () => {
          if (sys!.dragging) refresh()
        },
      }
      cleanup.push(
        useProps.subscribe((s, prev) => {
          if (s.holdReq !== prev.holdReq) {
            sys!.toggleHold(readHands())
            refresh()
          }
          if (s.tidyReq !== prev.tidyReq) {
            sys!.tidy(readHands())
            refresh()
          }
        }),
      )
      // for tests in development
      if (import.meta.env.DEV) {
        ;(window as unknown as { __props: unknown }).__props = {
          sys,
          hands: readHands,
          books: () => sys!.items.map((i) => ({ id: i.id, x: +i.pose.x.toFixed(3), y: +i.pose.y.toFixed(3), a: +i.pose.a.toFixed(2), z: +i.z.toFixed(3), state: i.state.kind })),
        }
      }
    })()

    return () => {
      dead = true
      live.current = null
      for (const f of cleanup) f()
      setProps(null)
      useProps.setState({ ready: false, reach: null, holding: 0 })
      pw?.dispose()
      disposeObject(root)
      root.clear()
    }
  }, [root])

  useFrame((_, dt) => {
    const slices = simSlices(dt)
    for (let n = 0; n < slices.n; n++) live.current?.step(slices.h)
    live.current?.whileDragging()
  })

  return <primitive object={root} />
}

