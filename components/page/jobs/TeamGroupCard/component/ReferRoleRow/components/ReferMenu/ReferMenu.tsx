'use client';

import { useEffect, useRef, useState } from 'react';

import { CopyStatus } from '@/components/ui/CopyStatus';
import { copyStateLabel, useCopyToClipboard } from '@/hooks/useCopyToClipboard';
import { useJobsAnalytics, type JobReferShareNetwork, type JobSurface } from '@/analytics/jobs.analytics';
import { jobBoardShareUrl, jobDetailShareUrl } from '@/services/jobs/job-detail-link';
import { useMyInviteLink } from '@/services/members/hooks/useMyInviteLink';
import type { IJobRole } from '@/types/jobs.types';

import { LinkIcon, CheckIcon, ShareIcon } from './components/Icons';

import s from './ReferMenu.module.scss';

interface ReferMenuProps {
  role: IJobRole;
  teamId: string;
  teamName: string;
  source: JobSurface;
  /** The signed-in viewer. Undefined while signed out: then no invite request and no `ref`. */
  memberUid?: string;
}

/**
 * Share control on each job row: LinkedIn / X intents, or copy link.
 *
 * Never shares the company's own posting — recipients land on this role in the
 * Directory either way. The two social intents point at the crawlable job page
 * (`/jobs/openings/<uid>`), the destination refer/apply emails send. Copy link
 * points at the board deep link (`/jobs?job=<uid>`) instead, so a pasted link
 * opens the role on the board — see `jobBoardShareUrl` for why.
 *
 * A signed-in sharer's links also carry their invite code as `ref` (LAB-3398).
 * The code is read only after the menu opens, so the board loads no invite link.
 * While that first read is in flight the three items are disabled, so a fast
 * press cannot share a link without the code. Signed out, or after a failed
 * read, the links stay as before.
 *
 * NOTE: TeamNews's NewsShareMenu is the hardened adaptation of this component
 * (base-ui Menu, encoded intents, cleared copy timer) — a third share surface
 * should extract from there, not copy this one again.
 */
export function ReferMenu({ role, teamId, teamName, source, memberUid }: ReferMenuProps) {
  const [open, setOpen] = useState(false);
  // LAB-3480: the shared copied state (2 s, restarts on each copy, clears on unmount).
  const { state: copyState, copy } = useCopyToClipboard();
  const copied = copyState === 'copied';
  const copyLabel = copyStateLabel(copyState, 'Copy link', 'Link copied');
  const wrapRef = useRef<HTMLDivElement>(null);
  const analytics = useJobsAnalytics();
  const { data: invite, isLoading: codePending } = useMyInviteLink(open ? memberUid : undefined);
  const inviteCode = memberUid ? invite?.inviteCode : undefined;

  const referBase = {
    job_id: role.uid,
    team_id: teamId,
    team_name: teamName,
    role_title: role.roleTitle,
    role_category: role.roleCategory,
    seniority: role.seniority,
    source,
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const getJobLink = (channel: JobReferShareNetwork) => jobDetailShareUrl(role.uid, channel, inviteCode);

  const share = (network: 'linkedin' | 'x') => {
    const url = getJobLink(network);
    const text = `Referring a great role - ${role.roleTitle} at ${teamName}. Know someone perfect for it?`;

    const encodedUrl = encodeURIComponent(url);

    const shareUrl =
      network === 'linkedin'
        ? `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`
        : `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodedUrl}`;

    analytics.onJobReferShared({ ...referBase, network });
    window.open(shareUrl, '_blank', 'noopener,noreferrer');
    setOpen(false);
  };

  const copyLink = async () => {
    // A refused clipboard shows "Copy failed" on the item and sends no share event. The link is the same either way.
    const result = await copy(jobBoardShareUrl(role.uid, 'copy_link', inviteCode));
    if (result === 'copied') analytics.onJobReferShared({ ...referBase, network: 'copy_link' });
  };

  const toggleMenu = () => {
    setOpen((wasOpen) => {
      if (!wasOpen) analytics.onJobReferShareMenuOpened(referBase);
      return !wasOpen;
    });
  };

  return (
    <div className={s.wrap} ref={wrapRef}>
      <span className={s.trigger} aria-haspopup="menu" aria-expanded={open} onClick={toggleMenu}>
        <ShareIcon />
      </span>

      {open && (
        <div className={s.popover} role="menu">
          <p className={s.popoverTitle}>Refer someone</p>
          <button
            type="button"
            className={s.item}
            role="menuitem"
            disabled={codePending}
            aria-busy={codePending || undefined}
            onClick={() => share('linkedin')}
          >
            <img src="/icons/social-linkedin.svg" alt="" width={18} height={18} aria-hidden="true" />
            Share on LinkedIn
          </button>
          <button
            type="button"
            className={s.item}
            role="menuitem"
            disabled={codePending}
            aria-busy={codePending || undefined}
            onClick={() => share('x')}
          >
            <img src="/icons/social-x.svg" alt="" width={18} height={18} aria-hidden="true" />
            Share on X
          </button>
          <button
            type="button"
            className={`${s.item} ${copied ? s.itemCopied : ''}`}
            role="menuitem"
            disabled={codePending}
            aria-busy={codePending || undefined}
            onClick={copyLink}
          >
            {copied ? <CheckIcon /> : <LinkIcon />}
            {copyLabel}
          </button>
          <CopyStatus state={copyState} label={copyLabel} />
        </div>
      )}
    </div>
  );
}
