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

    // 1. Query PostGIS with ranked autocomplete (prefix first, then contains, pg_trgm similarity)
    try {
      const normalizedQ = cleanQ.replace(/['‘’ʻʼ`]/g, "'");
      const prefixPattern = `${normalizedQ}%`;
      const containsPattern = `%${normalizedQ}%`;

      const dbStreets = await prisma.$queryRaw<any[]>`
        SELECT * FROM (
          SELECT DISTINCT ON (
            replace(replace(replace(replace(replace(name, '‘', ''''), '’', ''''), 'ʻ', ''''), 'ʼ', ''''), chr(96), ''''),
            "districtName"
          )
            id,
            "kochaId",
            name,
            type,
            "mahallaSoato",
            "districtName",
            CASE 
              WHEN replace(replace(replace(replace(replace(name, '‘', ''''), '’', ''''), 'ʻ', ''''), 'ʼ', ''''), chr(96), '''') ILIKE ${prefixPattern} THEN 1
              WHEN replace(replace(replace(replace(replace(name, '‘', ''''), '’', ''''), 'ʻ', ''''), 'ʼ', ''''), chr(96), '''') ILIKE ${containsPattern} THEN 2
              ELSE 3
            END AS priority,
            similarity(name, ${normalizedQ}) AS sim
          FROM "Street"
          WHERE 
            replace(replace(replace(replace(replace(name, '‘', ''''), '’', ''''), 'ʻ', ''''), 'ʼ', ''''), chr(96), '''') ILIKE ${containsPattern}
            OR similarity(name, ${normalizedQ}) > 0.3
        ) sub
        ORDER BY priority ASC, sim DESC, name ASC
        LIMIT ${limit};
      `;

      if (dbStreets && dbStreets.length > 0) {
        return NextResponse.json({
          streets: dbStreets,
        });
      }
    } catch (err: unknown) {
      logger.error('Database street search error', { error: err instanceof Error ? err.message : String(err) });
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
