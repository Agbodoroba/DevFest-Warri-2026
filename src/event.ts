/**
 * Organizer-controlled event details, used in the app's UI copy and checks.
 *
 * The DP artwork itself comes from Figma — "DevFest Warri / 07 I'm Attending
 * (template 3)" — baked into `public/template/badge@2x.png`. If any of these
 * details change, update the Figma frame and re-export that image too.
 */
export const EVENT = {
  name: 'DevFest Warri',
  year: '2026',
  dateLabel: 'Sat, 17 Oct 2026',
  /** ISO date of the event's last day — after this the generator shows an "event has ended" notice. */
  endsOn: '2026-10-17',
  venue: 'W3W Creative Hub, Effurun',
  address: '50 Effurun/Sapele Road, by the C.U. Ventures Rice Depot, Effurun',
  /** RSVP page on GDG Community. (The badge artwork still prints bit.ly/DevFestWarri2026.) */
  rsvpUrl: 'https://gdg.community.dev/events/details/google-gdg-warri-presents-devfest-warri-2026/',
  rsvpLabel: 'GDG Community event page',
  hashtag: '#DevFestWarri',
  caption: 'I’m attending',
} as const;

export type EventConfig = typeof EVENT;

const REQUIRED: (keyof EventConfig)[] = ['name', 'dateLabel', 'endsOn', 'venue', 'caption'];

/** Returns the names of required fields that are missing, so generation can be blocked. */
export function missingFields(event: EventConfig = EVENT): string[] {
  const missing: string[] = REQUIRED.filter((key) => !String(event[key] ?? '').trim());
  if (event.endsOn && Number.isNaN(Date.parse(event.endsOn))) missing.push('endsOn (invalid date)');
  return missing;
}

export function hasEnded(event: EventConfig = EVENT, now = new Date()): boolean {
  const end = new Date(`${event.endsOn}T23:59:59`);
  return now > end;
}
