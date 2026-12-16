import type { PostHog } from 'posthog-js';

/**
 * Funnel events from the PRD's metrics table. Sent to PostHog when
 * `VITE_POSTHOG_KEY` is set, and pushed to `window.dataLayer` so GA4 / GTM
 * can pick them up later; logs in development.
 */
export type AnalyticsEvent =
  | 'generator_view'
  | 'upload_start'
  | 'upload_success'
  | 'upload_error'
  | 'editor_ready'
  | 'generate_success'
  | 'generate_error'
  | 'download'
  | 'download_error'
  | 'share_intent'
  | 'invite_link_copied'
  | 'ended_event_page_click';

const startedAt = performance.now();

// Loaded as its own chunk so it never delays the first paint. Events tracked
// before it arrives are replayed once it's ready.
const posthogKey = import.meta.env.VITE_POSTHOG_KEY;
let posthog: PostHog | undefined;
const queued: [string, Record<string, unknown>][] = [];
if (posthogKey) {
  void import('posthog-js').then(({ default: ph }) => {
    ph.init(posthogKey, {
      api_host: import.meta.env.VITE_POSTHOG_HOST || 'https://us.i.posthog.com',
      defaults: '2025-05-24',
      person_profiles: 'identified_only',
      // Uploaded photos and names stay out of replays.
      session_recording: { maskAllInputs: true, blockSelector: 'img, canvas' },
    });
    posthog = ph;
    for (const [event, props] of queued.splice(0)) ph.capture(event, props);
  });
}

export function track(event: AnalyticsEvent, props: Record<string, unknown> = {}): void {
  const payload = { event, ms_since_load: Math.round(performance.now() - startedAt), ...props };
  const w = window as unknown as { dataLayer?: unknown[] };
  (w.dataLayer ??= []).push(payload);
  if (posthog) posthog.capture(event, payload);
  else if (posthogKey) queued.push([event, payload]);
  if (import.meta.env.DEV) console.debug('[track]', payload);
}
