'use client';

/**
 * A researcher's events and forum activity, for the profile drawer (Overview tab)
 * and the profile page (Activity tab).
 *
 * - Going to: the research events they're going to, as the landing draws them
 *   (EventBody: date tile, title, dates and place, who else is going). The whole
 *   row is the link. "Where can I meet this person?" (David Dow's second need).
 * - Forum activity: production's section (member-details ForumActivity), with its
 *   Posts | Comments tabs and its PostCard / CommentCard imported as they are. Each
 *   card links to its forum thread.
 *
 * `frame` picks the shell: the drawer's section title, or the page's DetailsSection card.
 */

import React, { useState } from 'react';
import clsx from 'clsx';

import { Badge } from '@/components/common/Badge';
import { Tabs } from '@/components/common/Tabs';
import { DetailsSection, DetailsSectionHeader } from '@/components/common/profile/DetailsSection';
// Production cards, imported not re-created (as member-profile/MemberActivity does).
import { PostCard } from '@/components/page/member-details/ForumActivity/components/ForumActivityCardsList/components/PostCard';
import { CommentCard } from '@/components/page/member-details/ForumActivity/components/ForumActivityCardsList/components/CommentCard';
import list from '@/components/page/member-details/ForumActivity/components/ForumActivityCardsList/ForumActivityCardsList.module.scss';

import mp from '../member-profile/MemberProfile.module.scss';
import { EventBody } from './ResearchPulse';
import { eventsGoing, forumComments, forumPosts } from './researchActivity';
import type { Researcher } from './mocks';
import s from './ResearcherRegistry.module.scss';

type Frame = 'drawer' | 'page';

/** Production's own cap (ForumActivity.ITEMS_TO_DISPLAY). */
const ITEMS_TO_DISPLAY = 2;

function Shell({ frame, id, title, children }: { frame: Frame; id: string; title: string; children: React.ReactNode }) {
  if (frame === 'page') {
    return (
      <DetailsSection classes={{ root: mp.card }}>
        <DetailsSectionHeader title={title} />
        {children}
      </DetailsSection>
    );
  }
  return (
    <section className={s.section} aria-labelledby={id}>
      <h3 id={id} className={s.sectionTitle}>
        {title}
      </h3>
      {children}
    </section>
  );
}

export function ResearcherEvents({ r, all, frame }: { r: Researcher; all: Researcher[]; frame: Frame }) {
  const events = eventsGoing(r);
  return (
    <Shell frame={frame} id={`going-${frame}`} title="Going to">
      {events.length === 0 ? (
        <p className={s.empty}>Not going to any research events yet.</p>
      ) : (
        <ul className={clsx(s.pulseList, s.profileEvents)}>
          {events.map((ev) => (
            <li key={ev.id} className={s.pulseRow}>
              <EventBody ev={ev} people={all.filter((p) => p.id !== r.id)} />
            </li>
          ))}
        </ul>
      )}
    </Shell>
  );
}

export function ResearcherForum({ r, frame }: { r: Researcher; frame: Frame }) {
  const [tab, setTab] = useState<'posts' | 'comments'>('posts');
  const posts = forumPosts(r);
  const comments = forumComments(r);

  return (
    <Shell frame={frame} id={`forum-${frame}`} title="Forum activity">
      <Tabs
        value={tab}
        onValueChange={(v) => setTab(v as 'posts' | 'comments')}
        tabs={[
          {
            label: 'Posts',
            value: 'posts',
            badge: <Badge variant={tab === 'posts' ? 'brand' : 'default'}>{posts.length}</Badge>,
          },
          {
            label: 'Comments',
            value: 'comments',
            badge: <Badge variant={tab === 'comments' ? 'brand' : 'default'}>{comments.length}</Badge>,
          },
        ]}
      />
      <div className={list.root}>
        {tab === 'posts' &&
          posts
            .slice(0, ITEMS_TO_DISPLAY)
            .map((post, i) => <PostCard key={post.tid} post={post} memberUid={r.id} memberName={r.name} position={i} />)}
        {tab === 'comments' &&
          comments
            .slice(0, ITEMS_TO_DISPLAY)
            .map((c, i) => <CommentCard key={c.pid} comment={c} memberUid={r.id} memberName={r.name} position={i} />)}
      </div>
    </Shell>
  );
}
