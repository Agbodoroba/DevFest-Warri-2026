import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { initDebugPanel } from './debug';
import '@fontsource-variable/google-sans-flex';
import '@fontsource-variable/google-sans-code';
import './styles.css';

// A refresh always starts fresh: top of the page, no #section in the URL,
// and an empty generator (nothing is kept between page loads).
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
if (location.hash) history.replaceState(null, '', location.pathname + location.search);
window.scrollTo(0, 0);
try {
  // Clean up the restore point older versions of the page saved.
  sessionStorage.removeItem('devfest-warri-dp:session');
} catch {
  // Storage blocked — nothing to clean up.
}

// Lets iOS Safari apply :active press states on touch-down.
document.addEventListener('touchstart', () => {}, { passive: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// `?debug` shows a layout diagnostics panel (for testing on real phones).
window.addEventListener('load', initDebugPanel);
