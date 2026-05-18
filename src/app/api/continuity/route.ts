import { NextResponse } from 'next/server';
import { fetchContinuity } from '@/lib/services/dataAdapter';
import { syncHeadlessData } from '@/lib/services/headless-sync';
import type { ContinuityResponse } from '@/lib/contracts/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  const data = fetchContinuity();
  const headless = syncHeadlessData();
  const response: ContinuityResponse = {
    ...data,
    _provenance: headless.provenance,
    _observedAt: new Date().toISOString(),
  };
  return NextResponse.json(response);
}