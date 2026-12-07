'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { FeedbackApiError, FeedbackType, TYPE_LABELS } from '@/services/plaa/feedback/feedback.types';
import { stripImageMetadata, validateScreenshotFile } from './screenshot.utils';

const TYPES: FeedbackType[] = ['feature', 'bug', 'improvement'];

const DESCRIPTION_LABEL: Record<FeedbackType, string> = {
  feature: 'Describe the new feature',
  improvement: 'What should change, and where?',
  bug: 'What happened, and what did you expect?',
};

const TITLE_MIN = 5;
const TITLE_MAX = 120;
const DESCRIPTION_MIN = 20;
const DESCRIPTION_MAX = 5000;
const IMPORTANCE_MAX = 2000;
const MAX_SCREENSHOTS = 3;

export interface FeedbackFormValues {
  type: FeedbackType;
  title: string;
  description: string;
  importance?: string;
  link_url?: string;
  source_path?: string;
  screenshots: File[];
}

export interface FeedbackFormEditing {
  type: FeedbackType;
  title: string;
  description: string;
  importance: string | null;
  link_url: string | null;
}

export default function FeedbackForm({
  onClose,
  onSubmit,
  isSubmitting,
  submitError,
  sourcePath,
  editing,
}: {
  editing?: FeedbackFormEditing;
  onClose: () => void;
  onSubmit: (values: FeedbackFormValues) => void;
  isSubmitting: boolean;
  submitError?: unknown;
  sourcePath?: string;
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const typeGroupRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  const initial = {
    title: editing?.title ?? '',
    description: editing?.description ?? '',
    importance: editing?.importance ?? '',
    linkUrl: editing?.link_url ?? '',
  };
  const [type, setType] = useState<FeedbackType>(editing?.type ?? 'feature');
  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description);
  const [importance, setImportance] = useState(initial.importance);
  const [linkUrl, setLinkUrl] = useState(initial.linkUrl);
  const [screenshots, setScreenshots] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);

  const isDirty =
    title !== initial.title ||
    description !== initial.description ||
    importance !== initial.importance ||
    linkUrl !== initial.linkUrl ||
    screenshots.length > 0;

  const errors = {
    title:
      title.trim().length === 0
        ? 'Give your idea a title.'
        : title.trim().length < TITLE_MIN
          ? `Titles are at least ${TITLE_MIN} characters.`
          : null,
    description:
      description.trim().length < DESCRIPTION_MIN
        ? `Add a bit more detail: at least ${DESCRIPTION_MIN} characters.`
        : null,
    link: linkUrl && !linkUrl.startsWith('https://') ? 'Links must start with https://' : null,
  };
  const isValid = !errors.title && !errors.description && !errors.link;

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    (typeGroupRef.current?.querySelector<HTMLElement>('button') ?? titleRef.current)?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      opener?.focus?.();
    };
  }, []);

  function trapFocus(event: KeyboardEvent) {
    const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input, textarea, a[href]',
    );
    if (!focusable?.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function requestClose() {
    if (isDirty) {
      setConfirmingDiscard(true);
      return;
    }
    onClose();
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        requestClose();
      }
      if (event.key === 'Tab') trapFocus(event);
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  });

  async function handleFiles(fileList: FileList | null) {
    if (!fileList?.length) return;
    setFileError(null);

    const incoming = Array.from(fileList);
    if (screenshots.length + incoming.length > MAX_SCREENSHOTS) {
      setFileError(`You can attach up to ${MAX_SCREENSHOTS} screenshots.`);
      return;
    }

    const accepted: File[] = [];
    for (const file of incoming) {
      const problem = validateScreenshotFile(file);
      if (problem) {
        setFileError(problem);
        return;
      }
      const stripped = await stripImageMetadata(file);
      const strippedProblem = validateScreenshotFile(stripped);
      if (strippedProblem) {
        setFileError(strippedProblem);
        return;
      }
      accepted.push(stripped);
    }
    setScreenshots((current) => [...current, ...accepted]);
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setShowErrors(true);
    if (!isValid || isSubmitting) return;
    onSubmit({
      type,
      title: title.trim(),
      description: description.trim(),
      ...(importance.trim() ? { importance: importance.trim() } : {}),
      ...(linkUrl.trim() ? { link_url: linkUrl.trim() } : {}),
      ...(type === 'bug' && sourcePath ? { source_path: sourcePath } : {}),
      screenshots,
    });
  }

  const rateLimited = submitError instanceof FeedbackApiError && submitError.status === 429;
  const refused = submitError instanceof FeedbackApiError && submitError.status === 403 ? submitError.message : null;

  return (
    <div className="fb-modal__backdrop" onMouseDown={requestClose}>
      <div
        className="fb-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        ref={dialogRef}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="fb-modal__head">
          <h2 id={titleId} className="fb-modal__title">
            {editing ? 'Edit your feedback' : 'Give feedback'}
          </h2>
          <button type="button" className="fb-modal__close" onClick={requestClose} aria-label="Close">
            ×
          </button>
        </header>

        <form className="fb-form" onSubmit={handleSubmit} noValidate>
          {!editing && (
            <fieldset className="fb-field">
              <legend className="fb-label">Type</legend>
              <div className="fb-segmented" role="group" aria-label="Feedback type" ref={typeGroupRef}>
                {TYPES.map((option) => (
                  <button
                    key={option}
                    type="button"
                    className={`fb-segmented__btn ${type === option ? 'fb-segmented__btn--active' : ''}`}
                    aria-pressed={type === option}
                    onClick={() => setType(option)}
                  >
                    {TYPE_LABELS[option]}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <label className="fb-field">
            <span className="fb-label">Title</span>
            <input
              ref={titleRef}
              className="fb-input"
              value={title}
              maxLength={TITLE_MAX}
              onChange={(event) => setTitle(event.target.value)}
              aria-invalid={showErrors && Boolean(errors.title)}
              aria-describedby={showErrors && errors.title ? 'fb-title-error' : undefined}
            />
            {showErrors && errors.title && (
              <span className="fb-error" id="fb-title-error" role="alert">
                {errors.title}
              </span>
            )}
          </label>

          <label className="fb-field">
            <span className="fb-label">{DESCRIPTION_LABEL[type]}</span>
            <textarea
              className="fb-textarea"
              rows={5}
              value={description}
              maxLength={DESCRIPTION_MAX}
              onChange={(event) => setDescription(event.target.value)}
              aria-invalid={showErrors && Boolean(errors.description)}
              aria-describedby={
                showErrors && errors.description ? 'fb-privacy-warning fb-desc-error' : 'fb-privacy-warning'
              }
            />
            {showErrors && errors.description && (
              <span className="fb-error" id="fb-desc-error" role="alert">
                {errors.description}
              </span>
            )}
            <span className="fb-note" id="fb-privacy-warning" data-testid="fb-privacy-warning">
              Don&apos;t include personal or private data, yours or anyone else&apos;s. Your feedback is stored against
              your member ID and shared with the PLAA team&apos;s tracking tools.
            </span>
          </label>

          {!editing && (
            <div className="fb-field">
              {/* htmlFor, not a wrapping label: a wrapped file input re-opens the picker on any click in the block. */}
              <label className="fb-label" htmlFor="fb-screenshot-input">
                Screenshot
              </label>
              <input
                id="fb-screenshot-input"
                type="file"
                className="fb-file"
                accept="image/png,image/jpeg,image/webp"
                multiple
                onChange={(event) => {
                  void handleFiles(event.target.files);
                  event.target.value = '';
                }}
                aria-describedby="fb-file-help"
              />
              <span className="fb-help" id="fb-file-help">
                Screenshots go to the PLAA team only.
              </span>
              {screenshots.length > 0 && (
                <ul className="fb-files">
                  {screenshots.map((file, index) => (
                    <li key={`${file.name}-${index}`} className="fb-files__row">
                      <span className="fb-files__name">{file.name}</span>
                      <button
                        type="button"
                        className="fb-files__remove"
                        onClick={() => setScreenshots((current) => current.filter((_, i) => i !== index))}
                        aria-label={`Remove ${file.name}`}
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {fileError && (
                <span className="fb-error" role="alert">
                  {fileError}
                </span>
              )}
            </div>
          )}

          <label className="fb-field">
            <span className="fb-label">Link (optional)</span>
            <input
              className="fb-input"
              value={linkUrl}
              placeholder="https://"
              onChange={(event) => setLinkUrl(event.target.value)}
              aria-invalid={showErrors && Boolean(errors.link)}
            />
            {showErrors && errors.link && (
              <span className="fb-error" role="alert">
                {errors.link}
              </span>
            )}
          </label>

          <label className="fb-field">
            <span className="fb-label">Why is this important? (optional)</span>
            <textarea
              className="fb-textarea"
              rows={3}
              value={importance}
              maxLength={IMPORTANCE_MAX}
              onChange={(event) => setImportance(event.target.value)}
            />
          </label>

          {type === 'bug' && (
            <p className="fb-note" data-testid="fb-bug-privacy-note">
              Bug reports are visible only to you and the PLAA team.
            </p>
          )}

          <p className="fb-guidelines">
            Posts are visible to PLAA members. Screenshots and bug reports are visible only to you and the PLAA team.
          </p>

          {submitError != null && (
            <p className="fb-error fb-error--block" role="alert">
              {rateLimited
                ? "You've hit today's submission limit. Try again tomorrow."
                : (refused ?? 'Something went wrong sending that. Try again.')}
            </p>
          )}

          <div className="fb-modal__actions">
            <button type="button" className="fb-btn fb-btn--ghost" onClick={requestClose}>
              Cancel
            </button>
            <button type="submit" className="fb-btn fb-btn--primary" disabled={isSubmitting}>
              {editing ? (isSubmitting ? 'Saving…' : 'Save') : isSubmitting ? 'Sending…' : 'Submit'}
            </button>
          </div>
        </form>

        {confirmingDiscard && (
          <div className="fb-confirm" role="alertdialog" aria-label="Discard this feedback?">
            <p className="fb-confirm__text">Discard what you&apos;ve written?</p>
            <div className="fb-modal__actions">
              <button type="button" className="fb-btn fb-btn--ghost" onClick={() => setConfirmingDiscard(false)}>
                Keep editing
              </button>
              <button type="button" className="fb-btn fb-btn--primary" onClick={onClose}>
                Discard
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
