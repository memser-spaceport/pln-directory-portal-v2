import fs from 'fs';
import path from 'path';
import { render, screen } from '@testing-library/react';

import { RolesSection } from '@/components/page/home/HomeV2/RolesSection';
import type { IHomeRole } from '@/types/home.types';

jest.mock('@/services/member-signals/member-signals.service', () => ({ recordMemberSignal: jest.fn() }));
jest.mock('@/analytics/home.analytics', () => ({
  useHomeAnalytics: () => ({ onRoleClicked: jest.fn(), onSeeAllClicked: jest.fn() }),
}));

/** LAB-3693: the team and location line under a rail title is cut with "…", and shows the whole line on hover. */
const role = (over: Partial<IHomeRole>): IHomeRole =>
  ({
    uid: 'job-1',
    title: 'Business Development Manager',
    teamUid: 'team-1',
    teamName: 'Lighthouse',
    teamLogoUrl: null,
    location: 'Greater Melbourne Area, Greater Sydney Area',
    applyUrl: 'https://jobs.example.com/1',
    ...over,
  }) as IHomeRole;

describe('the rail meta line (LAB-3693)', () => {
  it('puts the whole team and location line in a hover title', () => {
    render(<RolesSection roles={[role({})]} total={1} signedIn />);
    const line = screen.getByText('Lighthouse · Greater Melbourne Area, Greater Sydney Area');
    expect(line.getAttribute('title')).toBe('Lighthouse · Greater Melbourne Area, Greater Sydney Area');
  });

  it('shows the team alone when the role names no location', () => {
    render(<RolesSection roles={[role({ location: '' })]} total={1} signedIn />);
    expect(screen.getByText('Lighthouse').getAttribute('title')).toBe('Lighthouse');
  });

  // jsdom applies no SCSS, so the cut itself is checked in the stylesheet.
  it('cuts the line with an ellipsis inside the rail text column', () => {
    const scss = fs.readFileSync(path.join(process.cwd(), 'components/page/home/HomeV2/HomeV2.module.scss'), 'utf8');
    const rule = scss.match(/\.jobText > \.roleLocation \{([^}]*)\}/)?.[1] ?? '';
    expect(rule).toMatch(/overflow:\s*hidden/);
    expect(rule).toMatch(/text-overflow:\s*ellipsis/);
  });
});
