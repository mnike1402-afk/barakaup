import { NextResponse } from 'next/server';
import { releaseExpiredCheckoutHolds } from '@/lib/cron-jobs';
import { logger } from '@/lib/logger';

const CRON_SECRET = process.env.CRON_SECRET || 'barakaup-cron-secret-pilot-2026';

export async function POST(request: Request) {
  const headerSecret = request.headers.get('x-cron-secret');
  const authHeader = request.headers.get('authorization');
  const { searchParams } = new URL(request.url);
  const querySecret = searchParams.get('secret');

  const isAuthed =
    headerSecret === CRON_SECRET ||
    querySecret === CRON_SECRET ||
    (authHeader && authHeader === `Bearer ${CRON_SECRET}`);

  if (!isAuthed) {
    return NextResponse.json({ error: 'Unauthorized: Invalid cron secret' }, { status: 401 });
  }

  try {
    const releasedCount = await releaseExpiredCheckoutHolds();
    logger.info('Expired checkout holds released', { releasedCount });

    return NextResponse.json({
      success: true,
      releasedCount,
      timestamp: new Date().toISOString(),
    });
  } catch (err: unknown) {
    logger.error('Failed to release checkout holds', err);
    return NextResponse.json({ error: 'Failed to release holds' }, { status: 500 });
  }
}

export async function GET(request: Request) {
  return POST(request);
}
