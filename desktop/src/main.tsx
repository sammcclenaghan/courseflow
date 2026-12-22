import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { TintDevEditor } from './components/tint-dev-editor'
import './index.css'

// iOS Safari only shows :active press states once the page listens for touches.
document.addEventListener('touchstart', () => {}, { passive: true })
// The app fills the screen and never scrolls the page itself; iOS does when it reveals a focused field. Undo that.
addEventListener('scroll', () => { if (scrollY || scrollX) scrollTo(0, 0) })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    {/* The Tint editor's floating button would sit on the phone sheet; it's for desktop. */}
    {!matchMedia('(max-width: 639px)').matches && <TintDevEditor />}
  </StrictMode>,
)
