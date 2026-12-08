'use client';

/**
 * LAB-3484 v4, Variant C: Agent mode for FA3 AI & Robotics (design prototype).
 * Spec: randd-network-options-for-the-researcher-registry-and-field-map-2026-22bfccdb3e13.
 *
 * - Open-problems board: one row per bottleneck, one lane per status:
 *   Open, Claimed, Partial, Solved, Literature found.
 * - A failed attempt is a record on a problem, not a status.
 * - Claimed problems show when the claim expires.
 * - Agent contributions read "Written by <agent> for <member>".
 * - Approval queue: approve, edit or reject. A decision only changes local
 *   field memory (React state). Nothing is saved, sent or run.
 * - Tool panel: an illustrative manifest. Read: fields, people, teams, funding.
 *   Propose: field edit, profile edit, attempt. No tool exists.
 * - Provenance stamp is marked Later.
 * Mock data only (v4AgentMocks.ts). No real people.
 */

import React, { useState } from 'react';
import clsx from 'clsx';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import {
  APPROVAL_QUEUE,
  BOTTLENECKS,
  CHANGE_LABEL,
  FIELD,
  STATUS_BADGE,
  STATUS_LABEL,
  STATUS_ORDER,
  TOOL_MANIFEST,
  attributionText,
  type Attribution,
  type Bottleneck,
  type MemoryChange,
  type OpenProblem,
} from './v4AgentMocks';
import s from './V4AgentMode.module.scss';

interface LogEntry {
  id: string;
  text: string;
  decision: 'approved' | 'edited' | 'rejected';
}

const DECISION_LABEL = { approved: 'Approved', edited: 'Edited and approved', rejected: 'Rejected' } as const;

function applyChange(memory: Bottleneck[], change: MemoryChange): Bottleneck[] {
  return memory.map((b) => ({
    ...b,
    problems: b.problems.map((p) => {
      if (p.id !== change.target) return p;
      if (change.kind === 'field-edit' && change.setStatus) {
        return { ...p, status: change.setStatus, claimExpires: undefined, by: change.by, updated: 'just now' };
      }
      if (change.kind === 'attempt') {
        const attempt = {
          id: `A-${change.id}`,
          by: change.by,
          tried: change.summary,
          why: change.evidence,
          lesson: 'Pending a member note.',
        };
        return { ...p, updated: 'just now', attempts: [...(p.attempts ?? []), attempt] };
      }
      return p;
    }),
  }));
}

function ByLine({ by, when }: { by: Attribution; when?: string }) {
  return (
    <p className={s.by}>
      <span className={clsx(s.byKind, by.agent && s.byAgent)}>{by.agent ? 'Agent' : 'Member'}</span>
      <span>
        {attributionText(by)}
        {when ? ` · ${when}` : ''}
      </span>
      {by.agent && <span className={s.later}>Provenance stamp · Later</span>}
    </p>
  );
}

function ProblemCard({ p }: { p: OpenProblem }) {
  return (
    <article className={s.card}>
      <div className={s.cardTop}>
        <span className={s.cardId}>{p.id}</span>
        <Badge variant={STATUS_BADGE[p.status]}>{STATUS_LABEL[p.status]}</Badge>
      </div>
      <h4 className={s.cardTitle}>{p.title}</h4>
      <p className={s.cardNote}>{p.note}</p>
      {p.claimExpires && <p className={s.expiry}>{p.claimExpires}</p>}
      {p.attempts?.map((a) => (
        <div key={a.id} className={s.attempt}>
          <p className={s.attemptLabel}>Failed attempt</p>
          <dl className={s.failure}>
            <dt>Tried</dt>
            <dd>{a.tried}</dd>
            <dt>Why it failed</dt>
            <dd>{a.why}</dd>
            <dt>Lesson</dt>
            <dd>{a.lesson}</dd>
          </dl>
          <ByLine by={a.by} />
        </div>
      ))}
      <ByLine by={p.by} when={p.updated} />
    </article>
  );
}

