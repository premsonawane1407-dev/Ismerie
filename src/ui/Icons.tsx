import type { ReactNode } from 'react'

/**
 * The small icons of the controls, drawn here as plain strokes and fills on a 20 by 20 grid (no icon font, no image files).
 * They are decoration: every button that carries one also has its own accessible name.
 */
export type IconName = 'play' | 'pause' | 'sliders' | 'hand' | 'dancer' | 'zoomIn' | 'zoomOut' | 'reset' | 'help' | 'book' | 'puppet' | 'close' | 'camera' | 'swatch' | 'expand'

const SHAPES: Record<IconName, ReactNode> = {
  play: <path d="M7 4.6v10.8l8.6-5.4z" fill="currentColor" stroke="none" />,
  pause: (
    <>
      <rect x="5.2" y="4.6" width="3.3" height="10.8" rx="0.9" fill="currentColor" stroke="none" />
      <rect x="11.5" y="4.6" width="3.3" height="10.8" rx="0.9" fill="currentColor" stroke="none" />
    </>
  ),
  sliders: (
    <>
      <path d="M3 6h7M14.5 6H17M3 10h2.5M10 10h7M3 14h8M15.5 14H17" />
      <circle cx="12.2" cy="6" r="1.7" />
      <circle cx="7.7" cy="10" r="1.7" />
      <circle cx="13.2" cy="14" r="1.7" />
    </>
  ),
  hand: (
    <>
      <rect x="5.4" y="9" width="9.2" height="8" rx="3" />
      <path d="M7.4 9V4.6M10 9V3.2M12.6 9V4.4M14.6 10.2V6.6M5.6 12.6 3.8 10.6" />
    </>
  ),
  dancer: (
    <>
      <circle cx="10" cy="4.4" r="1.8" />
      <path d="M10 6.9v5M10 8.4 5.6 6.2M10 8.6l4.2 2.6M10 11.9l-3.2 5M10 11.9l3.6 4.4" />
    </>
  ),
  zoomIn: (
    <>
      <circle cx="8.6" cy="8.6" r="4.8" />
      <path d="M12.2 12.2 17 17M8.6 6.4v4.4M6.4 8.6h4.4" />
    </>
  ),
  zoomOut: (
    <>
      <circle cx="8.6" cy="8.6" r="4.8" />
      <path d="M12.2 12.2 17 17M6.4 8.6h4.4" />
    </>
  ),
  reset: (
    <>
      <path d="M4.4 10a5.6 5.6 0 1 0 1.9-4.2" />
      <path d="M4.2 3.8v3.6h3.6" />
    </>
  ),
  help: (
    <>
      <circle cx="10" cy="10" r="7" />
      <path d="M7.9 8.1a2.1 2.1 0 1 1 3.2 1.8c-.8.5-1.1.9-1.1 1.8M10 14.1v.1" />
    </>
  ),
  book: <path d="M4.6 4.4h8.2a2 2 0 0 1 2 2v9.2H6.6a2 2 0 0 1-2-2zM6.6 15.6h8.2" />,
  puppet: (
    <>
      <path d="M3 3.8h14M10 3.8v2.6" />
      <circle cx="10" cy="8.2" r="1.7" />
      <path d="M10 9.9v4M7.6 11.6h4.8M8.6 17l1.4-3.1 1.4 3.1" />
    </>
  ),
  close: <path d="M5.4 5.4l9.2 9.2M14.6 5.4l-9.2 9.2" />,
  expand: <path d="M3.6 7.4V3.6h3.8M12.6 3.6h3.8v3.8M16.4 12.6v3.8h-3.8M7.4 16.4H3.6v-3.8" />,
  swatch: (
    <>
      <rect x="3.4" y="3.4" width="9.2" height="9.2" rx="2.2" />
      <rect x="7.4" y="7.4" width="9.2" height="9.2" rx="2.2" />
    </>
  ),
  camera: (
    <>
      <rect x="3" y="6" width="10.4" height="8" rx="2" />
      <path d="M13.4 9.2 17 7.4v5.2l-3.6-1.8" />
    </>
  ),
}

export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="ui-icon" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {SHAPES[name]}
    </svg>
  )
}
