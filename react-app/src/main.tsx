import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { RELEASE, releaseLabel } from './release'

// which code this is, for anyone checking the live site from the console
console.info(`New York City, Made Ground ${releaseLabel}, built ${RELEASE.builtAt}`)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
