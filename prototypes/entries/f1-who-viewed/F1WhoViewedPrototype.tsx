'use client';

/*
 * F1 landing — "Who viewed Acme".
 *
 * The page the founder activation email F1 (Who viewed your team) opens from
 * its "See who viewed Acme" link. The email names no one ("Who they are is on
 * LabOS, not in this email"), so this is where the names appear. Figma: file
 * QwrsJ3MLLQWIikclq9tb8I, node 13404:1192. The real route would be
 * /teams/<id>/viewers, for the team's leads and admins.
 *
 * Reuse map:
 * - Site header: the prototype route chrome renders the real one.
 * - Back: BackButton's `.backBtn` + its glyph (copied, as TeamCandidatesPage does).
 * - Cards: DetailsSection + DetailsSectionHeader (the profile's section card).
 * - Viewer row: the Team Members row (MemberCardBase + TeamMembersViewCard classes),
 *   the same import CandidateRow uses, with a caret for "opens their profile".
 * - Investor tag: MemberDetailHeader's `.investorTag`.
 * - CTA: DS `Button` (primary fill), copy "Keep your team profile up to date".
 *
 * Where the two presses go (AcmeTeamPage): "Back to Acme" opens Acme's team
 * page as its lead sees it; the CTA opens the same page with Focus areas, the
 * first missing item, already in its editor. State lives in the URL hash
 * (#team, #edit) so the browser's Back returns here. Saving focus areas takes
 * them off this page's "Missing" list.
 */

import { useEffect, useState } from 'react';
import clsx from 'clsx';

import { Button } from '@/components/common/Button';
import { DetailsSection, DetailsSectionHeader } from '@/components/common/profile/DetailsSection';
import { CaretRightIcon } from '@/components/icons/CaretRightIcon';
import back from '@/components/ui/BackButton/BackButton.module.scss';
import mcb from '@/components/page/team-details/TeamMembers/components/MemberCardBase/MemberCardBase.module.scss';
import tmvc from '@/components/page/team-details/TeamMembers/components/TeamMembersView/components/TeamMembersViewCard/TeamMembersViewCard.module.scss';
import header from '@/components/page/member-details/MemberDetailHeader/MemberDetailHeader.module.scss';

import { mockTeam, mockViewers, type FocusArea, type TeamViewer } from './mocks';
import { AcmeTeamPage } from './AcmeTeamPage';
import s from './F1WhoViewedPrototype.module.scss';

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function viewedLine(v: TeamViewer) {
  const when = v.lastViewedDaysAgo === 0 ? 'today' : `${plural(v.lastViewedDaysAgo, 'day')} ago`;
  return v.visits > 1 ? `Viewed ${v.visits} times · last ${when}` : `Viewed ${when}`;
}

/** "1 investor · 1 founder · 1 engineer", as the email's summary line reads. */
function summary(viewers: TeamViewer[]) {
  const investors = viewers.filter((v) => v.isInvestor).length;
  const founders = viewers.filter((v) => !v.isInvestor && /founder/i.test(v.role)).length;
  const engineers = viewers.filter((v) => /engineer/i.test(v.role)).length;
  return [
    investors && plural(investors, 'investor'),
    founders && plural(founders, 'founder'),
    engineers && plural(engineers, 'engineer'),
  ]
    .filter(Boolean)
    .join(' · ');
}

/* BackButton's glyph, which it doesn't export. */
const BackIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M11 14L5 8L11 2" stroke="#5E718D" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const MissingIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
    <circle cx="10" cy="10" r="7.25" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2.5 2" opacity="0.6" />
    <path d="M10 7v6M7 10h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