export default function V4AgentMode() {
  const [memory, setMemory] = useState<Bottleneck[]>(BOTTLENECKS);
  const [queue, setQueue] = useState<MemoryChange[]>(APPROVAL_QUEUE);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null);
  const [showTools, setShowTools] = useState(true);

  const review = (change: MemoryChange, decision: LogEntry['decision']) => {
    if (decision !== 'rejected') setMemory((m) => applyChange(m, change));
    setQueue((q) => q.filter((c) => c.id !== change.id));
    setLog((l) => [{ id: change.id, text: `${change.target}: ${change.summary}`, decision }, ...l]);
    setEditing(null);
  };

  const reset = () => {
    setMemory(BOTTLENECKS);
    setQueue(APPROVAL_QUEUE);
    setLog([]);
    setEditing(null);
  };

  return (
    <div className={s.root}>
      <header className={s.header}>
        <p className={s.eyebrow}>{FIELD.code} · Agent mode · Mock data</p>
        <h2 className={s.title}>{FIELD.name}: open problems</h2>
        <p className={s.lede}>{FIELD.summary}</p>
      </header>

      <div className={s.layout}>
        <section className={s.board} aria-label="Open-problems board">
          <div className={s.laneHead} aria-hidden>
            <span />
            {STATUS_ORDER.map((st) => (
              <span key={st} className={s.laneLabel}>
                {STATUS_LABEL[st]}
              </span>
            ))}
          </div>
          {memory.map((b) => (
            <div key={b.id} className={s.row}>
              <div className={s.rowHead}>
                <span className={s.cardId}>{b.id}</span>
                <h3 className={s.rowTitle}>{b.title}</h3>
                <p className={s.rowSummary}>{b.summary}</p>
              </div>
              {STATUS_ORDER.map((st) => {
                const items = b.problems.filter((p) => p.status === st);
                return (
                  <div key={st} className={s.lane}>
                    <span className={s.laneMobile}>{STATUS_LABEL[st]}</span>
                    {items.length === 0 ? (
                      <span className={s.empty}>—</span>
                    ) : (
                      items.map((p) => <ProblemCard key={p.id} p={p} />)
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </section>

        <aside className={s.side}>
          <section className={s.panel} aria-label="Approval queue">
            <div className={s.panelHead}>
              <h3 className={s.panelTitle}>Approval queue</h3>
              <Badge variant="brand">{queue.length}</Badge>
            </div>
            <p className={s.panelHint}>
              Agents propose. The member decides. A decision changes field memory on this page only.
            </p>
            {queue.length === 0 && <p className={s.empty}>No changes to review.</p>}
            {queue.map((c) => {
              const isEditing = editing?.id === c.id;
              return (
                <div key={c.id} className={s.change}>
                  <p className={s.changeMeta}>
                    <Badge>{CHANGE_LABEL[c.kind]}</Badge>
                    <span>→ {c.target}</span>
                  </p>
                  {isEditing ? (
                    <textarea
                      className={s.editBox}
                      aria-label="Edit the proposed change"
                      value={editing.text}
                      onChange={(e) => setEditing({ id: c.id, text: e.target.value })}
                    />
                  ) : (
                    <p className={s.changeText}>{c.summary}</p>
                  )}
                  <p className={s.changeEvidence}>Evidence: {c.evidence}</p>
                  <ByLine by={c.by} />
                  <div className={s.actions}>
                    {isEditing ? (
                      <>
                        <Button
                          size="s"
                          className={s.btn}
                          onClick={() => review({ ...c, summary: editing.text }, 'edited')}
                        >
                          Save and approve
                        </Button>
                        <Button
                          size="s"
                          style="border"
                          variant="neutral"
                          className={s.btn}
                          onClick={() => setEditing(null)}
                        >
                          Cancel
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button size="s" className={s.btn} onClick={() => review(c, 'approved')}>
                          Approve
                        </Button>
                        <Button
                          size="s"
                          style="border"
                          variant="neutral"
                          className={s.btn}
                          onClick={() => setEditing({ id: c.id, text: c.summary })}
                        >
                          Edit
                        </Button>
                        <Button
                          size="s"
                          style="border"
                          variant="neutral"
                          className={s.btn}
                          onClick={() => review(c, 'rejected')}
                        >
                          Reject
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
            {log.length > 0 && (
              <div className={s.log}>
                <h4 className={s.logTitle}>Memory log</h4>
                <ul>
                  {log.map((e) => (
                    <li key={e.id}>
                      <Badge variant={e.decision === 'rejected' ? 'default' : 'success'}>
                        {DECISION_LABEL[e.decision]}
                      </Badge>
                      <span>{e.text}</span>
                    </li>
                  ))}
                </ul>
                <Button size="xs" style="link" variant="secondary" onClick={reset}>
                  Reset mock memory
                </Button>
              </div>
            )}
          </section>

          <section className={s.panel} aria-label="Agent tool panel">
            <div className={s.panelHead}>
              <h3 className={s.panelTitle}>Agent tools</h3>
              <Badge variant="warning">Illustrative</Badge>
            </div>
            <p className={s.panelHint}>Machine-readable view for agents. No tool exists. Nothing runs.</p>
            <div className={s.toolGroups}>
              <div>
                <p className={s.groupLabel}>Read</p>
                <ul className={s.toolList}>
                  {TOOL_MANIFEST.read.map((t) => (
                    <li key={t.name}>
                      <code>{t.name}</code>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className={s.groupLabel}>Propose (goes to the queue)</p>
                <ul className={s.toolList}>
                  {TOOL_MANIFEST.propose.map((t) => (
                    <li key={t.name}>
                      <code>{t.name}</code>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <p className={s.panelHint}>
              <span className={s.later}>Provenance stamp · Later</span>
            </p>
            <Button size="xs" style="link" variant="secondary" onClick={() => setShowTools((v) => !v)}>
              {showTools ? 'Hide manifest' : 'Show manifest'}
            </Button>
            {showTools && <pre className={s.code}>{JSON.stringify(TOOL_MANIFEST, null, 2)}</pre>}
          </section>
        </aside>
      </div>
    </div>
  );
}
