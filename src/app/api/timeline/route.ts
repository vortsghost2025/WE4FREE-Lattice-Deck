import { NextResponse } from 'next/server';
import { fetchTimeline } from '@/lib/services/dataAdapter';
import { syncHeadlessData } from '@/lib/services/headless-sync';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const hours = parseInt(searchParams.get('hours') || '48');
  const lane = searchParams.get('lane');
  const type = searchParams.get('type');

  const data = fetchTimeline(hours, lane as any || undefined, type as any || undefined);
  const headless = syncHeadlessData();

  return NextResponse.json({
    ...data,
    _provenance: headless.provenance,
    _observedAt: new Date().toISOString(),
  });
}