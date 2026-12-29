// Mock data only. Every name and team here is invented for the prototype.

/**
 * Who is looking at the team profile (review band).
 *  - member: on the team, no edit rights; can request them.
 *  - pending: the same member after sending a request.
 *  - approved: the same member after the request is approved; now a team admin.
 *  - team-admin: Rowan, who already is one; reviews requests.
 *  - directory-admin: PL ops (RBAC directory.admin.full); reviews requests too.
 */
export type Viewer = 'member' | 'pending' | 'approved' | 'team-admin' | 'directory-admin';

export const VIEWERS: [Viewer, string][] = [
  ['member', 'Member'],
  ['pending', 'Member, request sent'],
  ['approved', 'Member, approved'],
  ['team-admin', 'Team admin'],
  ['directory-admin', 'Directory admin'],
];

/** The team, in the shape team-profile's TeamDetailsView / TeamContactView read (as f1-who-viewed's acmeTeam). */
export const MOCK_TEAM = {
  id: 'mock-team-kestrel',
  name: 'Kestrel Works',
  shortDescription: 'Open tooling for verifiable climate data.',
  longDescription:
    '<p>Kestrel Works builds pipelines that publish sensor and satellite climate data to decentralized storage, so anyone can check where a number came from.</p>',
  website: 'https://kestrel.example',
  twitter: 'https://twitter.com/kestrel',
  fundingStage: { title: 'Seed' },
  isFund: false,
  industryTags: [
    { uid: 'i-k-1', title: 'Climate' },
    { uid: 'i-k-2', title: 'Data' },
  ],
  membershipSources: [],
  communityAffiliations: [],
  technologies: [],
  teamFocusAreas: [],
};

export const MOCK_FACTS = { foundedYear: 2023, teamSize: '2–10', location: 'Lisbon, Portugal' };

/** The shape the production member cards read (MemberCardBase, SkillsList). */
export interface MockMember {
  id: string;
  name: string;
  role: string;
  /** The production card reads this field. Always off: there is no Team Lead. */
  teamLead: false;
  mainTeam: { id: string; name: string; role: string };
  teams: { id: string; name: string; role: string; mainTeam: boolean; teamLead: boolean }[];
  location: { city?: string; country?: string };
  skills: { uid: string; title: string }[];
  openToWork: boolean;
  officeHours: string | null;
  ohStatus: 'OK' | null;
  scheduleMeetingCount: number;
}

function member(id: string, name: string, role: string, skills: string[]): MockMember {
  return {
    id,
    name,
    role,
    teamLead: false,
    mainTeam: { id: MOCK_TEAM.id, name: MOCK_TEAM.name, role },
    teams: [{ id: MOCK_TEAM.id, name: MOCK_TEAM.name, role, mainTeam: true, teamLead: false }],
    location: {},
    skills: skills.map((title, i) => ({ uid: `${id}-s${i}`, title })),
    openToWork: false,
    officeHours: null,
    ohStatus: null,
    scheduleMeetingCount: 0,
  };
}

/** A team admin; reviews requests. */
export const ADMIN = member('mock-lead', 'Rowan Ellery', 'Founder & CEO', ['Leadership']);
/** The member who asks for edit access (the viewer in the member / pending / approved views). */
export const REQUESTER = member('mock-requester', 'Ines Varga', 'Operations Manager', ['Operations', 'Hiring']);

export const OTHER_MEMBERS = [
  member('mock-m2', 'Leo Marchetti', 'Designer', ['Product Design']),
  member('mock-m3', 'Ada Okafor', 'Engineer', ['Rust', 'Networking']),
];

/** The second team admin. */
export const SECOND_ADMIN = OTHER_MEMBERS[1];

/** Directory members who are not on the team: the people "Add New" can pick. */
export const DIRECTORY_MEMBERS = [
  member('mock-d1', 'Tomas Lindqvist', 'Product Manager', ['Product Management']),
  member('mock-d2', 'Priya Raman', 'Protocol Researcher', ['Cryptography']),
  member('mock-d3', 'Noor Haddad', 'Community Lead', ['Community']),
  member('mock-d4', 'Caleb Stone', 'Engineer', ['Go', 'Databases']),
];
