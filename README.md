# DevFest Warri DP Generator

Frontend-only landing page with an embedded "I'm attending" badge generator. Attendees add
their name and a photo, position the photo inside the live badge preview, and download or
share a 1080 × 1350 PNG/JPG.
Photos are processed entirely in the browser — nothing is uploaded.

## Run

```bash
npm install
npm run dev      # http://localhost:5201
npm run build    # static site in dist/ — deploy to any static host
```

## Template

The artwork is the Figma frame **DevFest Warri / 07 I'm Attending (template 3)**
(file `sqvoKXzCwyj4YMKaHeaCwg`, node `40:1020`), exported at 2× with the sample photo and
name removed: `public/template/badge@2x.png`.

At render time `src/template.ts` draws, on top of it:
- the attendee photo, clipped to the slot's exact Figma outline, with its 4px border;
- the attendee name in Google Sans Flex Bold, 68px → shrinks, then wraps to two lines, then ellipsises.

Date, venue, hashtag and RSVP link are part of the artwork. To change them, edit the Figma
frame, re-export it at 2× without the photo and name, and replace `badge@2x.png`. If the
photo slot or name position moves, update `SLOT`, `SLOT_PATH` and `NAME` in `src/template.ts`.
`src/event.ts` holds the same details for the app's UI copy and the "event has ended" check.

## Landing page

Layout follows the Figma reference "Dp-Generator / Landing page" (file `IysdGvSjavvFc2yYE8KUF1`,
node `30:66`): Nav → Hero → generator ("Input your details" + live preview) → About → Footer.
Sections live in `src/sections/`; decorative assets (globe dots, brush, bricks, hero texture,
icons) are in `public/landing/`. The DevFest logo there is cropped from the badge artwork.
The About copy is a draft — review it before launch.

## How it fits together

- `src/sections/Generator.tsx` — the embedded generator: form, live preview, Generate, download/share.
- `src/template.ts` — one `drawTemplate()` renders the live preview *and* the export.
- `src/photo.ts` — validation (type, 20 MB limit), EXIF-aware decode, downscale, low-res warning.
- `src/components/TemplateCanvas.tsx` — the crop tool: drag, pinch, scroll-zoom, arrow keys.
- `src/session.ts` — restores an in-progress edit after a refresh (sessionStorage, this tab only).
- `src/analytics.ts` — funnel events pushed to `window.dataLayer` (GA4/GTM-ready).
