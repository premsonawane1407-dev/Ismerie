/**
 * Darkens and blurs the edges and the corners of the picture while the studio mood is on (it reads `--studio` from the page, which the camera
 * sets), the way a character studio in a game keeps your eye on the figure. It sits over the stage and under the controls, and takes no clicks.
 */
export function StudioVeil() {
  return (
    <div className="studio-veil" aria-hidden="true">
      <div className="studio-blur" />
      <div className="studio-dark" />
    </div>
  )
}
