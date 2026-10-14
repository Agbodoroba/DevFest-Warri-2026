import { useCallback, useEffect, useState } from 'react';
import { track } from './analytics';
import { hasEnded, missingFields } from './event';
import { Hero } from './sections/Hero';
import { Generator } from './sections/Generator';
import { About, Footer, Nav } from './sections/Chrome';
import { Unavailable } from './screens/Unavailable';

export interface Toast {
  id: number;
  text: string;
  tone?: 'success' | 'error';
}

export default function App() {
  const missing = missingFields();
  const ended = hasEnded();
  const [toast, setToast] = useState<Toast | null>(null);

  const showToast = useCallback((text: string, tone: Toast['tone'] = 'success') => {
    setToast({ id: Date.now(), text, tone });
  }, []);

  useEffect(() => {
    track('generator_view');
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  if (missing.length) return <Unavailable reason="config" missing={missing} />;

  return (
    <div className="page" id="top">
      <a className="skip-link" href="#generator">
        Skip to the DP generator
      </a>
      <Nav />
      <main>
        <Hero />
        <Generator ended={ended} toast={showToast} />
        <About />
      </main>
      <Footer />

      <div className="toast-region" aria-live="polite">
        {toast && (
          <div key={toast.id} className={`toast ${toast.tone ?? ''}`} role={toast.tone === 'error' ? 'alert' : 'status'}>
            {toast.text}
          </div>
        )}
      </div>
    </div>
  );
}
