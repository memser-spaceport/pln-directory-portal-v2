/** Mock data for Settings › Email Preferences. Nothing here is fetched. */

export type DigestOption = {
  label: string;
  value: 'no_digest' | 'daily_digest' | 'weekly_digest';
  description: string;
};

/** Production ForumDigest's options, verbatim. */
export const DIGEST_OPTIONS: DigestOption[] = [
  { label: 'No Digest', value: 'no_digest', description: 'Don’t receive digest emails.' },
  { label: 'Daily Digest', value: 'daily_digest', description: 'A summary of what’s new every day.' },
  { label: 'Weekly Digest', value: 'weekly_digest', description: 'A summary of what’s new every week.' },
];

/**
 * The member's settings on arrival from the email's Unsubscribe: Suggested actions already off,
 * everything else as a typical member has it.
 */
export const mockPreferences = {
  digest: DIGEST_OPTIONS[2],
  forumActivity: true,
  networkNews: true,
  newsletter: true,
  demoDay: true,
  suggestedActions: false,
  showInvestorProfile: false,
};