function ViewerRow({ viewer, last }: { viewer: TeamViewer; last: boolean }) {
  return (
    <a href={`#member-${viewer.id}`} className={tmvc.root}>
      <div className={clsx(mcb.root, tmvc.member, s.row, { [tmvc.memberBorder]: !last })}>
        <div className={clsx(mcb.left, s.left)}>
          <div className={mcb.avatarContainer}>
            <img loading="lazy" className={mcb.avatar} alt="" src={viewer.avatar} width={40} height={40} />
          </div>
          <div className={mcb.text}>
            <div className={mcb.nameRole}>
              <div className={s.nameLine}>
                <p className={mcb.name}>{viewer.name}</p>
                {viewer.isInvestor && <span className={clsx(header.investorTag, s.investorTag)}>Investor</span>}
              </div>
              <p className={mcb.role}>{viewer.role}</p>
              <p className={s.viewed}>{viewedLine(viewer)}</p>
            </div>
          </div>
        </div>
        <span className={s.caret} aria-hidden="true">
          <CaretRightIcon />
        </span>
      </div>
    </a>
  );
}

type View = 'viewers' | 'team' | 'edit';

const viewFromHash = (): View => {
  const h = typeof window === 'undefined' ? '' : window.location.hash;
  return h === '#edit' ? 'edit' : h === '#team' ? 'team' : 'viewers';
};

export default function F1WhoViewedPrototype() {
  const [view, setView] = useState<View>('viewers');
  const [focusAreas, setFocusAreas] = useState<FocusArea[]>([]);

  useEffect(() => {
    const sync = () => {
      setView(viewFromHash());
      // portal-v2 scrolls the body, not the window.
      window.scrollTo(0, 0);
      document.body.scrollTo?.(0, 0);
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  const go = (next: View) => {
    window.location.hash = next === 'viewers' ? '' : next;
  };

  if (view !== 'viewers') {
    return (
      <AcmeTeamPage
        focusAreas={focusAreas}
        editingFocus={view === 'edit'}
        onEditFocus={(open) => go(open ? 'edit' : 'team')}
        onSaveFocus={(areas) => {
          setFocusAreas(areas);
          go('team');
        }}
        onBack={() => go('viewers')}
        onOpenViewers={() => go('viewers')}
      />
    );
  }

  return <ViewersPage hasFocusAreas={focusAreas.length > 0} onTeam={() => go('team')} onEdit={() => go('edit')} />;
}

function ViewersPage({
  hasFocusAreas,
  onTeam,
  onEdit,
}: {
  hasFocusAreas: boolean;
  onTeam: () => void;
  onEdit: () => void;
}) {
  const { name, windowDays } = mockTeam;
  const missing = mockTeam.missing.filter((m) => !(hasFocusAreas && m === 'Focus areas'));
  const n = mockViewers.length;

  return (
    <div className={s.page}>
      <a
        href="#team"
        className={clsx(back.backBtn, s.back)}
        onClick={(e) => {
          e.preventDefault();
          onTeam();
        }}
      >
        <BackIcon /> Back to {name}
      </a>

      <header className={s.head}>
        <h1 className={s.title}>Who viewed {name}</h1>
        <p className={s.subtitle}>
          {plural(n, 'member')} viewed {name}’s team profile in the last {windowDays} days.
        </p>
      </header>

      <div className={s.layout}>
        <div className={s.main}>
          <DetailsSection>
            <DetailsSectionHeader title={`${plural(n, 'viewer')} · last ${windowDays} days`} className={s.listHeader}>
              <span className={s.summary}>{summary(mockViewers)}</span>
            </DetailsSectionHeader>
            <div className={s.rows}>
              {mockViewers.map((v, i) => (
                <ViewerRow key={v.id} viewer={v} last={i === n - 1} />
              ))}
            </div>
          </DetailsSection>
          <p className={s.footnote}>
            Only signed-in members who opened {name}’s team page are counted. Someone who came back counts once.
          </p>
        </div>

        <aside className={s.rail}>
          <DetailsSection>
            <DetailsSectionHeader title="Missing from your team profile" />
            <p className={s.cardText}>This is what viewers saw as empty on {name}’s page.</p>
            <ul className={s.missing}>
              {missing.map((m) => (
                <li key={m}>
                  <MissingIcon />
                  {m}
                </li>
              ))}
            </ul>
            <Button className={s.cta} onClick={onEdit}>
              Keep your team profile up to date
            </Button>
          </DetailsSection>
        </aside>
      </div>
    </div>
  );
}
