import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';

const STREETS_PATH = path.resolve(process.cwd(), 'data/processed/streets.geojson');

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q') || '';
    const districtCode = searchParams.get('districtCode');
    const limit = Math.min(parseInt(searchParams.get('limit') || '15', 10), 50);

    if (!q || q.trim().length < 2) {
      return NextResponse.json({ streets: [] });
    }

    const cleanQ = q.trim();

    // 1. Query PostGIS if available
    try {
      const dbStreets = await prisma.street.findMany({
        where: {
          name: { contains: cleanQ, mode: 'insensitive' },
        },
        take: limit,
        select: {
          id: true,
          kochaId: true,
          name: true,
          type: true,
          mahallaSoato: true,
          districtName: true,
        },
      });

      if (dbStreets && dbStreets.length > 0) {
        return NextResponse.json({ streets: dbStreets });
      }
    } catch {
      // Fallback
    }

    // 2. Fallback to data/processed/streets.geojson
    if (fs.existsSync(STREETS_PATH)) {
      const geo = JSON.parse(fs.readFileSync(STREETS_PATH, 'utf8'));
      const normalizedSearch = cleanQ.toLowerCase().replace(/['‘’ʻʼ`]/g, '');

      const matched: any[] = [];
      for (const f of geo.features) {
        const p = f.properties;
        if (districtCode && String(p.districtCode) !== String(districtCode)) {
          continue;
        }

        const normalizedName = p.name.toLowerCase().replace(/['‘’ʻʼ`]/g, '');
        if (normalizedName.includes(normalizedSearch)) {
          matched.push({
            id: p.id,
            kochaId: p.kochaId,
            name: p.name,
            type: p.type,
            districtName: p.districtName,
            mahallaName: p.mahallaName,
            mahallaSoato: p.mahallaSoato,
          });
          if (matched.length >= limit) break;
        }
      }

      return NextResponse.json({ streets: matched });
    }

    return NextResponse.json({ streets: [] });
  } catch (err: unknown) {
    logger.error('Failed to search streets', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
