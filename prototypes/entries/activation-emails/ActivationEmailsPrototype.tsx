'use client';

import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';

import { Tabs } from '@/components/ui/tabs/Tabs';
import { Tag } from '@/components/ui/Tag';

// The Monday digest's email shell, imported rather than rebuilt — stage, client
// chrome with its subject budget, white card, masthead, section, CTA, footer.
// The application email and the suggested-candidates email wear the same one.
import digest from '../newsfeed/Newsfeed.module.scss';
// The review panel under the card — the same scaffolding the other emails use.
import notes from '../job-board/email/ApplicationEmailPreview.module.scss';

import { EMAIL_STATS, mockMember, mockRecipient, mockTeam, type EmailKey } from './mocks';
import s from './ActivationEmailsPrototype.module.scss';

const FROM_LINE = 'Protocol Labs Network <network@protocol.ai>';
const SUBJECT_BUDGET = 60;

/**
 * T1 and T2: two activation emails for people who acted on a team profile and
 * then went quiet (standup 2026-11-30). Both are ON HOLD for a separate pilot
 * (2026-12-02). Each names the exact team or person the reader picked, and each
 * has one action.
 *
 * Timing switch: the default send is 30 days after the click, so the copy says
 * "Last month". A 3-day delay is a separate T1/T2 test, not the default; its
 * copy says "A few days ago".
 */
type Timing = 'default' | 'test3';

const TAB_NAMES: Record<EmailKey, string> = {
  contact: 'T1 · Clicked Contact on a team',
  member: 'T2 · Clicked a member on a team',
};

export default function ActivationEmailsPrototype() {
  const [email, setEmail] = useState<EmailKey>('contact');
  const [timing, setTiming] = useState<Timing>('default');
  const [hasOfficeHours, setHasOfficeHours] = useState(true);
  // The footer's Unsubscribe stops them at once and opens a confirmation page with the undo.
  const [stopped, setStopped] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const onStop = () => {
    setStopped(true);
    setConfirmOpen(true);
  };

  const when = timing === 'default' ? 'Last month' : 'A few days ago';

  return (
    <div className={s.page}>
      <header className={s.header}>
        <h1 className={s.title}>Activation emails: team profile drop-offs</h1>
        <p className={s.description}>
          On hold for a separate pilot. For people who viewed a team page, clicked Contact or a member, and didn’t
          come back. Each email names the team or person they picked and gives one action.
        </p>
      </header>

      <Tabs
        label="Email to preview"
        variant="primary"
        tabs={[{ name: TAB_NAMES.contact }, { name: TAB_NAMES.member }]}
        activeTab={TAB_NAMES[email]}
        onTabClick={(name) => {
          setEmail(name === TAB_NAMES.member ? 'member' : 'contact');
          setStopped(false);
          setConfirmOpen(false);
        }}
      />

      <div className={s.controls}>
        <Segmented
          label="Send delay"
          value={timing}
          onChange={setTiming}
          options={[
            { value: 'default', label: 'Default (30 days after)' },
            { value: 'test3', label: 'Test (3 days after)' },
          ]}
        />
        {email === 'member' && (
          <Segmented
            label="Office hours"
            value={hasOfficeHours ? 'yes' : 'no'}
            onChange={(v) => setHasOfficeHours(v === 'yes')}
            options={[
              { value: 'yes', label: 'Has office hours' },
              { value: 'no', label: 'None' },
            ]}
          />
        )}
      </div>

      {email === 'contact' ? (
        <TeamContactEmail when={when} onStop={onStop} />
      ) : (
        <TeamMemberEmail when={when} hasOfficeHours={hasOfficeHours} onStop={onStop} />
      )}

      {confirmOpen && <StoppedPage stopped={stopped} onUndo={() => setStopped(false)} />}

      <ReviewNotes email={email} />
    </div>
  );
}

/* ------------------------------------------------------------------------- */

