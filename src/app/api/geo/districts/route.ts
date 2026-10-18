import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';

const DISTRICTS_PATH = path.resolve(process.cwd(), 'data/processed/districts.geojson');

export async function GET() {
  try {
    // 1. Try fetching from PostGIS database
    try {
      const districtsFromDb = await prisma.district.findMany({
        orderBy: { code: 'asc' },
      });
      if (districtsFromDb && districtsFromDb.length > 0) {
        return NextResponse.json({
          districts: districtsFromDb.map((d) => ({
            code: d.code,
            name: d.name,
            regionName: d.regionName,
            isLaunchZone: d.isLaunchZone,
          })),
        });
      }
    } catch {
      // Fallback to processed GeoJSON
    }

    // 2. Fallback to data/processed/districts.geojson
    if (fs.existsSync(DISTRICTS_PATH)) {
      const geo = JSON.parse(fs.readFileSync(DISTRICTS_PATH, 'utf8'));
      const list = geo.features.map((f: any) => ({
        code: f.properties.code,
        name: f.properties.name,
        nameUz: f.properties.nameUz,
        nameRu: f.properties.nameRu,
        regionName: f.properties.regionName,
        isLaunchZone: f.properties.isLaunchZone,
        bbox: f.properties.bbox,
        center: f.properties.center,
      }));
      return NextResponse.json({ districts: list });
    }

    return NextResponse.json({ districts: [] });
  } catch (err: unknown) {
    logger.error('Failed to get districts', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
