import { kudosUpstreamError } from '@/app/api/plaa/_errors';
import { NextRequest, NextResponse } from 'next/server';
import { resolveAuthHeader } from '../../_auth';

export async function POST(request: NextRequest) {
  try {
    const authHeader = resolveAuthHeader(request);
    if (!authHeader) {
      return NextResponse.json({ error: 'Authorization header is required' }, { status: 401 });
    }

    const baseUrl = process.env.PLAA_API_URL;
    if (!baseUrl) {
      return NextResponse.json({ error: 'PLAA service is temporarily unavailable' }, { status: 500 });
    }

    const body = await request.text();

    const res = await fetch(`${baseUrl}/api/v1/kudos/community`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: authHeader },
      body,
    });

    const data = await res.json().catch(() => null);
    if (!res.ok) return kudosUpstreamError(res.status, data, res.headers?.get('retry-after'));
    return NextResponse.json(data, { status: res.status });
  } catch (error) {
    console.error('PLAA kudos submit proxy error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
