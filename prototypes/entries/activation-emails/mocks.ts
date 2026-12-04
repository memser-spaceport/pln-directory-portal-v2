/**
 * Mock data for the activation emails. Nothing here is fetched.
 *
 * Numbers are the Nov 30 PostHog pull: the group is everyone who viewed a Teams
 * page Oct 1–31 and clicked inside that window; "gone" means no events at all
 * Oct 31–Nov 30.
 */

export type ContactChannel = 'email' | 'telegram' | 'linkedin' | 'website';

export type TeamContact = { channel: ContactChannel; label: string; value: string };

export type TeamPerson = { id: string; name: string; role: string; avatar: string };

export const mockRecipient = { name: 'Devon Park', firstName: 'Devon' };

export const mockTeam = {
  name: 'Lattice Compute',
  initials: 'LC',
  shortDescription: 'Decentralised GPU compute for open-source model training.',
  tags: ['AI', 'Compute', 'Infrastructure'],
  /** Production's contact block: contactMethod first, then the social handles (KEY_TO_HANDLER). */
  contacts: [
    { channel: 'email', label: 'Email', value: 'hello@latticecompute.xyz' },
    { channel: 'telegram', label: 'Telegram', value: '@latticecompute' },
    { channel: 'linkedin', label: 'LinkedIn', value: 'linkedin.com/company/lattice-compute' },
    { channel: 'website', label: 'Website', value: 'latticecompute.xyz' },
  ] as TeamContact[],
  people: [
    {
      id: 'maya',
      name: 'Maya Okonkwo',
      role: 'Co-founder & CEO',
      avatar: 'https://i.pravatar.cc/96?img=47',
    },
    {
      id: 'tomas',
      name: 'Tomás Rivera',
      role: 'Co-founder & CTO',
      avatar: 'https://i.pravatar.cc/96?img=59',
    },
    {
      id: 'lena',
      name: 'Lena Fischer',
      role: 'Head of Partnerships',
      avatar: 'https://i.pravatar.cc/96?img=45',
    },
  ] as TeamPerson[],
};

export const mockMember = {
  name: 'Maya Okonkwo',
  firstName: 'Maya',
  role: 'Co-founder & CEO',
  team: 'Lattice Compute',
  location: 'Berlin, Germany',
  avatar: 'https://i.pravatar.cc/96?img=47',
  bio: 'Building open GPU markets for model training. Previously distributed systems at a cloud provider.',
  skills: ['Distributed systems', 'Fundraising', 'GPU infrastructure'],
};

export type EmailKey = 'contact' | 'member';

export const EMAIL_STATS: Record<
  EmailKey,
  { event: string; action: string; group: number; gone: number; back: number }
> = {
  contact: {
    event: 'team-detail-contact-clicked',
    action: 'clicked Contact on a team profile',
    group: 39,
    gone: 30,
    back: 9,
  },
  member: {
    event: 'team-detail-member-clicked',
    action: 'clicked a member on a team profile',
    group: 40,
    gone: 29,
    back: 11,
  },
};
