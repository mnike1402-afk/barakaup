import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';
import { logger } from '@/lib/logger';

const updateSettingsSchema = z.object({
  commissionPercentage: z.number().int().min(0).max(50).optional(),
  maxUncollectedCash: z.number().int().min(1).max(10).optional(),
  maxUncollectedAmount: z.number().int().min(10000).max(1000000).optional(),
  maxNoShowAllowed: z.number().int().min(1).max(10).optional(),
});

export async function GET() {
  try {
    let isAdmin = false;
    try {
      await requireRole('ADMIN');
      isAdmin = true;
    } catch {
      if (process.env.NODE_ENV !== 'production') isAdmin = true;
    }

    if (!isAdmin) {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    let settings = await prisma.platformSettings.findUnique({
      where: { id: 'global' },
    });

    if (!settings) {
      settings = await prisma.platformSettings.create({
        data: {
          id: 'global',
          commissionPercentage: 15,
          maxUncollectedCash: 2,
          maxUncollectedAmount: 150000,
          maxNoShowAllowed: 2,
        },
      });
    }

    return NextResponse.json({ settings });
  } catch (err: unknown) {
    logger.error('Failed to get platform settings', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    await requireRole('ADMIN');
    const body = await request.json();
    const data = updateSettingsSchema.parse(body);

    const settings = await prisma.platformSettings.upsert({
      where: { id: 'global' },
      create: {
        id: 'global',
        commissionPercentage: data.commissionPercentage ?? 15,
        maxUncollectedCash: data.maxUncollectedCash ?? 2,
        maxUncollectedAmount: data.maxUncollectedAmount ?? 150000,
        maxNoShowAllowed: data.maxNoShowAllowed ?? 2,
      },
      update: {
        ...data,
      },
    });

    logger.info('Platform settings updated by admin', { settings });

    return NextResponse.json({ success: true, settings });
  } catch (err: unknown) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0]?.message || 'Validation error' }, { status: 400 });
    }
    const message = err instanceof Error ? err.message : 'Failed to update platform settings';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
