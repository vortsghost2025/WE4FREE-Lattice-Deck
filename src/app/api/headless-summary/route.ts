import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

export async function GET() {
  const summaryPath = path.resolve(process.cwd(), '..', 'WE4FREE-Control-Plane', 'headless-observations', 'latest-summary.json');

  try {
    if (!fs.existsSync(summaryPath)) {
      return NextResponse.json(
        { error: 'Summary file not found', path: summaryPath },
        { status: 404 }
      );
    }
    const raw = fs.readFileSync(summaryPath, 'utf-8');
    const data = JSON.parse(raw);
    return NextResponse.json({
      ...data,
      _provenance: 'LIVE',
      _source: summaryPath,
      _generated_at: data.generated_at_iso || new Date().toISOString(),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json(
      { error: 'Failed to read summary', detail: message },
      { status: 500 }
    );
  }
}
