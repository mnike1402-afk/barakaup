import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const latStr = searchParams.get('lat');
    const lngStr = searchParams.get('lng');
    const radiusStr = searchParams.get('radius') || '10000';
    const district = searchParams.get('district');
    const format = searchParams.get('format'); // 'geojson' | 'json'

    const lat = latStr ? parseFloat(latStr) : null;
    const lng = lngStr ? parseFloat(lngStr) : null;
    const radius = parseFloat(radiusStr);

    let venues: any[] = [];

    if (lat !== null && lng !== null && !isNaN(lat) && !isNaN(lng)) {
      venues = await prisma.$queryRaw<any[]>`
        SELECT 
          b.id,
          b."businessName",
          b.category,
          b.city,
          b.district,
          b."districtCode",
          b."mahallaId",
          b."mahallaName",
          b.address,
          b.phone,
          b."bannerImage",
          b.latitude,
          b.longitude,
          ROUND(ST_Distance(b.location, ST_SetSRID(ST_Point(${lng}, ${lat}), 4326)::geography)) AS distance_meters,
          COALESCE(SUM(l.quantity) FILTER (WHERE l.status = 'ACTIVE'), 0)::int AS "totalSurplusQuantity",
          COUNT(l.id) FILTER (WHERE l.status = 'ACTIVE')::int AS "activeListingsCount"
        FROM "BusinessProfile" b
        LEFT JOIN "Listing" l ON l."businessId" = b.id
        WHERE b.location IS NOT NULL
          AND ST_DWithin(b.location, ST_SetSRID(ST_Point(${lng}, ${lat}), 4326)::geography, ${radius})
        GROUP BY b.id
        ORDER BY distance_meters ASC;
      `;
    } else {
      venues = await prisma.$queryRaw<any[]>`
        SELECT 
          b.id,
          b."businessName",
          b.category,
          b.city,
          b.district,
          b."districtCode",
          b."mahallaId",
          b."mahallaName",
          b.address,
          b.phone,
          b."bannerImage",
          b.latitude,
          b.longitude,
          0 AS distance_meters,
          COALESCE(SUM(l.quantity) FILTER (WHERE l.status = 'ACTIVE'), 0)::int AS "totalSurplusQuantity",
          COUNT(l.id) FILTER (WHERE l.status = 'ACTIVE')::int AS "activeListingsCount"
        FROM "BusinessProfile" b
        LEFT JOIN "Listing" l ON l."businessId" = b.id
        WHERE b.location IS NOT NULL
        GROUP BY b.id
        ORDER BY b."businessName" ASC;
      `;
    }

    const mahalla = searchParams.get('mahalla');

    // Filter by district if requested
    if (district && district !== 'All' && district !== 'Barchasi' && district !== 'Все') {
      venues = venues.filter((v) => v.district?.toLowerCase().includes(district.toLowerCase()));
    }

    // Filter by mahalla if requested
    if (mahalla && mahalla !== 'All' && mahalla !== 'Barchasi' && mahalla !== 'Все') {
      venues = venues.filter(
        (v) =>
          (v.mahallaId && v.mahallaId === mahalla) ||
          (v.mahallaName && v.mahallaName.toLowerCase().includes(mahalla.toLowerCase()))
      );
    }

    // Enrich with availability badge and color tokens
    const enrichedVenues = venues.map((v) => {
      let availabilityStatus = 'SOLD_OUT';
      let badgeColor = '#EF4444'; // Red
      if (v.totalSurplusQuantity >= 5) {
        availabilityStatus = 'HIGH';
        badgeColor = '#10B981'; // Green
      } else if (v.totalSurplusQuantity >= 1) {
        availabilityStatus = 'LOW';
        badgeColor = '#F59E0B'; // Amber
      }

      return {
        ...v,
        availabilityStatus,
        badgeColor,
      };
    });

    if (format === 'geojson') {
      const featureCollection = {
        type: 'FeatureCollection',
        features: enrichedVenues
          .filter((v) => v.latitude && v.longitude)
          .map((v) => ({
            type: 'Feature',
            id: v.id,
            geometry: {
              type: 'Point',
              coordinates: [v.longitude, v.latitude],
            },
            properties: {
              id: v.id,
              businessName: v.businessName,
              category: v.category,
              address: v.address,
              phone: v.phone,
              distance_meters: v.distance_meters,
              totalSurplusQuantity: v.totalSurplusQuantity,
              activeListingsCount: v.activeListingsCount,
              availabilityStatus: v.availabilityStatus,
              badgeColor: v.badgeColor,
            },
          })),
      };

      return NextResponse.json(featureCollection);
    }

    return NextResponse.json({
      count: enrichedVenues.length,
      venues: enrichedVenues,
    });
  } catch (err: unknown) {
    logger.error('Failed to query venues', { error: err instanceof Error ? err.message : String(err) });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
