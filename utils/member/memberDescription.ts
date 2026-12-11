import { AI_BIO_NOTICE, memberBioText } from '@/utils/member-indexing';
import { memberSkillTitles } from '@/utils/member/memberSkillTags';

type MemberTeam = { id?: string; name?: string | null; role?: string | null };

/** Only what a signed-out visitor sees on the profile: no location, email, social handles or project contributions. */
export type MemberForDescription = {
  name: string;
  bio?: string | null;
  role?: string | null;
  mainTeam?: MemberTeam | null;
  teams?: MemberTeam[];
  skills?: Array<{ uid?: string; title: string }>;
  customSkills?: string[];
};

const MAX_SKILLS = 4;

/** A filler sentence this long that also states a fact is kept whole; a shorter one is dropped. */
const SHORT_SENTENCE = 90;

/** The filler an AI-written bio is built from: it lists skills and reads the same on thousands of profiles. */
const GENERIC =
  /\b(?:(?:(?:is|are)\s+(?:also\s+)?)?(?:experienced|skilled)\s+in|(?:has|have)\s+(?:also\s+)?(?:an?\s+(?:\w+\s+)?background|expertise|experience|skills)\s+in|(?:his|her|their)\s+skills\s+(?:are|include)|with\s+(?:an?\s+(?:\w+\s+)?background|expertise|experience|skills)\s+in)\b/i;
const VARIOUS_SKILLS = /\bvarious\s+skills\b/i;

const FACT_VERB =
  'is|are|was|has|have|had|held|holds|led|leads|drives|works|worked|serves|served|founded|contributes|contributed|focuses|specializes|completed';
const STATES_A_FACT = new RegExp(`\\b(?:${FACT_VERB})\\b`, 'i');
/** The sentence goes on to say something after the filler: "… in engineering and has contributed to IPFS". */
const FACT_AFTER_FILLER = new RegExp(`\\band\\s+(?:also\\s+)?((?:${FACT_VERB})\\b.*)$`, 'i');
const NAMES_A_PLACE = /\bat \p{Lu}/u;
/** What cutting the filler off leaves at the end: "Rohit is highly", then "…, where she" or "… and". */
const DANGLING_VERB = /\s+(?:is|are|was|has|have)(?:\s+(?:an?|not|also|very|\w+ly))*$/i;
const DANGLING_LINK =
  /[\s,]+(?:(?:where|which|while)(?:\s+\S+)?|(?:and|who|also|he|she|they)(?:\s+(?:and|who|also|he|she|they))*)?$/i;
/** "Ada is a professional" names no role. */
const NAMES_NO_ROLE = /\bis an? (?:\w+ )?professional$/i;

