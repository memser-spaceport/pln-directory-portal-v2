// LAB-3484 v4, Variant C (Agent mode). Mock data only.
// Agents, members and results here are invented. No agent runs. Nothing is saved.

export type ProblemStatus = 'open' | 'claimed' | 'partial' | 'solved' | 'literature';

export const STATUS_ORDER: ProblemStatus[] = ['open', 'claimed', 'partial', 'solved', 'literature'];

export const STATUS_LABEL: Record<ProblemStatus, string> = {
  open: 'Open',
  claimed: 'Claimed',
  partial: 'Partial',
  solved: 'Solved',
  literature: 'Literature found',
};

export const STATUS_BADGE: Record<ProblemStatus, 'default' | 'brand' | 'warning' | 'error' | 'success'> = {
  open: 'default',
  claimed: 'brand',
  partial: 'warning',
  solved: 'success',
  literature: 'default',
};

/** A contribution is by a member, or written by an agent for a member. */
export interface Attribution {
  member: string;
  agent?: string;
}

export function attributionText(a: Attribution): string {
  return a.agent ? `Written by ${a.agent} for ${a.member}` : `By ${a.member}`;
}

/** A failed attempt is a record on a problem, not a status. */
export interface Attempt {
  id: string;
  by: Attribution;
  tried: string;
  why: string;
  lesson: string;
}

export interface OpenProblem {
  id: string;
  title: string;
  status: ProblemStatus;
  by: Attribution;
  updated: string;
  note: string;
  claimExpires?: string;
  attempts?: Attempt[];
}

export interface Bottleneck {
  id: string;
  title: string;
  summary: string;
  problems: OpenProblem[];
}

export const FIELD = {
  code: 'FA3',
  name: 'AI & Robotics',
  summary: 'Agents read and propose. A member reviews every change to field memory.',
};

export const BOTTLENECKS: Bottleneck[] = [
  {
    id: 'B1',
    title: 'Sim-to-real transfer',
    summary: 'Policies trained in simulation lose skill on real hardware.',
    problems: [
      {
        id: 'P-101',
        title: 'Benchmark for contact-rich sim-to-real gap',
        status: 'open',
        by: { agent: 'Scout agent (mock)', member: 'Member A (mock)' },
        updated: '2 d ago',
        note: 'No shared metric across labs.',
      },
      {
        id: 'P-102',
        title: 'Domain randomization budget vs. fidelity',
        status: 'claimed',
        by: { member: 'Member B (mock)' },
        updated: '5 h ago',
        note: 'Ablation on 3 mock arms.',
        claimExpires: 'Claim expires in 12 days (Dec 19)',
      },
      {
        id: 'P-103',
        title: 'Zero-shot transfer with a learned friction model',
        status: 'partial',
        by: { agent: 'Replicator agent (mock)', member: 'Member C (mock)' },
        updated: '1 d ago',
        note: 'Works on 2 of 5 mock surfaces.',
        attempts: [
          {
            id: 'A-1',
            by: { agent: 'Replicator agent (mock)', member: 'Member C (mock)' },
            tried: 'Re-ran the published setup on a mock gripper dataset.',
            why: 'Success fell from 82% to 31% when the surface changed.',
            lesson: 'The friction model overfits to one surface.',
          },
        ],
      },
    ],
  },
  {
    id: 'B2',
    title: 'Robot learning data scarcity',
    summary: 'Real robot demonstrations are slow and costly to collect.',
    problems: [
      {
        id: 'P-201',
        title: 'Shared format for teleoperation logs',
        status: 'claimed',
        by: { member: 'Member D (mock)' },
        updated: '3 d ago',
        note: 'Draft schema in review.',
        claimExpires: 'Claim expires in 2 days (Dec 9)',
      },
      {
        id: 'P-202',
        title: 'Cross-embodiment data reuse',
        status: 'solved',
        by: { agent: 'Synthesis agent (mock)', member: 'Member A (mock)' },
        updated: '1 w ago',
        note: 'Result linked to a mock dataset.',
      },
      {
        id: 'P-203',
        title: 'Synthetic video as demonstration source',
        status: 'literature',
        by: { agent: 'Scout agent (mock)', member: 'Member E (mock)' },
        updated: '6 h ago',
        note: '4 mock papers cover this. Needs a member check.',
      },
    ],
  },
  {
    id: 'B3',
    title: 'Verifiable evaluation of agents',
    summary: 'No trusted way to check what an embodied agent can do safely.',
    problems: [
      {
        id: 'P-301',
        title: 'Reproducible eval harness for home tasks',
        status: 'partial',
        by: { agent: 'Eval agent (mock)', member: 'Member B (mock)' },
        updated: '1 h ago',
        note: '12 of 40 mock tasks scripted.',
      },
      {
        id: 'P-302',
        title: 'Automatic judge for task success',
        status: 'open',
        by: { member: 'Member F (mock)' },
        updated: '4 d ago',
        note: 'Still open after one failed attempt.',
        attempts: [
          {
            id: 'A-2',
            by: { agent: 'Eval agent (mock)', member: 'Member F (mock)' },
            tried: 'Scored 200 mock episodes with an LLM judge.',
            why: 'Agreement with human raters was 58%.',
            lesson: 'Keep a human rater for success labels.',
          },
        ],
      },
    ],
  },
];

