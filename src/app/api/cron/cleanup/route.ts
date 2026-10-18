import { NextResponse } from 'next/server';
import { runMaintenanceCleanup } from '@/lib/cron-jobs';
import { logger } from '@/lib/logger';

const CRON_SECRET = process.env.CRON_SECRET || 'barakaup-cron-secret-pilot-2026';

function isAuthorized(request: Request): boolean {
  const headerSecret = request.headers.get('x-cron-secret');
  const authHeader = request.headers.get('authorization');
  const { searchParams } = new URL(request.url);
  const querySecret = searchParams.get('secret');

  if (headerSecret === CRON_SECRET || querySecret === CRON_SECRET) {
    return true;
  }
  if (authHeader && authHeader === `Bearer ${CRON_SECRET}`) {
    return true;
  }
  return false;
}

/**
 * POST /api/cron/cleanup
 * Maintenance endpoint triggered by external cron, node-cron, or Docker cron.
 */
export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized: Invalid cron secret' }, { status: 401 });
  }

  try {
    const summary = await runMaintenanceCleanup();
    logger.info('Cron maintenance completed', {
      expiredHoldsReleased: summary.expiredHoldsReleased,
      listingsAutoClosed: summary.listingsAutoClosed,
      noShowOrdersMarked: summary.noShowOrdersMarked,
    });

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      summary,
    });
  } catch (err: unknown) {
    logger.error('Cron maintenance failed', err);
    return NextResponse.json({ error: 'Maintenance run failed' }, { status: 500 });
  }
}

export async function GET(request: Request) {
  return POST(request);
}
