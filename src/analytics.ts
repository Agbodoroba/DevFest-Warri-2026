/**
 * Funnel events from the PRD's metrics table. Pushes to `window.dataLayer`
 * so GA4 / GTM can pick them up later; logs in development.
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
  | 'invite_link_copied';

const startedAt = performance.now();

export function track(event: AnalyticsEvent, props: Record<string, unknown> = {}): void {
  const payload = { event, ms_since_load: Math.round(performance.now() - startedAt), ...props };
  const w = window as unknown as { dataLayer?: unknown[] };
  (w.dataLayer ??= []).push(payload);
  if (import.meta.env.DEV) console.debug('[track]', payload);
}
