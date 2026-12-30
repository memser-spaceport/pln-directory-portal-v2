'use client';

import type { ReactNode } from 'react';

import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';
import digest from '../newsfeed/Newsfeed.module.scss';
import plLogo from '../digest-web/assets/pl-logo.png';
import { HubItem } from '../notifications-hub/HubItem';

import { ADMIN, MOCK_TEAM, REQUESTER, SECOND_ADMIN } from './mocks';
import s from './AccessMessages.module.scss';

const team = MOCK_TEAM.name;
const first = (name: string) => name.split(' ')[0];
const TEAM_PAGE = '/prototypes/team-admin-request';
const noop = () => {};

/**
 * Everything the request sends, in the order it goes out (standup 2026-12-28).
 * The emails wear the network's standard template: logo, title, picture, copy,
 * one button, sign-off.
 *
 * One button, not Approve and Decline: mail scanners open every link in an
 * email, so an Approve link could approve itself. The button opens the team
 * page at "Edit access requests", where both choices are.
 */
export function AccessMessages({ teamHasAdmin }: { teamHasAdmin: boolean }) {
  const reviewer = teamHasAdmin ? ADMIN.name : 'Sam Whitfield';
  const role = `${REQUESTER.name}, ${REQUESTER.role}`;

  return (
    <div className={s.page}>
      <Group title="When someone asks" to={teamHasAdmin ? 'Team admins and directory admins' : 'Directory admins'}>
        <Email
          to={reviewer}
          subject={`${REQUESTER.name} asks to edit ${team}`}
          preview="Approve or decline on the team page."
          title={`${first(REQUESTER.name)} asks to edit ${team}`}
          person
          cta="Review request"
          href={`${TEAM_PAGE}?viewer=${teamHasAdmin ? 'team-admin' : 'directory-admin&admin=none'}`}
          reason={
            teamHasAdmin
              ? `You received this email because you are a team admin of ${team}.`
              : 'You received this email because you are a directory admin.'
          }
        >
          <p>
            {REQUESTER.name} is on the {team} team and asks for edit access.
          </p>
          <p>
            If you approve, {first(REQUESTER.name)} becomes a <strong>team admin</strong> and can edit the team and its
            members.
          </p>
        </Email>

        <Channel name="Notification">
          <HubItem
            variant="panel"
            onToggleRead={noop}
            onOpen={noop}
            notification={{
              id: 'access-request',
              category: 'SYSTEM',
              title: `${REQUESTER.name} asks to edit ${team}`,
              minutesAgo: 2,
              isRead: false,
              link: '#edit-access-requests',
              linkText: 'Review request',
            }}
          />
        </Channel>

        <Channel name="Telegram, directory admins only">
          <div className={s.telegram}>
            <p>
              <strong>Edit access request: {team}</strong>
            </p>
            <p>{role}, is on the team and asks to edit it.</p>
            <p>{teamHasAdmin ? `Team admins: ${ADMIN.name}, ${SECOND_ADMIN.name}` : 'The team has no admin.'}</p>
            <a href={`${TEAM_PAGE}?viewer=directory-admin${teamHasAdmin ? '' : '&admin=none'}`}>Approve or decline</a>
          </div>
        </Channel>
      </Group>

      <Group title="When it is approved" to={REQUESTER.name}>
        <Email
          to={REQUESTER.name}
          subject={`You can now edit ${team}`}
          preview={`${reviewer} approved your request.`}
          title={`You can now edit ${team}`}
          cta={`Open ${team}`}
          href={`${TEAM_PAGE}?viewer=approved`}
          reason={`You received this email because you asked to edit ${team}.`}
        >
          <p>
            {reviewer} approved your request. You are now a <strong>team admin</strong> and can edit the team and its
            members.
          </p>
        </Email>
        <Channel name="Notification">
          <HubItem
            variant="panel"
            onToggleRead={noop}
            onOpen={noop}
            notification={{
              id: 'access-approved',
              category: 'SYSTEM',
              title: `You can now edit ${team}`,
              minutesAgo: 1,
              isRead: false,
              link: '#team',
              linkText: 'Open team',
            }}
          />
        </Channel>
      </Group>

      <Group title="When it is declined" to={REQUESTER.name}>
        <Email
          to={REQUESTER.name}
          subject={`Your request to edit ${team} was declined`}
          preview={`${reviewer} declined your request.`}
          title="Your request was declined"
          cta={`Open ${team}`}
          href={TEAM_PAGE}
          reason={`You received this email because you asked to edit ${team}.`}
        >
          <p>
            {reviewer} declined your request to edit {team}. If something on the page needs a change, ask{' '}
            {first(reviewer)} directly.
          </p>
        </Email>
        <Channel name="Notification">
          <HubItem
            variant="panel"
            onToggleRead={noop}
            onOpen={noop}
            notification={{
              id: 'access-declined',
              category: 'SYSTEM',
              title: `Your request to edit ${team} was declined`,
              minutesAgo: 1,
              isRead: false,
              link: '#team',
              linkText: 'Open team',
            }}
          />
        </Channel>
      </Group>
    </div>
  );
}

function Group({ title, to, children }: { title: string; to: string; children: ReactNode }) {
  return (
    <section className={s.group} aria-label={title}>
      <header>
        <h2 className={s.groupTitle}>{title}</h2>
        <p className={s.groupTo}>To: {to}</p>
      </header>
      {children}
    </section>
  );
}

function Channel({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className={s.channel}>
      <h3 className={s.channelName}>{name}</h3>
      {children}
    </div>
  );
}

function Email({
  to,
  subject,
  preview,
  title,
  person = false,
  cta,
  href,
  reason,
  children,
}: {
  to: string;
  subject: string;
  preview: string;
  title: string;
  /** Shows who is asking, in the template's picture band. */
  person?: boolean;
  cta: string;
  href: string;
  reason: string;
  children: ReactNode;
}) {
  const rows: [string, string][] = [
    ['From', 'Protocol Labs Network <network@protocol.ai>'],
    ['To', to],
    ['Subject', subject],
    ['Preview', preview],
  ];
  return (
    <div className={s.channel}>
      <h3 className={s.channelName}>Email</h3>
      <div className={digest.clientBar}>
        {rows.map(([label, value]) => (
          <div key={label} className={digest.clientRow}>
            <span className={digest.clientLabel}>{label}</span>
            <span className={`${digest.clientValue} ${label === 'Subject' ? digest.clientSubject : ''}`}>{value}</span>
          </div>
        ))}
      </div>
      <article className={`${digest.email} ${s.email}`}>
        <img src={plLogo.src} alt="Protocol Labs" width={144} height={32} />
        <h4 className={s.emailTitle}>{title}</h4>
        {person && (
          <div className={s.band}>
            <div className={s.person}>
              <img className={s.photo} src={getDefaultAvatar(REQUESTER.name)} alt="" width={40} height={40} />
              <span className={s.personText}>
                <span className={s.personName}>{REQUESTER.name}</span>
                <span className={s.personRole}>
                  {REQUESTER.role} · {team}
                </span>
              </span>
            </div>
          </div>
        )}
        <div className={s.copy}>
          <p>Hi {first(to)},</p>
          {children}
        </div>
        <a className={`${digest.emailCta} ${s.cta}`} href={href}>
          {cta}
        </a>
        <p className={s.reason}>{reason}</p>
        <p className={s.signoff}>
          <strong>Cheers,</strong>
          <br />
          The LabOS Team
        </p>
      </article>
    </div>
  );
}
