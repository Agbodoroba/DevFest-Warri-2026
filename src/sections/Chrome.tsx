import { EVENT } from '../event';

/** DevFest logo that links to the event's RSVP page. */
const LogoLink = () => (
  <a
    className="logo-link"
    href={EVENT.rsvpUrl}
    target="_blank"
    rel="noreferrer"
    aria-label={`${EVENT.name}: RSVP on the ${EVENT.rsvpLabel} (opens in a new tab)`}
  >
    <img src="/landing/devfest-logo-white.png" alt="" width={138} height={20} />
  </a>
);

export function Nav() {
  return (
    <header className="nav">
      <div className="nav-inner">
        <LogoLink />
        <nav aria-label="Main">
          <a href="#generator">DP Generator</a>
          <a href="#about">About</a>
          <a className="nav-rsvp" href={EVENT.rsvpUrl} target="_blank" rel="noreferrer">
            RSVP
          </a>
        </nav>
      </div>
    </header>
  );
}

export function About() {
  return (
    <section className="about" id="about" aria-labelledby="about-title">
      <div className="about-inner">
        <h2 id="about-title" className="about-heading">
          About DevFest
        </h2>
        <div className="about-body">
          <p>
            DevFest Warri is an annual conference for tech enthusiasts from novices to industry leaders organized by the Google
            Developer Group Warri (GDG Warri). The event features sessions on various topics, including Community, Mobile
            Development, Design, Web Development, Cloud Computing, DevOps, Machine Learning, AR/VR, and more.
          </p>
          <p>
            Join us on <strong>{EVENT.dateLabel}</strong> at <strong>{EVENT.venue}</strong>, {EVENT.address.replace(/, Effurun$/, '')}.
          </p>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <LogoLink />
        <div className="footer-meta">
          <p>
            © {EVENT.year} {EVENT.name}. {EVENT.hashtag}
          </p>
          <p className="footer-credit">
            Built by{' '}
            <a href="https://x.com/emaliasia_" target="_blank" rel="noreferrer" aria-label="emaliasia_ on X (opens in a new tab)">
              @emaliasia_
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
