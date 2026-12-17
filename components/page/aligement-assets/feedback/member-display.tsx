'use client';

import { getInitials } from '../leaderboard/leaderboard.mapper';
import { avatarColorFor } from '../avatar-color';
import type { FeedbackAuthor } from '@/services/plaa/feedback/feedback.types';

export default function MemberDisplay({
  author,
  size = 'md',
  badge,
}: {
  author: FeedbackAuthor;
  size?: 'sm' | 'md';
  badge?: string;
}) {
  const dimension = size === 'sm' ? 24 : 32;

  return (
    <span className="fb-member">
      <span
        className="fb-member__avatar"
        style={{ background: avatarColorFor(author.member_uid), width: dimension, height: dimension }}
        aria-hidden="true"
      >
        {getInitials(author.display_name)}
      </span>
      <span className="fb-member__name">{author.display_name}</span>
      {badge && <span className="fb-member__badge">{badge}</span>}

      <style jsx>{`
        .fb-member {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          min-width: 0;
        }
        .fb-member__avatar {
          border-radius: 999px;
          color: #fff;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 11px;
          font-weight: 600;
          line-height: 1;
          flex: none;
        }
        .fb-member__name {
          font-size: 13px;
          font-weight: 600;
          color: var(--fb-ink, #0f172a);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .fb-member__badge {
          flex: none;
          padding: 2px 8px;
          border-radius: 999px;
          background: #eef2ff;
          color: #1b4cfe;
          font-size: 12px;
          font-weight: 600;
        }
      `}</style>
    </span>
  );
}
