import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';

const DISTRICTS_PATH = path.resolve(process.cwd(), 'data/processed/districts.geojson');
const MAHALLAS_PATH = path.resolve(process.cwd(), 'data/processed/mahallas.geojson');

function pointInPolygon(pt: [number, number], ring: [number, number][]): boolean {
  const [x, y] = pt;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function pointInMultiPolygon(pt: [number, number], coordinates: [number, number][][][]): boolean {
  for (const poly of coordinates) {
    if (poly.length > 0 && pointInPolygon(pt, poly[0])) {
      let inHole = false;
      for (let h = 1; h < poly.length; h++) {
        if (pointInPolygon(pt, poly[h])) {
          inHole = true;
          break;
        }
      }
      if (!inHole) return true;
    }
  }
  return false;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const latStr = searchParams.get('lat');
    const lngStr = searchParams.get('lng');

    if (!latStr || !lngStr) {
      return NextResponse.json({ error: 'lat and lng parameters are required' }, { status: 400 });
    }

    const lat = parseFloat(latStr);
    const lng = parseFloat(lngStr);

    if (isNaN(lat) || isNaN(lng)) {
      return NextResponse.json({ error: 'Invalid coordinate numbers' }, { status: 400 });
    }

    // 1. PostGIS Database query
    try {
      const rows = await prisma.$queryRaw<
        Array<{
          districtCode: number;
          districtName: string;
          isLaunchZone: boolean;
          mahallaId: string | null;
          mahallaName: string | null;
          mahallaSoato: string | null;
        }>
      >`
        SELECT 
          d.code as "districtCode",
          d.name as "districtName",
          d."isLaunchZone",
          m.id as "mahallaId",
          m.name as "mahallaName",
          m."soatoCode" as "mahallaSoato"
        FROM "District" d
        LEFT JOIN "Mahalla" m ON ST_Contains(m.geom, ST_SetSRID(ST_Point(${lng}, ${lat}), 4326))
        WHERE ST_Contains(d.geom, ST_SetSRID(ST_Point(${lng}, ${lat}), 4326))
        LIMIT 1;
      `;

      if (rows && rows.length > 0) {
        return NextResponse.json({
          found: true,
          district: {
            code: rows[0].districtCode,
            name: rows[0].districtName,
            isLaunchZone: rows[0].isLaunchZone,
          },
          mahalla: rows[0].mahallaId
            ? {
                id: rows[0].mahallaId,
                soatoCode: rows[0].mahallaSoato,
                name: rows[0].mahallaName,
              }
            : null,
        });
      }
    } catch {
      // Fallback to local processed GeoJSON
    }

    // 2. Fallback to GeoJSON in-memory point-in-polygon
    if (fs.existsSync(DISTRICTS_PATH) && fs.existsSync(MAHALLAS_PATH)) {
      const districts = JSON.parse(fs.readFileSync(DISTRICTS_PATH, 'utf8'));
      const mahallas = JSON.parse(fs.readFileSync(MAHALLAS_PATH, 'utf8'));

      const pt: [number, number] = [lng, lat];
      let foundDistrict = null;
      for (const d of districts.features) {
        if (pointInMultiPolygon(pt, d.geometry.coordinates)) {
          foundDistrict = d.properties;
          break;
        }
      }

      let foundMahalla = null;
      if (foundDistrict) {
        for (const m of mahallas.features) {
          if (
            m.properties.districtCode === foundDistrict.code &&
            pointInMultiPolygon(pt, m.geometry.coordinates)
          ) {
            foundMahalla = m.properties;
            break;
          }
        }
      }

      if (foundDistrict) {
        return NextResponse.json({
          found: true,
          district: {
            code: foundDistrict.code,
            name: foundDistrict.name,
            isLaunchZone: foundDistrict.isLaunchZone,
          },
          mahalla: foundMahalla
            ? {
                id: foundMahalla.id,
                soatoCode: foundMahalla.soatoCode,
                name: foundMahalla.name,
              }
            : null,
        });
      }
    }

    return NextResponse.json({
      found: false,
      message: 'Location is outside the serviced Andijan municipal coverage area',
    });
  } catch (err: unknown) {
    logger.error('Failed to lookup coordinates', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
