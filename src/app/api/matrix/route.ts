import { NextResponse } from 'next/server';
import { fetchMatrix } from '@/lib/services/dataAdapter';
import { syncHeadlessData } from '@/lib/services/headless-sync';

export const dynamic = 'force-dynamic';

export async function GET() {
  const data = fetchMatrix();
  const headless = syncHeadlessData();

  return NextResponse.json({
    ...data,
    _provenance: headless.provenance,
    _observedAt: new Date().toISOString(),
  });
}
