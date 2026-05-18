import { NextResponse } from 'next/server';
import { fetchLanes } from '@/lib/services/dataAdapter';
import { syncHeadlessData } from '@/lib/services/headless-sync';

export const dynamic = 'force-dynamic';

export async function GET() {
  const data = fetchLanes();
  const headless = syncHeadlessData();
  return NextResponse.json({
    ...data,
    _provenance: headless.provenance,
    _observedAt: new Date().toISOString(),
  });
}