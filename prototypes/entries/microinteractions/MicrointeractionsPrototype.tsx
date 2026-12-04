'use client';

/*
 * Reuse map
 * - Tabs (1): `@/components/common/Tabs`, imported as is. It already slides its
 *   indicator (200ms). The "Snaps" column is the same component with the
 *   transition turned off, standing in for `components/ui/tabs.tsx` and the
 *   hand-rolled tab rows that swap a border.
 * - Text swap (2): `@/components/common/Button` (border neutral) for Copy link;
 *   `FollowButton.module.scss` classes for Follow, so "today" is the real
 *   `FollowButton` compact and "proposed" is the same chrome with a swap.
 * - Chevron morph (3): the Home "See all …" link, `TeamGroupCard.module.scss`
 *   `.expander`, as Home's Roles, Events and News sections use it.
 * - Hold to confirm (4): today is the real `news-shared/NewsPostMenu` plus the
 *   production `ConfirmDialog`, as the team-profile prototype wires them.
 *   Proposed is the same menu chrome with one row changed (`parts.tsx`).
 */

import clsx from 'clsx';
import { useState } from 'react';

import { Button } from '@/components/common/Button';
import { Tabs } from '@/components/common/Tabs';
import { ConfirmDialog } from '@/components/core/ConfirmDialog/ConfirmDialog';
import jobsCss from '@/components/page/jobs/TeamGroupCard/TeamGroupCard.module.scss';
import { FollowButton } from '@/components/ui/FollowButton/FollowButton';
import fb from '@/components/ui/FollowButton/FollowButton.module.scss';

import { NewsPostMenu } from '../news-shared/NewsPostMenu';

import { eventTabs, eventViewTabs, feedbackTabs, mockTeamPost, seeAllLinks } from './mocks';
import { ArrowMorph, HOLD_MS, HoldToRemoveMenu, TextSwap } from './parts';
import s from './MicrointeractionsPrototype.module.scss';

export default function MicrointeractionsPrototype() {
  const [slow, setSlow] = useState(false);

  return (
    <div className={clsx(s.root, slow && s.slow)}>
      <header className={s.header}>
        <p className={s.eyebrow}>Cross-product · Design system</p>
        <h1 className={s.title}>Microinteractions</h1>
        <p className={s.lede}>
          Four small motions from{' '}
          <a href="https://microinteractions.dev/" target="_blank" rel="noreferrer">
            microinteractions.dev
          </a>
          , each shown on the real component it would ship on. Left is how it behaves today, right is the proposal.
        </p>
        <label className={s.slowToggle}>
          <input type="checkbox" checked={slow} onChange={(e) => setSlow(e.target.checked)} />
          Slow motion (×4) for review
        </label>
      </header>

      <TabsSection />
      <TextSwapSection />
      <ChevronSection />
      <HoldSection />
    </div>
  );
}

/* ------------------------------------------------------------------------- */

function Section({
  n,
  title,
  where,
  children,
  notes,
}: {
  n: number;
  title: string;
  where: string;
  children: React.ReactNode;
  notes: React.ReactNode;
}) {
  return (
    <section className={s.section} aria-labelledby={`mi-${n}`}>
      <div className={s.sectionHead}>
        <span className={s.num}>{n}</span>
        <div>
          <h2 id={`mi-${n}`} className={s.sectionTitle}>
            {title}
          </h2>
          <p className={s.where}>{where}</p>
        </div>
      </div>
      <div className={s.compare}>{children}</div>
      <div className={s.notes}>{notes}</div>
    </section>
  );
}

function Column({ label, tone, children }: { label: string; tone: 'today' | 'proposed'; children: React.ReactNode }) {
  return (
    <div className={s.column}>
      <span className={clsx(s.columnLabel, tone === 'proposed' && s.columnLabelProposed)}>{label}</span>
      <div className={s.stage}>{children}</div>
    </div>
  );
}

/* 1 · Tab indicator ------------------------------------------------------- */

function TabRows({ snap }: { snap: boolean }) {
  const [when, setWhen] = useState('upcoming');
  const [view, setView] = useState('list');
  const [fbTab, setFbTab] = useState('received');
  const indicator = snap ? s.noSlide : s.slide;
  return (
    <div className={s.tabStack}>
      <Tabs tabs={eventTabs} value={when} onValueChange={setWhen} classes={{ indicator }} />
      <Tabs tabs={feedbackTabs} value={fbTab} onValueChange={setFbTab} classes={{ indicator }} />
      <div className={s.pillWrap}>
        <Tabs variant="pill" tabs={eventViewTabs} value={view} onValueChange={setView} classes={{ indicator }} />
      </div>
    </div>
  );
}

