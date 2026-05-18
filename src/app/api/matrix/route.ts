import { NextResponse } from 'next/server';
import { fetchMatrix } from '@/lib/services/dataAdapter';

export const dynamic = 'force-dynamic';

export async function GET() {
  const data = fetchMatrix();

  return NextResponse.json({
    ...data,
    _provenance: 'LIVE' as const,
    _observedAt: new Date().toISOString(),
  });
}
