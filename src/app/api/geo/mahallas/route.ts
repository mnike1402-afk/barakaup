import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';

const MAHALLAS_PATH = path.resolve(process.cwd(), 'data/processed/mahallas.geojson');

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const districtCode = searchParams.get('districtCode');
    const bboxStr = searchParams.get('bbox'); // minLng,minLat,maxLng,maxLat

    let bbox: [number, number, number, number] | null = null;
    if (bboxStr) {
      const parts = bboxStr.split(',').map((p) => parseFloat(p.trim()));
      if (parts.length === 4 && parts.every((n) => !isNaN(n))) {
        bbox = [parts[0], parts[1], parts[2], parts[3]];
      }
    }

    // 1. If only districtCode is requested, return mahallas list for dropdown
    if (districtCode && !bbox) {
      try {
        const rows = await prisma.$queryRaw<
          Array<{
            id: string;
            soatoCode: string;
            name: string;
            districtName: string;
            districtCode: number;
            centerLat: number;
            centerLng: number;
          }>
        >`
          SELECT id, "soatoCode", name, "districtName", "districtCode", "centerLat", "centerLng"
          FROM "Mahalla"
          WHERE "districtCode" = ${parseInt(districtCode, 10)}
          ORDER BY name ASC;
        `;
        return NextResponse.json({ mahallas: rows });
      } catch (err) {
        logger.error('Failed to query mahallas for district', err);
      }
    }

    // 2. PostGIS BBox or district query
    try {
      if (bbox) {
        const [minLng, minLat, maxLng, maxLat] = bbox;
        const rows = await prisma.$queryRaw<
          Array<{
            id: string;
            soatoCode: string;
            name: string;
            districtName: string;
            districtCode: number;
            centerLat: number;
            centerLng: number;
            geomJson: string;
          }>
        >`
          SELECT 
            id, "soatoCode", name, "districtName", "districtCode",
            "centerLat", "centerLng",
            ST_AsGeoJSON(geom) as "geomJson"
          FROM "Mahalla"
          WHERE geom && ST_MakeEnvelope(${minLng}, ${minLat}, ${maxLng}, ${maxLat}, 4326)
          LIMIT 100;
        `;

        if (rows && rows.length > 0) {
          return NextResponse.json({
            type: 'FeatureCollection',
            features: rows.map((r) => ({
              type: 'Feature',
              id: r.id,
              properties: {
                id: r.id,
                soatoCode: r.soatoCode,
                name: r.name,
                districtName: r.districtName,
                districtCode: r.districtCode,
                centerLat: r.centerLat,
                centerLng: r.centerLng,
              },
              geometry: JSON.parse(r.geomJson),
            })),
          });
        }
      }
    } catch {
      // Fallback
    }

    // 2. Fallback to data/processed/mahallas.geojson
    if (fs.existsSync(MAHALLAS_PATH)) {
      const geo = JSON.parse(fs.readFileSync(MAHALLAS_PATH, 'utf8'));

      const filteredFeatures = geo.features.filter((f: any) => {
        const p = f.properties;
        if (districtCode && String(p.districtCode) !== String(districtCode)) {
          return false;
        }
        if (bbox) {
          const [minLng, minLat, maxLng, maxLat] = bbox;
          if (
            p.centerLng < minLng ||
            p.centerLng > maxLng ||
            p.centerLat < minLat ||
            p.centerLat > maxLat
          ) {
            return false;
          }
        }
        return true;
      });

      return NextResponse.json({
        type: 'FeatureCollection',
        features: filteredFeatures.slice(0, 100),
      });
    }

    return NextResponse.json({ type: 'FeatureCollection', features: [] });
  } catch (err: unknown) {
    logger.error('Failed to get mahallas by bbox', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