function TabsSection() {
  return (
    <Section
      n={1}
      title="Tab indicator slides"
      where="Events Upcoming | Past and List | Calendar | Map · AI Apps feedback Received | Given · Agent drawer tabs · settings"
      notes={
        <>
          <p>
            <strong>Nothing new to build.</strong> <code>components/common/Tabs</code> already slides its indicator
            (200ms) and ships on Forum categories, Team news, Demo Day and member forum activity. The work is moving the
            tab rows that still swap a border (<code>components/ui/tabs.tsx</code> and hand-rolled rows) onto it.
          </p>
          <p>
            One gap to fix in production while doing it: the indicator ignores <code>prefers-reduced-motion</code>. With
            it set, the line should move instantly.
          </p>
        </>
      }
    >
      <Column label="Snaps" tone="today">
        <TabRows snap />
      </Column>
      <Column label="Slides" tone="proposed">
        <TabRows snap={false} />
      </Column>
    </Section>
  );
}

/* 2 · Text swap ----------------------------------------------------------- */

const CopyIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
    <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
  </svg>
);
const CheckIcon = ({ size = 16 }: { size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <polyline points="20 6 9 17 4 12" />
  </svg>
);
const PlusIcon = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
    <path d="M7 1.5v11M1.5 7h11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);
const BookmarkIcon = ({ filled }: { filled: boolean }) => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill={filled ? 'currentColor' : 'none'}
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
  </svg>
);

/** A label that flips back on its own after a moment, like CopyButton's 1.5s. */
function useFlash(ms = 1500) {
  const [on, setOn] = useState(false);
  return [
    on,
    () => {
      if (on) return;
      setOn(true);
      window.setTimeout(() => setOn(false), ms);
    },
  ] as const;
}

function CopyToday() {
  const [copied, flash] = useFlash();
  return (
    <Button style="border" variant="neutral" size="s" className={s.iconBtn} onClick={flash}>
      {copied ? <CheckIcon /> : <CopyIcon />}
      {copied ? 'Copied' : 'Copy link'}
    </Button>
  );
}

function CopyProposed() {
  const [copied, flash] = useFlash();
  return (
    <>
      <Button style="border" variant="neutral" size="s" className={s.iconBtn} onClick={flash}>
        <TextSwap
          active={copied ? 'done' : 'rest'}
          items={[
            { key: 'rest', node: <CopyIcon /> },
            { key: 'done', node: <CheckIcon /> },
          ]}
        />
        <TextSwap
          active={copied ? 'done' : 'rest'}
          items={[
            { key: 'rest', node: 'Copy link' },
            { key: 'done', node: 'Copied' },
          ]}
        />
      </Button>
      <span className={s.srOnly} aria-live="polite">
        {copied ? 'Link copied' : ''}
      </span>
    </>
  );
}

function FollowToday() {
  const [following, setFollowing] = useState(false);
  return (
    <FollowButton
      size="compact"
      name="Filecoin Foundation"
      following={following}
      onClick={() => setFollowing((f) => !f)}
    />
  );
}

/**
 * Same chrome as FollowButton compact. Hovering "Following" offers "Unfollow",
 * but only after the pointer has left once: right after following, the label
 * should confirm, not immediately offer to undo.
 */
function FollowProposed() {
  const [following, setFollowing] = useState(false);
  const [hover, setHover] = useState(false);
  const [armed, setArmed] = useState(false);
  const label = !following ? 'follow' : hover && armed ? 'unfollow' : 'following';
  return (
    <button
      type="button"
      className={clsx(fb.compactBtn, following && fb.compactFollowing)}
      aria-label={following ? 'Following Filecoin Foundation' : 'Follow Filecoin Foundation'}
      aria-pressed={following}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => {
        setHover(false);
        setArmed(true);
      }}
      onClick={() => {
        setFollowing((f) => !f);
        setArmed(false);
      }}
    >
      {following ? <CheckIcon size={14} /> : <PlusIcon />}
      <TextSwap
        align="start"
        active={label}
        items={[
          { key: 'follow', node: 'Follow' },
          { key: 'following', node: 'Following' },
          { key: 'unfollow', node: 'Unfollow' },
        ]}
      />
    </button>
  );
}

