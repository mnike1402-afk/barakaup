import { describe, it, expect } from 'vitest';
import { prisma } from './prisma';

describe('Epic 2: Map and Geolocation System', () => {
  it('resolves default map style URL to OpenFreeMap if not explicitly overridden', () => {
    const styleUrl = process.env.MAP_STYLE_URL || process.env.NEXT_PUBLIC_MAP_STYLE_URL || 'https://tiles.openfreemap.org/styles/bright';
    expect(styleUrl).toBeDefined();
    expect(styleUrl).toContain('openfreemap.org');
  });

  it('determines venue availability color correctly based on active quantity', () => {
    const getBadgeColor = (totalQty: number) => {
      if (totalQty <= 0) return '#EF4444'; // Red (Sold out)
      if (totalQty <= 3) return '#F59E0B'; // Amber (Low stock)
      return '#10B981'; // Green (Plenty)
    };

    expect(getBadgeColor(0)).toBe('#EF4444');
    expect(getBadgeColor(2)).toBe('#F59E0B');
    expect(getBadgeColor(3)).toBe('#F59E0B');
    expect(getBadgeColor(10)).toBe('#10B981');
  });

  it('verifies PostGIS point-in-polygon correctly identifies Andijan pilot launch zone', async () => {
    // Andijan central coordinates: [72.3442, 40.7825]
    const andijanLng = 72.3442;
    const andijanLat = 40.7825;

    const insideResult = await prisma.$queryRaw<Array<{ isLaunchZone: boolean; name: string }>>`
      SELECT "isLaunchZone", name 
      FROM "District"
      WHERE ST_Contains(geom, ST_SetSRID(ST_Point(${andijanLng}, ${andijanLat}), 4326))
      LIMIT 1;
    `;

    expect(insideResult.length).toBeGreaterThan(0);
    expect(insideResult[0].isLaunchZone).toBe(true);
    expect(insideResult[0].name).toContain('Andijon');

    // Coordinates far outside Uzbekistan / Andijan: [0.0, 0.0]
    const outsideResult = await prisma.$queryRaw<Array<{ isLaunchZone: boolean }>>`
      SELECT "isLaunchZone" 
      FROM "District"
      WHERE ST_Contains(geom, ST_SetSRID(ST_Point(0.0, 0.0), 4326))
      LIMIT 1;
    `;

    expect(outsideResult.length).toBe(0);
  });

  it('enforces visible attribution for OpenFreeMap, OpenMapTiles, and OpenStreetMap across all map components', async () => {
    const fs = await import('fs');
    const path = await import('path');

    const mapFiles = [
      'src/components/StoreMap.tsx',
      'src/components/LocationPickerMap.tsx',
      'src/components/AdminHeatmapMap.tsx',
    ];

    for (const relPath of mapFiles) {
      const fullPath = path.resolve(process.cwd(), relPath);
      expect(fs.existsSync(fullPath)).toBe(true);
      const content = fs.readFileSync(fullPath, 'utf8');

      // Must reference OpenFreeMap, OpenMapTiles, and OpenStreetMap
      expect(content).toContain('openfreemap.org');
      expect(content).toContain('openmaptiles.org');
      expect(content).toContain('openstreetmap.org');
      expect(content).toContain('data-testid="map-attribution"');
    }
  });
});
