/**
 * Whether a team form changed the job referral address. A form sends `jobReferEmail` only then (LAB-3818): the address
 * the form started with is not the viewer's edit. An address that was cleared is a change, sent as an empty text.
 */
export const isJobReferEmailChanged = (sent: unknown, initial?: string | null) =>
  typeof sent === 'string' && sent.trim() !== (initial?.trim() ?? '');
