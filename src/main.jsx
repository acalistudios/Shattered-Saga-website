import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import storage from './utils/storage.js'

// Audition the score without mounting the game or initializing character storage.
if (import.meta.env.DEV && location.pathname === '/listen') {
  import('./components/ScorePreview.jsx').then(({ default: ScorePreview }) => {
    createRoot(document.getElementById('root')).render(<ScorePreview />);
  });
} else storage.init().then(() => {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}).catch(err => {
  console.error('[Main] Failed to initialize storage:', err);
  // Mount anyway so the app doesn't stay white on failure
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
});
