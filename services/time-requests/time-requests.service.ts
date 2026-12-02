import { customFetch } from '@/utils/fetch-wrapper';

interface CreateTimeRequestInput {
  targetMemberUid: string;
  message: string;
}

export async function createTimeRequest(input: CreateTimeRequestInput): Promise<{ uid: string }> {
  const response = await customFetch(
    `${process.env.DIRECTORY_API_URL}/v1/time-requests`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    },
    true,
  );

  if (!response?.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return response.json();
}

async function readErrorMessage(response: Response | undefined): Promise<string> {
  const body = await response?.json().catch(() => null);
  const message = body?.message;

  if (typeof message === 'string' && message.trim()) {
    return message.trim();
  }

  return 'The request could not be sent. Try again.';
}
