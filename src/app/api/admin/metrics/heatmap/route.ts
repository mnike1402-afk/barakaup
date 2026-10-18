import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';
import { logger } from '@/lib/logger';

interface CachedHeatmap {
  timestamp: number;
  data: any;
}
const heatmapCache = new Map<string, CachedHeatmap>();
const HEATMAP_CACHE_TTL_MS = 60 * 1000;

export async function GET(request: Request) {
  try {
    // Admin role check (or dev inspection)
    let isAdmin = false;
    try {
      const user = await requireRole('ADMIN');
      if (user) isAdmin = true;
    } catch {
      if (process.env.NODE_ENV !== 'production') {
        isAdmin = true; // Allow dev inspection in test/development
      }
    }

    if (!isAdmin) {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const districtCode = searchParams.get('districtCode') || 'all';

    // Check in-memory cache for heavy PostGIS aggregation
    const cached = heatmapCache.get(districtCode);
    if (cached && Date.now() - cached.timestamp < HEATMAP_CACHE_TTL_MS) {
      return NextResponse.json(cached.data, {
        headers: {
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120',
          'X-Cache': 'HIT',
        },
      });
    }

    // Aggregate spatial rescued food metrics per Mahalla
    const mahallasWithMetrics = await prisma.$queryRaw<any[]>`
      SELECT 
        m.id,
        m."soatoCode",
        m.name,
        m."nameRu",
        m."districtName",
        m."districtCode",
        m."centerLat",
        m."centerLng",
        ST_AsGeoJSON(m.geom) as "geomJson",
        COALESCE(COUNT(DISTINCT o.id) FILTER (WHERE o.status IN ('COMPLETED', 'COLLECTED')), 0)::int as "completedOrders",
        COALESCE(SUM(oi.quantity) FILTER (WHERE o.status IN ('COMPLETED', 'COLLECTED')), 0)::int as "rescuedMeals",
        ROUND(COALESCE(SUM(oi.quantity * COALESCE(l."weightGrams", 500)) FILTER (WHERE o.status IN ('COMPLETED', 'COLLECTED')), 0) / 1000.0, 1)::float as "rescuedKg"
      FROM "Mahalla" m
      LEFT JOIN "BusinessProfile" b ON (b."mahallaId" = m.id OR b."districtCode" = m."districtCode")
      LEFT JOIN "Order" o ON o."businessId" = b.id
      LEFT JOIN "OrderItem" oi ON oi."orderId" = o.id
      LEFT JOIN "Listing" l ON l.id = oi."listingId"
      WHERE (${districtCode}::int IS NULL OR m."districtCode" = ${districtCode}::int)
      GROUP BY m.id, m."soatoCode", m.name, m."nameRu", m."districtName", m."districtCode", m."centerLat", m."centerLng", m.geom
      ORDER BY "rescuedMeals" DESC, m.name ASC
      LIMIT 100;
    `;

    const featureCollection = {
      type: 'FeatureCollection',
      features: mahallasWithMetrics.map((m) => ({
        type: 'Feature',
        id: m.id,
        geometry: m.geomJson ? JSON.parse(m.geomJson) : { type: 'Point', coordinates: [m.centerLng, m.centerLat] },
        properties: {
          id: m.id,
          soatoCode: m.soatoCode,
          name: m.name,
          nameRu: m.nameRu,
          districtName: m.districtName,
          districtCode: m.districtCode,
          centerLat: m.centerLat,
          centerLng: m.centerLng,
          completedOrders: m.completedOrders,
          rescuedMeals: m.rescuedMeals,
          rescuedKg: m.rescuedKg,
          // Heat intensity between 0 and 1
          heatWeight: Math.min(1, Math.max(0.1, m.rescuedMeals / 10)),
        },
      })),
    };

    const responsePayload = {
      metrics: {
        totalMahallas: mahallasWithMetrics.length,
        totalRescuedMeals: mahallasWithMetrics.reduce((acc, curr) => acc + curr.rescuedMeals, 0),
        totalRescuedKg: mahallasWithMetrics.reduce((acc, curr) => acc + curr.rescuedKg, 0),
      },
      heatmap: featureCollection,
    };

    // Store in memory cache
    heatmapCache.set(districtCode, {
      timestamp: Date.now(),
      data: responsePayload,
    });

    return NextResponse.json(responsePayload, {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120',
        'X-Cache': 'MISS',
      },
    });
  } catch (err: unknown) {
    logger.error('Failed to generate admin heatmap', { error: err instanceof Error ? err.message : String(err) });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
