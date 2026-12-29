import { useMutation } from '@tanstack/react-query';
import { customFetch, getUserCredentialsInfo } from '@/utils/fetch-wrapper';
import { hasSession } from '@/utils/third-party.helper';

/**
 * DTO for tracking a single analytics event
 * Matches backend TrackEventDto
 */
export interface TrackEventDto {
  name: string;
  distinctId: string;
  properties?: Record<string, any>;
}

// Legacy interface for backward compatibility
export interface AnalyticsEventData extends TrackEventDto {}

// Common properties interface for convenience
export interface AnalyticsEventProperties {
  eventId?: string;
  userId?: string;
  userEmail?: string;
  sessionId?: string;
  anonymousId?: string;
  path?: string;
  referrer?: string;
  ts?: string;
  label?: string;
  [key: string]: any; // Allow additional custom properties
}

export async function resolveOptionalAnalyticsAuthHeader(): Promise<Record<string, string>> {
  if (!hasSession()) {
    return {};
  }
  const { newAuthToken } = await getUserCredentialsInfo();
  const token = typeof newAuthToken === 'string' && newAuthToken.trim() ? newAuthToken.trim() : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function reportAnalyticsEvent(data: TrackEventDto): Promise<boolean> {
  const url = `${process.env.DIRECTORY_API_URL}/analytics/track`;
  const authHeader = await resolveOptionalAnalyticsAuthHeader();

  const response = await customFetch(
    url,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeader,
      },
      body: JSON.stringify(data),
    },
    false, // Optional auth: attach token when signed in without triggering guest sign-out
  );

  if (!response?.ok) {
    throw new Error('Failed to report analytics event');
  }

  return true;
}

export function useReportAnalyticsEvent() {
  return useMutation({
    mutationFn: reportAnalyticsEvent,
    onError: (error) => {
      console.error('Failed to report analytics event:', error);
    },
  });
}
