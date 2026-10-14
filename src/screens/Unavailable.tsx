interface Props {
  reason: 'config';
  missing: string[];
}

/** Blocks generation until the organizer fills in required event details. */
export function Unavailable({ missing }: Props) {
  return (
    <div className="app">
      <main className="unavailable">
        <h1>This DP generator isn’t ready yet</h1>
        <p className="muted">Check back soon — the organizers are still adding the event details.</p>
        {import.meta.env.DEV && (
          <p className="dev-note">
            Organizers: fill in <code>{missing.join(', ')}</code> in <code>src/event.ts</code>.
          </p>
        )}
      </main>
    </div>
  );
}
