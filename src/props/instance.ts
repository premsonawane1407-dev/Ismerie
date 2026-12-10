import type { PropSystem } from './system'

let current: PropSystem | null = null

/** The books, once the physics has loaded. Null before that (and the pointer simply finds nothing to pick up). */
export const getProps = () => current
export const setProps = (s: PropSystem | null) => {
  current = s
}
