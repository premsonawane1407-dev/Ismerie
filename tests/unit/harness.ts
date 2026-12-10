// A tiny checker for the plain-TypeScript tests: it counts passes and failures and sets the exit code, so the runner can tell.
let passed = 0
let failed = 0

/** Records one check. Failures are printed in full; passes are printed too, and the runner shows them only when asked. */
export function ok(condition: unknown, message: string): void {
  if (condition) {
    passed++
    console.log('PASS ' + message)
  } else {
    failed++
    console.log('FAIL ' + message)
  }
}

/** A number within a tolerance of another. */
export function near(actual: number, expected: number, tolerance: number, message: string): void {
  ok(Math.abs(actual - expected) <= tolerance, `${message} (${actual.toFixed(4)}, wanted ${expected} ± ${tolerance})`)
}

/** Prints the totals and sets the exit code. Call it last. */
export function done(name: string): void {
  console.log(`${name}: ${passed} passed, ${failed} failed`)
  process.exitCode = failed > 0 ? 1 : 0
}
