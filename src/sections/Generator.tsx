import { useEffect, useMemo, useRef, useState } from 'react';
import { TemplateCanvas } from '../components/TemplateCanvas';
import {
  IconAlert,
  IconArrowOut,
  IconCalendar,
  IconDownload,
  IconImage,
  IconLink,
  IconMove,
  IconPin,
  IconReset,
  IconShare,
} from '../components/Icons';
import { track } from '../analytics';
import { EVENT } from '../event';
import { loadPhoto, MAX_FILE_MB, PhotoError, type LoadedPhoto } from '../photo';
import {
  clampTransform,
  DEFAULT_TRANSFORM,
  HEIGHT,
  MAX_ZOOM,
  MIN_ZOOM,
  renderToBlob,
  WIDTH,
  type PhotoTransform,
} from '../template';

const NAME_MAX = 24;

interface Props {
  ended: boolean;
  toast: (text: string, tone?: 'success' | 'error') => void;
}

const isIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/**
 * The embedded DP generator: details form on the left, live badge preview on
 * the right. The preview *is* the template renderer, so there's no separate
 * "generate" screen — Generate just encodes what's already on screen.
 */
export function Generator({ ended, toast }: Props) {
  const [photo, setPhoto] = useState<LoadedPhoto | null>(null);
  const [fileName, setFileName] = useState('');
  const [transform, setTransform] = useState<PhotoTransform>(DEFAULT_TRANSFORM);
  const [name, setName] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [touched, setTouched] = useState(false);
  const [lowResDismissed, setLowResDismissed] = useState(false);
  const [nameError, setNameError] = useState(false);
  const [photoMissing, setPhotoMissing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);
  const [busy, setBusy] = useState<null | 'share' | 'png' | 'jpg'>(null);
  const [downloadFailed, setDownloadFailed] = useState(false);
  const [copied, setCopied] = useState(false);

  const fileInput = useRef<HTMLInputElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  // Fires once per visit, the first time both a photo and a name are in place.
  const editorReadySent = useRef(false);
  const hasName = name.trim() !== '';
  useEffect(() => {
    if (!photo || !hasName || editorReadySent.current) return;
    editorReadySent.current = true;
    track('editor_ready');
  }, [photo, hasName]);

  // Any edit makes a previous export stale.
  useEffect(() => {
    setResult((prev) => {
      if (prev) URL.revokeObjectURL(prev.url);
      return null;
    });
    setGenerateError(null);
  }, [photo, transform, name]);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    setLoading(true);
    track('upload_start', { type: file.type, kb: Math.round(file.size / 1024) });
    try {
      const p = await loadPhoto(file);
      setPhoto(p);
      setFileName(file.name);
      setTransform(DEFAULT_TRANSFORM);
      setLowResDismissed(false);
      setPhotoMissing(false);
      setTouched(false);
      track('upload_success', { w: p.width, h: p.height, lowRes: p.lowRes });
    } catch (err) {
      setUploadError(err instanceof PhotoError ? err.message : 'Something went wrong opening that photo. Please try another.');
      track('upload_error', { reason: String(err) });
    } finally {
      setLoading(false);
    }
  };

  const removePhoto = () => {
    setPhoto(null);
    setFileName('');
    setTransform(DEFAULT_TRANSFORM);
  };

  const generate = async () => {
    const missingName = !name.trim();
    setNameError(missingName);
    setPhotoMissing(!photo);
    if (missingName) {
      nameInput.current?.focus();
      return;
    }
    if (!photo) {
      fileInput.current?.focus();
      return;
    }
    setGenerating(true);
    setGenerateError(null);
    try {
      const blob = await renderToBlob(photo, transform, name, 'image/png');
      setResult({ blob, url: URL.createObjectURL(blob) });
      toast('Your DP is ready');
      track('generate_success', { kb: Math.round(blob.size / 1024) });
      requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
    } catch (err) {
      setGenerateError(err instanceof Error ? err.message : 'We couldn’t create your DP.');
      track('generate_error', { reason: String(err) });
    } finally {
      setGenerating(false);
    }
  };

  const fileBase = `${EVENT.name}-${EVENT.year}-attending`.toLowerCase().replace(/\s+/g, '-');
  const shareFile = useMemo(
    () => (result ? new File([result.blob], `${fileBase}.png`, { type: 'image/png' }) : null),
    [result, fileBase],
  );
  const canShareFile = useMemo(() => {
    try {
      return Boolean(shareFile && typeof navigator.canShare === 'function' && navigator.canShare({ files: [shareFile] }));
    } catch {
      return false;
    }
  }, [shareFile]);

  const share = async () => {
    if (!shareFile) return;
    setBusy('share');
    track('share_intent', { method: 'native' });
    try {
      await navigator.share({
        files: [shareFile],
        text: `I’m attending ${EVENT.name} ${EVENT.year} on ${EVENT.dateLabel}! RSVP: ${EVENT.rsvpUrl} ${EVENT.hashtag}`,
      });
    } catch (err) {
      // AbortError = user closed the share sheet; not a failure.
      if ((err as DOMException)?.name !== 'AbortError') toast('Sharing didn’t work. Download the image instead.', 'error');
    } finally {
      setBusy(null);
    }
  };

  const download = async (kind: 'png' | 'jpg') => {
    if (!result || !photo) return;
    setBusy(kind);
    setDownloadFailed(false);
    try {
      const blob = kind === 'png' ? result.blob : await renderToBlob(photo, transform, name, 'image/jpeg');
      const url = kind === 'png' ? result.url : URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${fileBase}.${kind}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      if (kind === 'jpg') setTimeout(() => URL.revokeObjectURL(url), 10_000);
      toast(isIOS() ? 'Saved to Downloads. Open it in Files to add it to Photos.' : 'Saved to your downloads');
      track('download', { kind });
    } catch {
      setDownloadFailed(true);
      track('download_error', { kind });
    } finally {
      setBusy(null);
    }
  };

  const copyLink = async () => {
    const link = `${location.origin}${location.pathname}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      toast('Link copied. Send it to your friends!');
      track('invite_link_copied');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast(`Copy this link: ${link}`);
    }
  };

  const setZoom = (zoom: number) => photo && setTransform(clampTransform({ ...transform, zoom }, photo));
  const thumb = useMemo(() => photo?.source.toDataURL('image/jpeg', 0.6), [photo]);
  const ready = Boolean(photo && name.trim());

  // After the event: a recap rather than a dead end (status pill, recap row,
  // one way forward), with the badge artwork tagged "Past event".
  if (ended) {
    return (
      <section className="generator ended" id="generator" aria-labelledby="gen-title">
        <div className="ended-grid">
          <div className="ended-copy">
            <span className="status-pill">
              <span className="status-dot" aria-hidden />
              Event ended
            </span>
            <h2 id="gen-title" className="ended-title">
              That’s a wrap on {EVENT.name} {EVENT.year}
            </h2>
            <p className="ended-lede">
              Thank you to everyone who came, shared a badge and made it a day to remember. The DP generator is now closed.
            </p>

            <dl className="ended-recap">
              <div>
                <dt>
                  <IconCalendar /> Date
                </dt>
                <dd>{EVENT.dateLabel}</dd>
              </div>
              <div>
                <dt>
                  <IconPin /> Venue
                </dt>
                <dd>{EVENT.venue}</dd>
              </div>
            </dl>

            <a
              className="btn ended-cta"
              href={EVENT.rsvpUrl}
              target="_blank"
              rel="noreferrer"
              onClick={() => track('ended_event_page_click')}
            >
              View the event page <IconArrowOut />
            </a>
            <p className="ended-note">
              Already made your badge? Keep sharing it with <strong>{EVENT.hashtag}</strong>.
            </p>
          </div>

          <figure className="ended-art">
            <div className="ended-badge">
              <TemplateCanvas photo={null} transform={DEFAULT_TRANSFORM} name="Thank you" label={`${EVENT.name} ${EVENT.year} attendee badge reading “Thank you”`} />
              <span className="past-tag">Past event</span>
            </div>
          </figure>
        </div>
      </section>
    );
  }

  return (
    <section className="generator" id="generator" aria-labelledby="gen-title">
      <div className="gen-grid">
        <div className="gen-form">
          <h2 id="gen-title" className="gen-heading">
            Input your details
          </h2>

          <div className="field">
            <div className="field-head">
              <label htmlFor="attendee-name">Full name</label>
              <small>
                <img src="/landing/info.svg" alt="" width={15} height={16} /> First name, how you want it
              </small>
            </div>
            <input
              ref={nameInput}
              id="attendee-name"
              className={`text-input ${nameError ? 'invalid' : ''}`}
              type="text"
              value={name}
              maxLength={NAME_MAX}
              autoComplete="given-name"
              autoCapitalize="words"
              enterKeyHint="done"
              placeholder="Your name"
              aria-invalid={nameError}
              aria-describedby={nameError ? 'name-error' : undefined}
              onChange={(e) => {
                setName(e.target.value);
                if (e.target.value.trim()) setNameError(false);
              }}
              onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            />
            {nameError && (
              <p id="name-error" className="field-error">
                Add your name. It appears on your badge under “Attendee”.
              </p>
            )}
          </div>

          <div className="field">
            <div className="field-head">
              <span className="label" id="upload-label">
                Upload image
              </span>
              <small>
                <img src="/landing/info.svg" alt="" width={15} height={16} /> A clear, front-facing photo works best
              </small>
            </div>

            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              className="visually-hidden"
              aria-labelledby="upload-label"
              tabIndex={-1}
              onChange={(e) => {
                void handleFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />

            {!photo ? (
              <div className="dropzone-card">
                <button
                  type="button"
                  className={`dropzone ${dragging ? 'dragging' : ''} ${photoMissing ? 'invalid' : ''}`}
                  onClick={() => fileInput.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    void handleFile(e.dataTransfer.files[0]);
                  }}
                  disabled={loading}
                  aria-describedby="upload-hint"
                >
                  {loading ? <span className="spinner dark lg" aria-hidden /> : <img src="/landing/upload.svg" alt="" width={64} height={64} />}
                  <span className="dropzone-text">
                    {loading ? (
                      'Opening photo…'
                    ) : (
                      <>
                        <span className="desktop-only">Drag and drop to upload or </span>
                        <span className="mobile-only">Tap to choose a photo or </span>
                        <span className="browse">browse</span>
                      </>
                    )}
                  </span>
                  <span id="upload-hint" className="dropzone-hint">
                    JPG, PNG or WebP · up to {MAX_FILE_MB} MB
                  </span>
                </button>
              </div>
            ) : (
              <div className="photo-card">
                <div className="photo-row">
                  <img className="photo-thumb" src={thumb} alt="" />
                  <div className="photo-meta">
                    <strong>{fileName || 'Your photo'}</strong>
                    <span>Drag the photo in the preview to position it</span>
                  </div>
                  <div className="photo-actions">
                    <button type="button" className="btn secondary sm" onClick={() => fileInput.current?.click()} disabled={loading}>
                      {loading ? <span className="spinner dark" aria-hidden /> : <IconImage />} Replace
                    </button>
                    <button type="button" className="link muted-link" onClick={removePhoto}>
                      Remove
                    </button>
                  </div>
                </div>

                <div className="zoom-row">
                  <label htmlFor="zoom" className="zoom-label">
                    Zoom
                  </label>
                  <button type="button" className="icon-btn" aria-label="Zoom out" onClick={() => setZoom(transform.zoom / 1.15)} disabled={transform.zoom <= MIN_ZOOM}>
                    −
                  </button>
                  <input
                    id="zoom"
                    type="range"
                    min={MIN_ZOOM}
                    max={MAX_ZOOM}
                    step={0.01}
                    value={transform.zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    style={{ '--fill': `${((transform.zoom - MIN_ZOOM) / (MAX_ZOOM - MIN_ZOOM)) * 100}%` } as React.CSSProperties}
                  />
                  <button type="button" className="icon-btn" aria-label="Zoom in" onClick={() => setZoom(transform.zoom * 1.15)} disabled={transform.zoom >= MAX_ZOOM}>
                    +
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label="Reset photo position"
                    title="Reset position"
                    onClick={() => setTransform(DEFAULT_TRANSFORM)}
                    disabled={transform.zoom === 1 && transform.x === 0 && transform.y === 0}
                  >
                    <IconReset />
                  </button>
                </div>

                {photo.lowRes && !lowResDismissed && (
                  <div className="warning" role="status">
                    <IconAlert />
                    <div>
                      <p>
                        <strong>This photo is small</strong>, so your DP may look blurry.
                      </p>
                      <div className="warning-actions">
                        <button type="button" className="link" onClick={() => fileInput.current?.click()}>
                          Choose another photo
                        </button>
                        <button type="button" className="link muted-link" onClick={() => setLowResDismissed(true)}>
                          Use this one
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {photoMissing && !photo && <p className="field-error">Add a photo to put on your badge.</p>}
            {uploadError && (
              <div className="inline-error" role="alert">
                <IconAlert />
                <div>
                  <p>{uploadError}</p>
                  <button type="button" className="link" onClick={() => fileInput.current?.click()}>
                    Choose another photo
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="gen-preview">
          <div className="preview-card">
            <TemplateCanvas
              className="preview-canvas"
              photo={photo}
              transform={transform}
              name={name}
              onChange={setTransform}
              onInteract={() => setTouched(true)}
              label={
                photo
                  ? 'Live preview of your badge. Drag to move your photo, pinch or scroll to zoom, or use the arrow keys.'
                  : 'Live preview of your badge. Add your name and a photo to fill it in.'
              }
            />
            {photo && (
              <div className={`gesture-hint ${touched ? 'hidden' : ''}`} aria-hidden>
                <IconMove /> Drag to move · pinch or scroll to zoom
              </div>
            )}
            {!photo && <span className="preview-tag">Live preview</span>}
          </div>
          <div className="whatsapp-row">
            <span className="avatar-crop">
              <TemplateCanvas photo={photo} transform={transform} name={name} label="WhatsApp profile picture preview" />
            </span>
            <p>
              <strong>As a WhatsApp DP</strong>
              <span>WhatsApp crops to the centre square</span>
            </p>
          </div>
        </div>

        <div className="gen-actions">
          <button type="button" className={`btn generate ${ready ? '' : 'not-ready'}`} onClick={generate} disabled={generating} aria-describedby="generate-note">
            {generating && <span className="spinner" aria-hidden />}
            {generating ? 'Generating…' : 'Generate'}
          </button>
          <p id="generate-note" className="generate-note">
            Your photo stays on your device. This is a picture to share, not a ticket. RSVP on the{' '}
            <a href={EVENT.rsvpUrl} target="_blank" rel="noreferrer">
              {EVENT.rsvpLabel}
            </a>
            .
          </p>

          {generateError && (
            <div className="inline-error" role="alert">
              <IconAlert />
              <div>
                <p>{generateError} Your photo and details are kept, so you can try again.</p>
                <button type="button" className="link" onClick={generate}>
                  Try again
                </button>
              </div>
            </div>
          )}

          {result && (
            <div className="gen-result" ref={resultRef}>
              <h3>Your DP is ready 🎉</h3>
              <p className="muted">
                Save it, then post it or set it as your profile picture. Nothing is shared until you choose to share it.
              </p>
              <div className="result-buttons">
                {canShareFile && (
                  <button type="button" className="btn primary lg" onClick={share} disabled={busy !== null}>
                    {busy === 'share' ? <span className="spinner" aria-hidden /> : <IconShare />} Share
                  </button>
                )}
                <button
                  type="button"
                  className={`btn lg ${canShareFile ? 'secondary' : 'primary'}`}
                  onClick={() => download('png')}
                  disabled={busy !== null}
                >
                  {busy === 'png' ? <span className="spinner dark" aria-hidden /> : <IconDownload />} Download image
                </button>
              </div>
              <p className="hint">
                PNG, {WIDTH}×{HEIGHT}.{' '}
                <button type="button" className="link" onClick={() => download('jpg')} disabled={busy !== null}>
                  Need a smaller file? Download JPG
                </button>
                {isIOS() && ' On iPhone, open the download in Files and tap Share → Save Image.'}
              </p>

              {downloadFailed && (
                <div className="inline-error" role="alert">
                  <IconAlert />
                  <div>
                    <p>The download didn’t start. Try again, or download a JPG instead.</p>
                    <div className="warning-actions">
                      <button type="button" className="link" onClick={() => download('png')}>
                        Try again
                      </button>
                      <button type="button" className="link" onClick={() => download('jpg')}>
                        Download JPG
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="invite-row">
                <p>
                  <strong>You’re in! Now bring a friend.</strong>
                  <span>Send them this page so they can make their own badge.</span>
                </p>
                <button type="button" className="btn secondary sm" onClick={copyLink}>
                  <IconLink /> {copied ? 'Copied' : 'Copy link'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
