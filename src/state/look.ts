import { create } from 'zustand'

/** Which librarian is on stage: the cut-paper one (the original), or the textured Ismerie built from the painted part sheets. */
export type Look = 'paper' | 'textured'

const KEY = 'puppetshow.look'

function initial(): Look {
  try {
    const q = new URLSearchParams(window.location.search).get('look')
    if (q === 'paper' || q === 'textured') return q
    const saved = localStorage.getItem(KEY)
    if (saved === 'paper' || saved === 'textured') return saved
  } catch {
    /* no address bar or no storage: the original */
  }
  return 'paper'
}

interface LookState {
  look: Look
  /** The textured puppet's pieces: not asked for yet, being fetched, built, or missing. */
  status: 'idle' | 'loading' | 'ready' | 'error'
  message: string
  setLook: (look: Look) => void
  toggle: () => void
}

export const useLook = create<LookState>((set, get) => ({
  look: initial(),
  status: 'idle',
  message: '',
  setLook: (look) => {
    set({ look })
    try {
      localStorage.setItem(KEY, look)
    } catch {
      /* the choice lasts until the page closes */
    }
    // the textured puppet's code and pieces are fetched only when someone asks for her
    if (look === 'textured' && get().status !== 'ready' && get().status !== 'loading') void import('../puppet/ismerie/loader').then((m) => m.ensureIsmerie())
  },
  toggle: () => get().setLook(get().look === 'paper' ? 'textured' : 'paper'),
}))

// a visit that starts on the textured puppet begins fetching her at once
if (typeof window !== 'undefined' && useLook.getState().look === 'textured') queueMicrotask(() => useLook.getState().setLook('textured'))

// development only: lets the browser tests and a developer reach the store
if (import.meta.env.DEV && typeof window !== 'undefined') (window as unknown as { __look: typeof useLook }).__look = useLook
