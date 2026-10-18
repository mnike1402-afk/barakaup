import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const lat = parseFloat(searchParams.get('lat') || '');
    const lng = parseFloat(searchParams.get('lng') || '');
    const radius = parseFloat(searchParams.get('radius') || '2500');

    if (isNaN(lat) || isNaN(lng)) {
      return NextResponse.json({ error: 'Valid lat and lng query parameters are required' }, { status: 400 });
    }

    const venues = await prisma.$queryRaw<any[]>`
      SELECT 
        id,
        "businessName",
        category,
        city,
        district,
        address,
        latitude,
        longitude,
        ROUND(ST_Distance(location, ST_SetSRID(ST_Point(${lng}, ${lat}), 4326)::geography)) AS distance_meters,
        ST_DWithin(location, ST_SetSRID(ST_Point(${lng}, ${lat}), 4326)::geography, ${radius}) AS in_radius
      FROM "BusinessProfile"
      WHERE location IS NOT NULL
        AND ST_DWithin(location, ST_SetSRID(ST_Point(${lng}, ${lat}), 4326)::geography, ${radius})
      ORDER BY distance_meters ASC;
    `;

    return NextResponse.json({
      center: { lat, lng },
      radius_meters: radius,
      count: venues.length,
      venues,
    });
  } catch (err: unknown) {
    logger.error('Failed to query venues by radius', { error: err instanceof Error ? err.message : String(err) });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
