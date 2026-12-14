'use client';

import { useState } from 'react';
import { FeedbackStatus, ROADMAP_COLUMNS, STATUS_LABELS } from '@/services/plaa/feedback/feedback.types';

const STATUS_ORDER: FeedbackStatus[] = [...ROADMAP_COLUMNS, 'declined', 'duplicate'];

export default function MoveToMenu({
  currentStatus,
  onMove,
  pending,
  idPrefix,
}: {
  currentStatus: FeedbackStatus;
  onMove: (toStatus: FeedbackStatus, note?: string, duplicateOfId?: string) => void;
  pending?: boolean;
  idPrefix: string;
}) {
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState<FeedbackStatus | null>(null);
  const [note, setNote] = useState('');
  const [duplicateOfId, setDuplicateOfId] = useState('');

  const needsNote = target === 'declined';
  const needsCanonical = target === 'duplicate';
  const canConfirm =
    target !== null && (!needsNote || note.trim().length > 0) && (!needsCanonical || duplicateOfId.trim().length > 0);

  function reset() {
    setOpen(false);
    setTarget(null);
    setNote('');
    setDuplicateOfId('');
  }

  function confirm() {
    if (!target || !canConfirm) return;
    onMove(target, note.trim() || undefined, duplicateOfId.trim() || undefined);
    reset();
  }

  return (
    <div className="fb-moveto">
      <button
        type="button"
        className="fb-btn fb-btn--ghost fb-btn--sm"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((value) => !value)}
        data-testid={`${idPrefix}-moveto`}
        disabled={pending}
      >
        Move to
      </button>

      {open && (
        <div className="fb-moveto__panel" role="group" aria-label="Move this item">
          {STATUS_ORDER.filter((status) => status !== currentStatus).map((status) => (
            <button
              key={status}
              type="button"
              className={`fb-moveto__option ${target === status ? 'fb-moveto__option--active' : ''}`}
              onClick={() => setTarget(status)}
              data-testid={`${idPrefix}-moveto-${status}`}
            >
              {STATUS_LABELS[status]}
            </button>
          ))}

          {needsNote && (
            <label className="fb-moveto__field">
              <span className="fb-label">Public note (required)</span>
              <textarea
                className="fb-textarea"
                rows={2}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                data-testid={`${idPrefix}-moveto-note`}
              />
            </label>
          )}

          {!needsNote && target && (
            <label className="fb-moveto__field">
              <span className="fb-label">Public note (optional)</span>
              <textarea
                className="fb-textarea"
                rows={2}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                data-testid={`${idPrefix}-moveto-note`}
              />
            </label>
          )}

          {needsCanonical && (
            <label className="fb-moveto__field">
              <span className="fb-label">Canonical item id (required)</span>
              <input
                className="fb-input"
                value={duplicateOfId}
                onChange={(event) => setDuplicateOfId(event.target.value)}
                data-testid={`${idPrefix}-moveto-canonical`}
              />
            </label>
          )}

          <div className="fb-moveto__actions">
            <button type="button" className="fb-btn fb-btn--ghost fb-btn--sm" onClick={reset}>
              Cancel
            </button>
            <button
              type="button"
              className="fb-btn fb-btn--primary fb-btn--sm"
              disabled={!canConfirm}
              onClick={confirm}
              data-testid={`${idPrefix}-moveto-confirm`}
            >
              Confirm
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
