import { EVENT } from '../event';

/**
 * Hero, after the Figma "Landing page" reference: eyebrow, title, three pill
 * "strips" with tilted chips, and a “Let’s cook” button that jumps to the generator.
 * The strip group is drawn at its Figma size (785 × 490) in container units and scaled to fit.
 */
export function Hero() {
  const toGenerator = () => {
    const target = document.getElementById('generator');
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => document.getElementById('attendee-name')?.focus({ preventScroll: true }), 600);
  };

  return (
    <section className="hero" aria-labelledby="hero-title">
      <img className="hero-globe left" src="/landing/globe.svg" alt="" aria-hidden />
      <img className="hero-globe right" src="/landing/globe.svg" alt="" aria-hidden />

      <div className="hero-inner">
        <p className="hero-eyebrow">Spread the word, you’ll be there</p>
        <h1 id="hero-title">
          Customise your {EVENT.name} DP
        </h1>

        <div className="strips" aria-hidden>
          <div className="strips-stage">
            <div className="strip strip-1">
              <span className="strip-glyph">&lt;/&gt;</span>
            </div>
            <div className="strip strip-2">
              {/* Build: Lucide "bot" (agent) outline icon, ISC licence. */}
              <svg className="strip-icon" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 8V4H8" />
                <rect width="16" height="12" x="4" y="8" rx="2" />
                <path d="M2 14h2M20 14h2M15 13v2M9 13v2" />
              </svg>
            </div>
            <div className="strip strip-3">
              <span className="strip-glyph">{'{ }'}</span>
            </div>

            <span className="chip chip-1">LEARN</span>
            <span className="chip chip-2">BUILD</span>
            <span className="chip chip-3">CONNECT</span>

            <img className="deco deco-dot" src="/landing/star-b.svg" alt="" />
            <img className="deco deco-star" src="/landing/star-a.svg" alt="" />
            <svg className="deco deco-sparkle" viewBox="0 0 48 48" aria-hidden>
              <path d="M24 4l4.6 14.2L43 24l-14.4 5.8L24 44l-4.6-14.2L5 24l14.4-5.8z" fill="#FFCC00" stroke="#1E1E1E" strokeWidth="2.5" strokeLinejoin="round" />
            </svg>
            <svg className="deco deco-asterisk" viewBox="0 0 48 48" aria-hidden>
              <g stroke="#9DB4FF" strokeWidth="6" strokeLinecap="round">
                <path d="M24 6v36M8.4 15l31.2 18M8.4 33l31.2-18" />
              </g>
            </svg>
          </div>
        </div>

        <button type="button" className="hero-cta" onClick={toGenerator}>
          Let’s cook
        </button>
      </div>
    </section>
  );
}
