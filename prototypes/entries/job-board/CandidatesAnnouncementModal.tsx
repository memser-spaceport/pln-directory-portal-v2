'use client';

import clsx from 'clsx';

import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { CloseIcon } from '@/components/icons';

// The same chrome as Reach out (`ReachOutModal`): Demo Day's card, close
// button, title and description, so the two dialogs of this feature match.
import rc from '@/components/page/demo-day/ActiveView/components/TeamsList/components/ReferCompanyModal/ReferCompanyModal.module.scss';

import { CANDIDATE_POOL } from './candidatePool';
import s from './CandidatesAnnouncementModal.module.scss';

/** The three people the picture shows: the pool's own first rows. */
const PREVIEW = CANDIDATE_POOL.slice(0, 3);

/**
 * One ✦ line per row, word for word from the C1b launch email (Figma
 * "Email templates", node 13635:976), so the modal and the email show the same
 * picture. Shorter than the board's `AiBrief`, because the band shows three rows.
 */
const PREVIEW_LINES: Record<string, string> = {
  'pool-lena-hoffmann': 'Go payments backends at N26; built a libp2p peer-sync side project.',
  'pool-arjun-mehta': '14 public audits, two critical bridge bugs; shipped a gas fix to FEVM.',
  'pool-maria-gonzalez': 'Ran Typeform’s 180-component design system; researches developer users.',
};

/**
 * **One-time announcement of the Candidates page** (2026-12-18), shown on the
 * board to a lead of a portfolio team, the people who can open the pool. It
 * goes with the launch email and says the same thing.
 *
 * Shape from Mobbin's "what's new" modals (Semrush Content Toolkit, Relume,
 * Manus Skills): a picture on top, a small New label, a title, one paragraph
 * and one main press. The picture here is not an illustration but a peek at
 * the pool itself (three rows as they appear on the page), because the lead's
 * question is "who are these people?", and the rows answer it.
 *
 * Closing it in any way (Not now, ✕, Esc, backdrop) counts as seen: it never
 * comes back. Opening Candidates from anywhere also counts.
 */
export function CandidatesAnnouncementModal({
  isOpen,
  onClose,
  onBrowse,
}: {
  isOpen: boolean;
  onClose: () => void;
  onBrowse: () => void;
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} lockScroll inertBackground ariaLabelledBy="candidates-announcement-title">
      <div className={clsx(rc.modal, s.card)}>
        <button type="button" className={clsx(rc.closeButton, s.close)} onClick={onClose} aria-label="Close">
          <CloseIcon />
        </button>

        <div className={s.preview} aria-hidden="true">
          <ul className={s.rows}>
            {PREVIEW.map((c) => (
              <li key={c.id} className={s.row}>
                <img className={s.avatar} src={c.avatar} alt="" width={32} height={32} />
                <span className={s.who}>
                  <span className={s.name}>{c.name}</span>
                  <span className={s.meta}>
                    {c.title} · {c.location}
                  </span>
                  {PREVIEW_LINES[c.id] && (
                    <span className={s.line}>
                      <span className={s.spark}>✦</span>
                      <span>{PREVIEW_LINES[c.id]}</span>
                    </span>
                  )}
                </span>
                {c.cv && <Badge className={s.cv}>CV</Badge>}
              </li>
            ))}
          </ul>
        </div>

        <div className={s.body}>
          <Badge variant="brand" className={s.badge}>
            New
          </Badge>
          <h2 id="candidates-announcement-title" className={rc.title}>
            Find candidates for your roles
          </h2>
          {/* The two-bullet version picked at the 2026-12-28 standup. */}
          <p className={rc.desc}>
            Meet the <strong className={s.strong}>Candidates page</strong>.
          </p>
          <ul className={s.points}>
            <li>The page shows job seekers from outside the PL network.</li>
            <li>Each person created a job profile and is open to messages from network teams.</li>
          </ul>
          <p className={rc.desc}>Filter by role, read CVs, and send a short message.</p>
          <p className={s.note}>Only founders, team admins and recruiters can open this page.</p>
        </div>

        <div className={clsx(rc.actions, s.actions)}>
          <Button style="border" variant="primary" className={s.action} onClick={onClose}>
            Not now
          </Button>
          <Button style="fill" variant="primary" className={s.action} onClick={onBrowse}>
            Browse candidates
          </Button>
        </div>
      </div>
    </Modal>
  );
}