function InterestedToday() {
  const [on, setOn] = useState(false);
  return (
    <Button
      style={on ? 'border' : 'fill'}
      variant={on ? 'neutral' : 'primary'}
      size="s"
      className={s.iconBtn}
      onClick={() => setOn((v) => !v)}
    >
      {on && <CheckIcon />}
      {on ? 'Interested' : 'I’m interested'}
    </Button>
  );
}

function InterestedProposed() {
  const [on, setOn] = useState(false);
  return (
    <Button
      style={on ? 'border' : 'fill'}
      variant={on ? 'neutral' : 'primary'}
      size="s"
      className={s.iconBtn}
      aria-pressed={on}
      onClick={() => setOn((v) => !v)}
    >
      <TextSwap
        active={on ? 'on' : 'off'}
        items={[
          { key: 'off', node: 'I’m interested' },
          {
            key: 'on',
            node: (
              <span className={s.inline}>
                <CheckIcon /> Interested
              </span>
            ),
          },
        ]}
      />
    </Button>
  );
}

function SaveToday() {
  const [on, setOn] = useState(false);
  return (
    <button type="button" className={clsx(fb.compactBtn, on && fb.compactFollowing)} onClick={() => setOn((v) => !v)}>
      <BookmarkIcon filled={on} />
      {on ? 'Saved' : 'Save'}
    </button>
  );
}

function SaveProposed() {
  const [on, setOn] = useState(false);
  return (
    <button
      type="button"
      aria-pressed={on}
      className={clsx(fb.compactBtn, on && fb.compactFollowing)}
      onClick={() => setOn((v) => !v)}
    >
      <BookmarkIcon filled={on} />
      <TextSwap
        align="start"
        active={on ? 'on' : 'off'}
        items={[
          { key: 'off', node: 'Save' },
          { key: 'on', node: 'Saved' },
        ]}
      />
    </button>
  );
}

function SwapRows({ today }: { today: boolean }) {
  const rows: [string, React.ReactNode][] = today
    ? [
        ['Digest · Copy link', <CopyToday key="c" />],
        ['Team / topic · Follow', <FollowToday key="f" />],
        ['Job · I’m interested', <InterestedToday key="i" />],
        ['Job or news · Save', <SaveToday key="s" />],
      ]
    : [
        ['Digest · Copy link', <CopyProposed key="c" />],
        ['Team / topic · Follow', <FollowProposed key="f" />],
        ['Job · I’m interested', <InterestedProposed key="i" />],
        ['Job or news · Save', <SaveProposed key="s" />],
      ];
  return (
    <div className={s.swapRows}>
      {rows.map(([label, node]) => (
        <div key={label} className={s.swapRow}>
          <span className={s.rowLabel}>{label}</span>
          {/* A neighbour on the right makes the width jump visible. */}
          <span className={s.rowControl}>
            {node}
            <span className={s.neighbour}>· 3 days ago</span>
          </span>
        </div>
      ))}
    </div>
  );
}

function TextSwapSection() {
  return (
    <Section
      n={2}
      title="Label swaps without the button changing width"
      where="Digest Copy link · Follow on teams, members and topics · I’m interested on jobs · Save on jobs and news"
      notes={
        <>
          <p>
            Click each control in both columns and watch the grey text beside it. Today the button resizes and pushes
            its neighbour. Proposed: every label shares one grid cell, so the button is always as wide as its longest
            label, and the new label slides in (220ms).
          </p>
          <p>
            Follow also offers <strong>Unfollow</strong> on hover, but only after the pointer has left once, so the
            press that follows doesn’t instantly offer to undo itself. With reduced motion the labels cross-fade instead
            of sliding. Copy link announces “Link copied” to screen readers.
          </p>
        </>
      }
    >
      <Column label="Resizes" tone="today">
        <SwapRows today />
      </Column>
      <Column label="Width locked" tone="proposed">
        <SwapRows today={false} />
      </Column>
    </Section>
  );
}

/* 3 · Chevron morph ------------------------------------------------------- */

