import { createRoot } from 'react-dom/client'
import { App } from './app/App'

// Not wrapped in StrictMode on purpose: paper assemblies are built once and own GPU resources.
createRoot(document.getElementById('root')!).render(<App />)
