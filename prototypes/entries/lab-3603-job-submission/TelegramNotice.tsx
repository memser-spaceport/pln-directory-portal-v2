'use client';

import { Button } from '@/components/common/Button';

import { teamFor } from './access';
import { MOCK_TELEGRAM_CHAT, type MockJob } from './mocks';
import s from './Lab3603.module.scss';

interface TelegramNoticeProps {
  /** Newest first. */
  notices: MockJob[];
  onOpen: (job: MockJob) => void;
}

/*
 * R10, mock only. A Telegram message is outside LabOS, so this is a drawing of the
 * alert, not a DS surface. The text and the destination are prototype assumptions.
 */
export function TelegramNotice({ notices, onOpen }: TelegramNoticeProps) {
  return (
    <div className={s.page}>
      <p className={s.reviewNote}>
        Mock Telegram chat &ldquo;{MOCK_TELEGRAM_CHAT}&rdquo;. Text and destination are not approved yet. Nothing is
        sent.
      </p>
      <div className={s.chat}>
        {notices.map((job) => {
          const team = teamFor(job.teamUid);
          return (
            <div key={job.uid} className={s.chatMessage}>
              <span className={s.chatSender}>LabOS (mock bot)</span>
              <p className={s.chatText}>
                New job in review: <strong>{job.title}</strong>
                <br />
                Team: {team.name} · Category: {job.category}
                <br />
                Submitted from: {job.source ?? 'Job Board'}
              </p>
              <span className={s.chatLink}>labos.example/teams/{team.uid}?jobs=in-review</span>
              <div>
                <Button size="s" style="border" variant="secondary" onClick={() => onOpen(job)}>
                  Open In review
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
