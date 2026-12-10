import { Marionette } from './marionette'

let shared: Marionette | null = null

/**
 * The one marionette the whole show shares: the sim component steps it, the paper puppet reads it. It is built on
 * first use (settling the puppet on its strings takes a few milliseconds) and kept across hot reloads.
 */
export function getMarionette(): Marionette {
  shared ??= new Marionette()
  return shared
}