function TeamContactEmail({ when, onStop }: { when: string; onStop: () => void }) {
  const subject = `Still interested in ${mockTeam.name}?`;
  const preview = `You opened their contact options ${when === 'Last month' ? 'last month' : 'a few days ago'}.`;

  return (
    <div className={digest.emailStage}>
      <ClientBar subject={subject} preview={preview} />

      <div className={digest.email}>
        <header className={digest.emailHead}>
          <p className={digest.masthead}>Protocol Labs Network</p>
        </header>

        <section className={digest.emailSection}>
          <p className={s.greeting}>Hi {mockRecipient.firstName},</p>
          {/* The Contact click only opens the contact options; it doesn't prove
              they reached the team. So the email says what they did, and links
              to the team page. No contact details, no intro fallback. */}
          <p className={s.lede}>
            {when} you opened the contact options on {mockTeam.name}’s team page. Their page has what they’re working on
            and who’s on the team.
          </p>

          <a className={s.teamCard} href="#team">
            <span className={s.logo} aria-hidden>
              {mockTeam.initials}
            </span>
            <span className={s.cardText}>
              <span className={s.cardName}>{mockTeam.name}</span>
              <span className={s.cardMeta}>{mockTeam.shortDescription}</span>
            </span>
          </a>

          <a className={digest.emailCta} href="#team">
            Open {mockTeam.name}
          </a>
        </section>

        <EmailFooter onStop={onStop} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------- */

function TeamMemberEmail({
  when,
  hasOfficeHours,
  onStop,
}: {
  when: string;
  hasOfficeHours: boolean;
  onStop: () => void;
}) {
  const m = mockMember;
  const subject = `Still want to connect with ${m.name}?`;
  const preview = hasOfficeHours
    ? `${m.firstName} holds office hours. Book a slot from the profile.`
    : `You opened ${m.firstName}’s profile from the ${m.team} team page.`;

  return (
    <div className={digest.emailStage}>
      <ClientBar subject={subject} preview={preview} />

      <div className={digest.email}>
        <header className={digest.emailHead}>
          <p className={digest.masthead}>Protocol Labs Network</p>
        </header>

        <section className={digest.emailSection}>
          <p className={s.greeting}>Hi {mockRecipient.firstName},</p>
          <p className={s.lede}>
            {when} you opened {m.name}’s profile from the {m.team} team page.
            {hasOfficeHours
              ? ` ${m.firstName} holds office hours, so you can book time directly.`
              : ` ${m.firstName}’s contact details are on the profile once you sign in.`}
          </p>

          {/* A div, not a link: production's Tag renders a <button>, which can't
              sit inside an <a>. The CTA below is the link. */}
          <div className={s.memberCard}>
            <span className={s.memberHead}>
              <img className={s.avatarLg} src={m.avatar} alt="" width={56} height={56} />
              <span className={s.cardText}>
                <span className={s.cardName}>{m.name}</span>
                <span className={s.cardMeta}>
                  {m.role} · {m.team}
                </span>
                <span className={s.cardMeta}>{m.location}</span>
              </span>
            </span>
            <span className={s.bio}>{m.bio}</span>
            <span className={s.tags}>
              {m.skills.map((skill) => (
                <Tag key={skill} value={skill} variant="secondary" />
              ))}
            </span>
          </div>

          {/* One action: Book office hours when the member has them, otherwise View profile. */}
          <a className={digest.emailCta} href={hasOfficeHours ? '#office-hours' : '#member'}>
            {hasOfficeHours ? 'Book office hours' : `View ${m.firstName}’s profile`}
          </a>
        </section>

        <EmailFooter onStop={onStop} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------- */

function ClientBar({ subject, preview }: { subject: string; preview: string }) {
  const overBudget = subject.length > SUBJECT_BUDGET;
  return (
    <div className={digest.clientBar}>
      <div className={digest.clientRow}>
        <span className={digest.clientLabel}>From</span>
        <span className={digest.clientValue}>{FROM_LINE}</span>
      </div>
      <div className={digest.clientRow}>
        <span className={digest.clientLabel}>To</span>
        <span className={digest.clientValue}>{mockRecipient.name}</span>
      </div>
      <div className={digest.clientRow}>
        <span className={digest.clientLabel}>Subject</span>
        <span className={clsx(digest.clientValue, digest.clientSubject)}>
          {subject}
          <span className={clsx(digest.charCount, overBudget && digest.charCountOver)}>
            {subject.length}/{SUBJECT_BUDGET}
          </span>
        </span>
      </div>
      <div className={digest.clientRow}>
        <span className={digest.clientLabel}>Preview</span>
        <span className={digest.clientValue}>{preview}</span>
      </div>
    </div>
  );
}

function EmailFooter({ onStop }: { onStop: () => void }) {
  return (
    <footer className={digest.emailFoot}>
      <p>You received this email because you are a member of the Protocol Labs network.</p>
      {/* Same links as the digest footer: Manage preferences, then Unsubscribe. */}
      <p className={s.footLinks}>
        <a href="#settings">Manage preferences</a>
        <a
          href="#unsubscribe"
          onClick={(e) => {
            e.preventDefault();
            onStop();
          }}
        >
          Unsubscribe
        </a>
      </p>
    </footer>
  );
}

/** Scrolls a frame into view when it opens, so a press in the email footer visibly lands somewhere. */
function useScrollIntoView<T extends HTMLElement>(key: unknown) {
  const ref = useRef<T>(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [key]);
  return ref;
}

/**
 * The page the footer's Unsubscribe opens. One press already stopped them; this page confirms it and offers the undo.
 * No second "Are you sure?" step.
 */
function StoppedPage({ stopped, onUndo }: { stopped: boolean; onUndo: () => void }) {
  const ref = useScrollIntoView<HTMLDivElement>('stopped');

  return (
    <div ref={ref} className={s.landing}>
      <p className={s.landingLabel}>“Unsubscribe” opens this confirmation page</p>
      <div className={s.settingsPage}>
        {stopped ? (
          <>
            <h2 className={s.settingsTitle}>You won’t get these emails anymore</h2>
            <p className={s.lede}>
              We stopped suggested-action emails to {mockRecipient.firstName.toLowerCase()}@example.com. The weekly
              digest and other emails you chose still come as usual.
            </p>
            <div className={s.ctaRow}>
              <button type="button" className={digest.emailCta} onClick={onUndo}>
                Turn them back on
              </button>
              <a className={s.secondaryLink} href="#settings">
                Manage all email preferences
              </a>
            </div>
          </>
        ) : (
          <>
            <h2 className={s.settingsTitle}>These emails are back on</h2>
            <p className={s.lede}>You’ll get suggested-action emails again, at most one every 90 days.</p>
          </>
        )}
      </div>
    </div>
  );
}

function ReviewNotes({ email }: { email: EmailKey }) {
  const st = EMAIL_STATS[email];
  const pct = Math.round((st.gone / st.group) * 100);

  return (
    <div className={notes.notes}>
      <p className={notes.notesTitle}>Status</p>
      <p className={notes.note}>
        <strong>On hold</strong> for a separate pilot (Dec 2). Not part of the first activation wave.
      </p>

      <p className={clsx(notes.notesTitle, s.notesTitleGap)}>Who gets it</p>
      <p className={notes.note}>
        Trigger: <code>{st.event}</code>. The group is everyone who viewed a Teams page Oct 1–31 and {st.action} in that
        window: <strong>{st.group} people</strong>.
      </p>
      <p className={notes.note}>
        Gone = no events at all Oct 31–Nov 30: <strong>{st.gone}</strong> ({pct}%). {st.back} came back and don’t get
        it.
      </p>
      {email === 'contact' && (
        <p className={notes.note}>
          The event fires when someone opens the contact options, so it doesn’t prove they made contact. The email says
          “You opened the contact options” and links to the team page. No contact details and no intro fallback.
        </p>
      )}
      {email === 'member' && (
        <p className={notes.note}>
          One action: Book office hours if the member has them, otherwise View profile. The member isn’t notified.
        </p>
      )}

      <p className={clsx(notes.notesTitle, s.notesTitleGap)}>Send rules (all activation emails)</p>
      <p className={notes.note}>
        One 90-day cap per person across all activation emails. No per-email 30-day or same-week rules.
      </p>
      <p className={notes.note}>Separate rule: not again for 90 days after the person updates their profile.</p>
      <p className={notes.note}>Skip anyone who has come back to LabOS or opted out, checked right before each send.</p>
      <p className={notes.note}>
        Default send: 30 days after the click. A 3-day delay is a separate T1/T2 test, not the default.
      </p>
      <p className={notes.note}>Once per team (T1) or person (T2). Someone in both groups gets T1.</p>

      <p className={clsx(notes.notesTitle, s.notesTitleGap)}>Stopping</p>
      <p className={notes.note}>
        The footer matches the digest: <strong>Manage preferences</strong> opens Email Preferences, and{' '}
        <strong>Unsubscribe</strong> stops all activation emails in one press and opens a confirmation page with “Turn
        them back on”. The weekly digest isn’t affected.
      </p>
      <p className={notes.note}>Query note: Oct 31 sits in both windows. On a rerun, use Oct 1–30 for the group.</p>
    </div>
  );
}

/* ------------------------------------------------------------------------- */

function Segmented<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <div className={s.segmentedGroup}>
      <span className={s.segmentedLabel}>{label}</span>
      <div className={s.segmented} role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={o.value === value}
            className={clsx(s.segment, o.value === value && s.segmentActive)}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