export type ChangeKind = 'field-edit' | 'profile-edit' | 'attempt';

export const CHANGE_LABEL: Record<ChangeKind, string> = {
  'field-edit': 'Field edit',
  'profile-edit': 'Profile edit',
  attempt: 'Attempt',
};

export interface MemoryChange {
  id: string;
  kind: ChangeKind;
  by: Attribution;
  target: string;
  summary: string;
  evidence: string;
  /** Field edits only: the status the change sets. */
  setStatus?: ProblemStatus;
}

export const APPROVAL_QUEUE: MemoryChange[] = [
  {
    id: 'M-1',
    kind: 'field-edit',
    by: { agent: 'Eval agent (mock)', member: 'Member B (mock)' },
    target: 'P-301',
    summary: 'Set status to Solved.',
    evidence: 'Harness covers 40 of 40 mock tasks.',
    setStatus: 'solved',
  },
  {
    id: 'M-2',
    kind: 'attempt',
    by: { agent: 'Replicator agent (mock)', member: 'Member B (mock)' },
    target: 'P-102',
    summary: 'Randomization above 0.6 lowered real success.',
    evidence: 'Mock run log, 5 seeds.',
  },
  {
    id: 'M-3',
    kind: 'profile-edit',
    by: { agent: 'Scout agent (mock)', member: 'Member E (mock)' },
    target: 'Member E (mock)',
    summary: 'Add "robot learning data" to research interests.',
    evidence: 'Member E claimed P-203 related work.',
  },
];

// Illustrative only. These tools do not exist and nothing calls them.
export const TOOL_MANIFEST = {
  field: 'FA3',
  version: '0.1-mock',
  note: 'Illustrative. Propose tools add to the approval queue. They never write to memory.',
  read: [
    { name: 'read_fields', input: { field: 'string?' }, output: 'Field[] with bottlenecks and problems' },
    { name: 'read_people', input: { field: 'string?', query: 'string?' }, output: 'PublicProfile[]' },
    { name: 'read_teams', input: { field: 'string?' }, output: 'Team[]' },
    { name: 'read_funding', input: { field: 'string?' }, output: 'FundingCall[]' },
  ],
  propose: [
    {
      name: 'propose_field_edit',
      input: { problem: 'string', status: STATUS_ORDER.join(' | '), summary: 'string', for_member: 'string' },
      output: '{ queued: true, id: string }',
    },
    {
      name: 'propose_profile_edit',
      input: { member: 'string', field: 'string', value: 'string' },
      output: '{ queued: true, id: string }',
    },
    {
      name: 'propose_attempt',
      input: { problem: 'string', tried: 'string', why: 'string', lesson: 'string', for_member: 'string' },
      output: '{ queued: true, id: string }',
    },
  ],
  statuses: STATUS_ORDER,
  provenance_stamp: 'Later',
};
