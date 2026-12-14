/* LAB-3603 mock data. No real teams, members, links or API data. */

export type JobStatus = 'LIVE' | 'IN_REVIEW';
export type JobSource = 'Job Board' | 'Team page' | 'LabOS Agent' | 'LabOS MCP';

export interface MockTeam {
  uid: string;
  name: string;
  initials: string;
}

export interface MockJob {
  uid: string;
  teamUid: string;
  title: string;
  category: string;
  seniority?: string;
  workMode?: string;
  location?: string;
  applyUrl?: string;
  description: string;
  status: JobStatus;
  source?: JobSource;
  postedLabel: string;
}

export const MOCK_TEAMS: MockTeam[] = [
  { uid: 'team-alpha', name: 'Mock Team Alpha', initials: 'MA' },
  { uid: 'team-beta', name: 'Mock Team Beta', initials: 'MB' },
  { uid: 'team-gamma', name: 'Mock Team Gamma', initials: 'MG' },
];

export const CATEGORIES = ['Engineering', 'Design', 'Product', 'Operations', 'Research'];
export const SENIORITY = ['Junior', 'Mid-level', 'Senior', 'Lead'];
export const WORK_MODES = ['Remote', 'Hybrid', 'On-site'];

export const MOCK_JOBS: MockJob[] = [
  {
    uid: 'job-1',
    teamUid: 'team-alpha',
    title: 'Mock Protocol Engineer',
    category: 'Engineering',
    seniority: 'Senior',
    workMode: 'Remote',
    location: 'Remote',
    description: 'Mock description.',
    status: 'LIVE',
    postedLabel: '3d ago',
  },
  {
    uid: 'job-2',
    teamUid: 'team-alpha',
    title: 'Mock Product Designer',
    category: 'Design',
    workMode: 'Hybrid',
    location: 'Mock City',
    description: 'Mock description.',
    status: 'LIVE',
    postedLabel: '1w ago',
  },
  {
    uid: 'job-3',
    teamUid: 'team-alpha',
    title: 'Mock Developer Advocate',
    category: 'Operations',
    description: 'Mock description.',
    status: 'IN_REVIEW',
    source: 'Job Board',
    postedLabel: 'Submitted 1d ago',
  },
  {
    uid: 'job-4',
    teamUid: 'team-beta',
    title: 'Mock Research Scientist',
    category: 'Research',
    seniority: 'Lead',
    description: 'Mock description.',
    status: 'LIVE',
    postedLabel: '2d ago',
  },
  {
    uid: 'job-5',
    teamUid: 'team-beta',
    title: 'Mock Data Engineer',
    category: 'Engineering',
    description: 'Mock description.',
    status: 'IN_REVIEW',
    source: 'LabOS MCP',
    postedLabel: 'Submitted 4h ago',
  },
  {
    uid: 'job-6',
    teamUid: 'team-gamma',
    title: 'Mock Operations Lead',
    category: 'Operations',
    workMode: 'On-site',
    description: 'Mock description.',
    status: 'IN_REVIEW',
    source: 'LabOS Agent',
    postedLabel: 'Submitted 2h ago',
  },
];

/* The mock Telegram destination is a prototype assumption (LAB-3603 open question). */
export const MOCK_TELEGRAM_CHAT = 'Asks (mock)';