function ChevronSection() {
  return (
    <Section
      n={3}
      title="› becomes → on hover"
      where="Home “See all …” under Jobs, Events and News · “View job” and other links that leave the page"
      notes={
        <p>
          Hover or tab to each link. Today the cue is an underline. Proposed: a chevron sits after the label at rest and
          its shaft draws in on hover or focus (190ms), so the link says “this goes somewhere” before you press it. It
          replaces the underline rather than adding to it: one cue is enough. Use it only on links that navigate away,
          not on buttons that open something in place.
        </p>
      }
    >
      <Column label="Underline" tone="today">
        <div className={s.linkStack}>
          {seeAllLinks.map((l) => (
            <a key={l.href} href={l.href} className={jobsCss.expander} onClick={(e) => e.preventDefault()}>
              {l.label}
            </a>
          ))}
        </div>
      </Column>
      <Column label="Chevron morph" tone="proposed">
        <div className={s.linkStack}>
          {seeAllLinks.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className={clsx(jobsCss.expander, s.morphLink)}
              onClick={(e) => e.preventDefault()}
            >
              {l.label}
              <ArrowMorph />
            </a>
          ))}
        </div>
      </Column>
    </Section>
  );
}

/* 4 · Hold to confirm ----------------------------------------------------- */

function PostCard({ removed, onUndo, menuNode }: { removed: boolean; onUndo: () => void; menuNode: React.ReactNode }) {
  if (removed) {
    return (
      <div className={clsx(s.postCard, s.postRemoved)}>
        <span>Post removed.</span>
        <button type="button" className={s.undo} onClick={onUndo}>
          Bring it back
        </button>
      </div>
    );
  }
  return (
    <div className={s.postCard}>
      <div className={s.postBody}>
        <p className={s.postTitle}>{mockTeamPost.title}</p>
        <p className={s.postMeta}>
          {mockTeamPost.teamName} · {mockTeamPost.postedAt}
        </p>
      </div>
      {menuNode}
    </div>
  );
}

function HoldToday() {
  const [confirming, setConfirming] = useState(false);
  const [removed, setRemoved] = useState(false);
  return (
    <>
      <PostCard
        removed={removed}
        onUndo={() => setRemoved(false)}
        menuNode={
          <NewsPostMenu
            title={mockTeamPost.title}
            posterName={mockTeamPost.posterName}
            postedByViewer={false}
            onEdit={() => undefined}
            onRemove={() => setConfirming(true)}
          />
        }
      />
      <ConfirmDialog
        isOpen={confirming}
        title="Remove Post"
        desc={`Are you sure you want to remove “${mockTeamPost.title}”? It will no longer appear on ${mockTeamPost.teamName}’s page or in the network feed.`}
        onClose={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false);
          setRemoved(true);
        }}
        confirmTitle="Remove"
      />
    </>
  );
}

function HoldProposed() {
  const [removed, setRemoved] = useState(false);
  return (
    <PostCard
      removed={removed}
      onUndo={() => setRemoved(false)}
      menuNode={
        <HoldToRemoveMenu
          title={mockTeamPost.title}
          posterName={mockTeamPost.posterName}
          onEdit={() => undefined}
          onRemove={() => setRemoved(true)}
        />
      }
    />
  );
}

function HoldSection() {
  return (
    <Section
      n={4}
      title="Hold to confirm instead of a confirm dialog"
      where="Test on team news ⋯ › Remove first. Candidates after: withdraw an application, close a job listing."
      notes={
        <>
          <p>
            Open ⋯ on both cards. Today, Remove opens a dialog: three presses and a modal for one decision. Proposed:
            hold Remove for {HOLD_MS / 1000}s, and the row fills as you hold. Let go early and it drains back, nothing
            happens. A quick click changes the label to <strong>Hold to remove</strong>, so anyone who expects the old
            behaviour learns the new one on the spot. Holding Enter or Space works the same way.
          </p>
          <p>
            The dialog’s one useful sentence, where the post stops appearing, moves into the menu under the row. Keep
            the dialog for anything bigger than one post (deleting a team, a listing with applicants): a hold is for
            mid-stakes actions, not irreversible ones.
          </p>
        </>
      }
    >
      <Column label="Confirm dialog" tone="today">
        <HoldToday />
      </Column>
      <Column label="Hold to confirm" tone="proposed">
        <HoldProposed />
      </Column>
    </Section>
  );
}
