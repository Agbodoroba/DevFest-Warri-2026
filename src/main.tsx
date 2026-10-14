import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import '@fontsource-variable/google-sans-flex';
import '@fontsource-variable/google-sans-code';
import './styles.css';

// Lets iOS Safari apply :active press states on touch-down.
document.addEventListener('touchstart', () => {}, { passive: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
