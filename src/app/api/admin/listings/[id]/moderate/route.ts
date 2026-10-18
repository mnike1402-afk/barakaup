import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';

const moderateSchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED']),
  reason: z.string().optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireRole('ADMIN');
    const { id } = await params;
    const body = await request.json();
    const data = moderateSchema.parse(body);

    const updated = await prisma.listing.update({
      where: { id },
      data: { status: data.status },
    });

    await prisma.auditLog.create({
      data: {
        userId: admin.userId,
        action: data.status === 'SUSPENDED' ? 'LISTING_SUSPENDED' : 'LISTING_RESTORED',
        entityType: 'Listing',
        entityId: id,
        details: JSON.stringify({ reason: data.reason }),
      },
    });

    return NextResponse.json({ success: true, listing: updated });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Moderation failed' },
      { status: 400 }
    );
  }
}
