import { useEffect, useMemo, type DependencyList } from 'react'
import type { Group } from 'three'
import { disposeObject } from '../engine/disposal'

/** Builds a paper assembly once and frees its geometry, materials and textures when it unmounts. */
export function usePaperGroup(build: () => Group, deps: DependencyList = []): Group {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const group = useMemo(build, deps)
  useEffect(() => () => disposeObject(group), [group])
  return group
}
