import { NextResponse } from 'next/server';

export function upstreamError(status?: number, retryAfter?: string | null): NextResponse {
  if (status === 401) return NextResponse.json({ error: 'Sign in to continue' }, { status });
  if (status === 403) return NextResponse.json({ error: 'Access denied' }, { status });
  if (status === 404) return NextResponse.json({ error: 'Not found' }, { status });
  if (status === 400 || status === 422)
    return NextResponse.json({ error: 'Check your input and try again' }, { status });
  if (status === 409) return NextResponse.json({ error: 'The action conflicts with the current state' }, { status });
  if (status === 429) {
    const validRetryAfter =
      retryAfter &&
      (/^\d{1,10}$/.test(retryAfter) ||
        (/^[A-Za-z0-9,: ]{1,40}$/.test(retryAfter) && Number.isFinite(Date.parse(retryAfter))));
    return NextResponse.json(
      { error: 'Too many requests' },
      { status, headers: validRetryAfter ? { 'Retry-After': retryAfter } : undefined },
    );
  }
  if (status && status >= 400 && status < 500) {
    return NextResponse.json({ error: 'The request could not be completed' }, { status });
  }
  console.error('[PLAA upstream] request failed', { status: status ?? 'unavailable' });
  return NextResponse.json({ error: 'PLAA service is temporarily unavailable' }, { status: 502 });
}

const kudosMessages = new Set([
  'You cannot give kudos to yourself',
  'Not enough points remaining in your round budget',
  'Kudos not found',
  'Only the original giver may edit this kudos',
  'This kudos has been finalized and can no longer be edited',
  'You are not an eligible member of the Alignment Asset program',
  'Recipient is not an eligible member',
  'Recipient is not active in the Directory',
  'No active round is open for kudos',
  'Could not verify the recipient with the Directory. Please try again.',
  'points must be a multiple of 10',
]);

export function kudosUpstreamError(status: number, data: unknown, retryAfter?: string | null): NextResponse {
  if (status === 429 || (status >= 500 && status !== 503)) return upstreamError(status, retryAfter);
  const message = data && typeof data === 'object' && 'message' in data ? data.message : undefined;
  if (typeof message === 'string' && kudosMessages.has(message)) {
    return NextResponse.json({ message }, { status });
  }
  return upstreamError(status, retryAfter);
}

const feedbackMessages = new Set([
  'A duplicate must point at a different item',
  'A duplicate must point at an item that is visible to everyone who sees it',
  'Canonical item not found',
  'Comment not found',
  'Feedback item not found',
  'Only the author can delete this comment',
  'Only the author can edit this item',
  'This action is available to PLAA feedback admins only',
  'This item already has a Linear issue',
  'This item can no longer be edited',
  'This item is a duplicate; comment on the canonical item instead',
  'Voting is closed for this item',
  'This is available to PL Alignment Asset members only',
  "You've hit today's submission limit. Try again tomorrow.",
  "You've posted a lot of comments in the last hour. Try again later.",
]);

const feedbackMessagePatterns = [
  /^You've used all \d+ of your upvotes\. Remove one to vote for this instead\.$/,
  /^Screenshot \d+ (is empty|is larger than 5 MB|must be a PNG, JPG, or WebP image)$/,
  /^At most \d+ screenshots are allowed$/,
];

const isFeedbackMessage = (message: string) =>
  feedbackMessages.has(message) || feedbackMessagePatterns.some((pattern) => pattern.test(message));

export function feedbackUpstreamError(status: number, data: unknown, retryAfter?: string | null): NextResponse {
  const fallback = upstreamError(status, retryAfter);
  const message = data && typeof data === 'object' && 'message' in data ? data.message : undefined;
  if (status >= 500 || typeof message !== 'string' || !isFeedbackMessage(message)) return fallback;
  const validRetryAfter = fallback.headers.get('Retry-After');
  return NextResponse.json(
    { message },
    { status, headers: validRetryAfter ? { 'Retry-After': validRetryAfter } : undefined },
  );
}