/** The next sentence starts here. "Dr." and initials end a sentence only when a pronoun follows. */
const SENTENCE_BREAK =
  /(?<=[.!?]["”')]?)\s+(?=(?:He|She|They|His|Her|Their)\s)|(?<=[.!?]["”')]?)(?<!\b(?:\p{Lu}|Dr|Mr|Mrs|Ms|Prof|St)\.)\s+(?=["“(]?\p{Lu})/u;

/** The team the profile header shows: the main team, or the only team. */
export function memberHeadlineTeam<T extends MemberTeam>(member: { mainTeam?: T | null; teams?: T[] }): T | null {
  return member.mainTeam ?? (member.teams?.length === 1 ? member.teams[0] : null);
}

function stripMarkdown(text: string): string {
  return text
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\*\*+/g, '')
    .replace(/(?<![\w*])\*(?=\S)([^*]*[^\s*])\*(?![\w*])/g, '$1')
    .replace(/(?<![\w@/])_{1,2}(?=[^\s_])([^_]*[^\s_])_{1,2}(?!\w)/g, '$1')
    .replace(/(?<!\w)`([^`]+)`(?!\w)/g, '$1')
    .replace(/(^|\s)(?:#{1,6}|\*)\s+/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/** What a sentence of an AI-written bio says besides the filler; "" when that is nothing. */
function withoutFiller(sentence: string): string {
  const generic = GENERIC.exec(sentence);
  if (!generic) return VARIOUS_SKILLS.test(sentence) ? '' : sentence;

  const before = sentence.slice(0, generic.index).trimEnd().replace(DANGLING_VERB, '').replace(DANGLING_LINK, '');
  const after = sentence.slice(generic.index + generic[0].length);
  const fact = FACT_AFTER_FILLER.exec(after)?.[1];
  // "He has a background in engineering and has contributed to IPFS." → "He has contributed to IPFS."
  if (fact && before) return `${before}${STATES_A_FACT.test(before) ? ' and' : ''} ${fact}`;
  if (
    sentence.length >= SHORT_SENTENCE &&
    !VARIOUS_SKILLS.test(sentence) &&
    (STATES_A_FACT.test(after) || NAMES_A_PLACE.test(after))
  ) {
    return sentence;
  }
  return STATES_A_FACT.test(before) && !NAMES_NO_ROLE.test(before) ? `${before}.` : '';
}

const words = (text: string) =>
  ` ${text
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()} `;

const mentions = (text: string, value: string) => words(text).includes(words(value));

/** A profile value fit for a sentence; "" for a placeholder such as the "--" some teams are named. */
function clean(value: string | null | undefined): string {
  const text = (value ?? '')
    .replace(/\s+/g, ' ')
    .replace(/[\s.,;]+$/, '')
    .trim();
  return /[\p{L}\p{N}]/u.test(text) ? text : '';
}

const endsWithRole = (sentence: string, role: string) =>
  words(sentence.replace(/ and team lead[.!?]?$/i, '')).endsWith(words(role));

/** Adds a whole fact after the text, or nothing when it does not fit in `max`. */
function append(text: string, fact: string, max: number): string {
  const joined = `${text}${/[\p{L}\p{N})]$/u.test(text) ? '.' : ''} ${fact}`;
  return joined.length <= max ? joined : text;
}

/**
 * A member's description for search results, link previews and JSON-LD (LAB-3587): the bio's text without markdown
 * marks and, for an AI-written bio (one that carries the AI notice), without its filler sentences; then the role, team
 * and skills the profile shows, where the text does not name them already. At most `max` characters.
 *
 * "" when there is nothing but a name. The visible bio does not change.
 */
export function memberDescription(member: MemberForDescription, max = 160): string {
  const name = clean(member.name);
  const headlineTeam = memberHeadlineTeam(member);
  const team = clean(headlineTeam?.name);
  const role = clean(headlineTeam?.role) || clean(member.role);
  const skills = memberSkillTitles(member).map(clean).filter(Boolean);

  let position = role || (team && `Member of ${team}`);
  if (role && team && !mentions(role, team)) position = `${role} at ${team}`;

  // The notice can be written with non-breaking spaces, as characters or entities.
  const isAiBio = (member.bio ?? '').replace(/&nbsp;|&#160;|&#xa0;|\s+/gi, ' ').search(AI_BIO_NOTICE) !== -1;
  // Again after `memberBioText`, which leaves a notice written with U+00A0 in the text.
  const bio = stripMarkdown(memberBioText(member.bio).replace(AI_BIO_NOTICE, ' '));
  let [opening, ...rest] = isAiBio ? bio.split(SENTENCE_BREAK).map(withoutFiller) : [bio];
  rest = rest.filter(Boolean);

  if (!opening) {
    if (!position && !rest.length && !skills.length) return '';
    // The sentence that named the member is gone or was never there, so the name starts the text.
    opening = position ? `${name}, ${role ? position : `member of ${team}`}.` : `${name}.`;
  } else if (isAiBio && role && team && !mentions(bio, team) && endsWithRole(opening, role)) {
    // "Ada is an Engineer." → "Ada is an Engineer at Akave.", rather than the role twice.
    opening = `${opening.replace(/[.!?]$/, '')} at ${team}.`;
  }

  let text = [opening, ...rest].join(' ');
  if (text.length > max) return `${text.slice(0, max - 1).trimEnd()}…`;

  if (position && !((!role || mentions(text, role)) && (!team || mentions(text, team)))) {
    text = append(text, `${position}.`, max);
  }
  const newSkills = skills.filter((skill) => !mentions(text, skill)).slice(0, MAX_SKILLS);
  for (let count = newSkills.length; count > 0; count--) {
    const withSkills = append(text, `Skills: ${newSkills.slice(0, count).join(', ')}.`, max);
    if (withSkills !== text) return withSkills;
  }
  return text;
}
