import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireSellerWithProfile } from '@/lib/auth';

const updateProfileSchema = z.object({
  businessName: z.string().min(2).optional(),
  category: z.string().min(2).optional(),
  city: z.string().min(2).optional(),
  district: z.string().min(2).optional(),
  address: z.string().min(3).optional(),
  phone: z.string().min(5).optional(),
  bio: z.string().optional(),
  bannerImage: z.string().optional(),
});

export async function GET() {
  try {
    const { businessId } = await requireSellerWithProfile();
    const profile = await prisma.businessProfile.findUnique({
      where: { id: businessId },
    });
    return NextResponse.json({ profile });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unauthorized' },
      { status: 401 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const { businessId } = await requireSellerWithProfile();
    const body = await request.json();
    const data = updateProfileSchema.parse(body);

    const updated = await prisma.businessProfile.update({
      where: { id: businessId },
      data,
    });

    return NextResponse.json({ success: true, profile: updated });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Update failed' },
      { status: 400 }
    );
  }
}
