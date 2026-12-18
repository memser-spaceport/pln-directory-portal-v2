/**
 * Event contributors at production's scale (2026-12-10, "on the original page there are about 50+
 * teams no?" and a screenshot of /events/contributors' wall of ~130 faces). The first mock had 8
 * teams and 19 people, which hid the question every list here has to answer: what happens when
 * there are many. Lengths and counts follow production. People's names are invented; the teams are Demo Day's backers plus the event hosts.
 */

import { LOGOS } from '@/components/common/LogosGrid/constants';

export type ContributorRole = 'host' | 'speaker' | 'sponsor';

export interface MockPerson {
  uid: string;
  name: string;
  photo: string;
  /** Events per role in the last 12 months; a person can hold more than one role. */
  hosted: number;
  spoke: number;
  sponsored: number;
}

/* Real photos for people (2026-12-10, "for users use real photos/avatars please"): pravatar's
   portraits, as the team-profile and job-board mocks use.
   2026-12-15, "Why we still have this strange avatars": cycling through all 70 drew the set's
   odd ones (two people in one frame, a pulled face, joke glasses, children, shirtless, a camera
   over the face). Only these: one adult, facing the camera, no props or sunglasses, the kind
   of photo a member puts on a profile.
   Same day, "They are too informal still": pravatar is lifestyle photography (scarves, hoodies,
   outdoor light, posing), so even its plainest read as social, not professional. Now
   randomuser.me's portraits, which are profile pictures, hand-picked for the formal ones: head
   and shoulders, plain or office background, looking at the camera, collared or neat top.
   The photo follows the first name (a "Lucas" never wears a woman's face), and the index
   steps through that set by first and last name (i * 7 + j * 3), so people near each other in
   the list or the People card mosaic never share a face. */
/* 2026-12-16: men/52, women/51 and women/58 were the same files as 18, 48 and 23, so a face repeated. */
const WOMEN = [2, 4, 6, 14, 17, 23, 26, 27, 43, 44, 48, 65, 52, 53, 79, 59];
const MEN = [1, 7, 9, 13, 14, 18, 20, 24, 29, 30, 33, 37, 46, 49, 11, 56];
const FEMALE_FIRST = new Set(['Nadia', 'Olga', 'Priya', 'Hana', 'Ines', 'Amara']);
export const personPhoto = (index: number, female: boolean) => {
  const set = female ? WOMEN : MEN;
  return `https://randomuser.me/api/portraits/${female ? 'women' : 'men'}/${set[index % set.length]}.jpg`;
};

const FIRST = ['Aadarsh', 'Nadia', 'Olga', 'Theo', 'Priya', 'Marco', 'Hana', 'Tomás', 'Lucas', 'Ines', 'Kenji', 'Amara', 'Felix'];
const LAST = ['Moreau', 'Haddad', 'Petrova', 'Larsson', 'Nair', 'Bianchi', 'Sato', 'Reyes', 'Okafor', 'Lindqvist'];

/* About 130 people: most spoke once, some hosted, a few sponsored, some did two of these. */
export const PEOPLE: MockPerson[] = FIRST.flatMap((first, i) =>
  LAST.map((last, j) => {
    const n = i * LAST.length + j;
    const hosted = n % 5 === 0 ? (n % 3) + 1 : 0;
    const sponsored = n % 9 === 0 ? 1 : 0;
    const spoke = n % 5 !== 0 || n % 4 === 0 ? (n % 7 === 0 ? 2 : 1) : 0;
    return { uid: `${first}-${last}`.toLowerCase(), name: `${first} ${last}`, photo: personPhoto(i * 7 + j * 3, FEMALE_FIRST.has(first)), hosted, spoke, sponsored };
  }),
).filter((p) => p.hosted + p.spoke + p.sponsored > 0);

/* Teams beyond the ones hosting the mock events: Demo Day's backers, from the very files its logo
   wall draws (LogosGrid's LOGOS), in its order (2026-12-10, "can you put logos exactly the same as on
   demo day?"). Mock: they sponsored or spoke. The angels in that list (Juan Benet, Vitalik Buterin …)
   are people, so they are not teams here, and no real person is given made-up credits. */
const ANGELS = ['JuanBenet', 'BalajiSrinivasan', 'VitalikButerin', 'AnatolyYakovenko', 'JustinKan', 'ChrisLarsen'];
const fileName = (path: string) => path.replace('/icons/demoday/landing/logos/', '').replace('.svg', '');
/** "PanteraCapital" → "Pantera Capital", "GGVCapital" → "GGV Capital" (the tooltip's name). */
const readable = (file: string) => file.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/([A-Z])([A-Z][a-z])/g, '$1 $2');

const DEMO_DAY = LOGOS.map((path) => ({ path, file: fileName(path) })).filter(
  ({ file }) => !ANGELS.includes(file) && file !== 'Placeholder',
);

const LOGO_BY_NAME: Record<string, string> = Object.fromEntries(
  DEMO_DAY.map(({ path, file }) => [file === 'Protocol Labs' ? file : readable(file), path]),
);

export const TAIL_TEAMS: { name: string; spoke: number; sponsored: number }[] = DEMO_DAY.filter(
  ({ file }) => file !== 'Protocol Labs',
).map(({ file }, i) => ({ name: readable(file), spoke: i % 3 === 0 ? 1 : 0, sponsored: i % 3 === 0 ? 0 : (i % 2) + 1 }));

/** The team's Demo Day logo file, or null: then the wall sets its name in type. */
export const teamWallLogo = (name: string): string | null => LOGO_BY_NAME[name] ?? null;
