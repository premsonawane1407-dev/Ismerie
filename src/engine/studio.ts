/**
 * The "studio" mood: when the camera comes right in on the puppet, the room falls dark and soft around her, like the stage of a character
 * studio in a game, and a soft pool of light stays on her. How much of that mood there is (0 to 1) and where she is are written here by the
 * camera and read by the lights, so the two stay in step. The edges of the picture are darkened and blurred by a layer over the canvas, which
 * reads the same amount from the page's \`--studio\` variable.
 */
let amount = 0
const focus = { x: 0, y: 0.5 }

export function setStudio(a: number, x: number, y: number) {
  amount = a
  focus.x = x
  focus.y = y
  if (typeof document !== 'undefined') document.documentElement.style.setProperty('--studio', a.toFixed(3))
}

export const studioAmount = () => amount
/** Where the light should rest: the middle of the puppet. */
export const studioFocus = () => focus
