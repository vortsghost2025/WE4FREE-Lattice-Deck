import { NextResponse } from 'next/server';
import { fetchMessages, createMessage } from '@/lib/services/dataAdapter';
import type { SendMessageRequest } from '@/lib/services/dataAdapter';
import { syncHeadlessData } from '@/lib/services/headless-sync';

export const dynamic = 'force-dynamic';

export async function GET() {
  const data = fetchMessages();
  const headless = syncHeadlessData();
  return NextResponse.json({
    ...data,
    _provenance: headless.provenance,
    _observedAt: new Date().toISOString(),
  });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as SendMessageRequest | null;
  if (!body) return NextResponse.json({ error: 'Invalid body' }, { status: 400 });

  const result = createMessage(body);
  return NextResponse.json(result, { status: 201 });
}