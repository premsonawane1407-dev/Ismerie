import { useEffect, useMemo, type DependencyList } from 'react'
import type { Group } from 'three'
import { disposeObject } from '../engine/disposal'
import { bakeStatic } from './bake'

/** Builds a paper assembly once and frees its geometry, materials and textures when it unmounts. */
export function usePaperGroup(build: () => Group, deps: DependencyList = []): Group {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const group = useMemo(build, deps)
  useEffect(() => () => disposeObject(group), [group])
  return group
}

/**
 * Like usePaperGroup, for an assembly whose pieces never move: the still pieces are merged into a few meshes (see bake.ts), which
 * looks the same and costs far fewer draw calls. Do not use it for anything that animates its pieces.
 */
export function useStaticPaperGroup(build: () => Group, deps: DependencyList = []): Group {
  return usePaperGroup(() => {
    const g = build()
    bakeStatic(g)
    return g
  }, deps)
}
