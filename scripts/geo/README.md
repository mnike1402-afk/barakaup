# Andijan Geodata Pipeline (FoodGO / BarakaUP)

This directory contains the reproducible data processing pipeline that converts raw municipal Esri JSON datasets into optimized, WGS84 (EPSG:4326) GeoJSON files and loads them into PostGIS with GiST spatial indexes.

---

## ⚡ One-Command Execution

To run the complete data processing pipeline from scratch:

```bash
npm run geo:pipeline
```
*(or `node scripts/geo/run-pipeline.cjs`)*

To load the processed data into your local or production PostGIS database:
```bash
npx tsx scripts/geo/load-postgis.ts
```

---

## 📁 Pipeline Components

1. **`normalize-toponyms.cjs`**:
   - Unifies all 6 apostrophe variations (`'`, `‘`, `’`, `ʻ`, `ʼ`, `` ` ``) into the canonical character `‘`.
   - Reprojects Web Mercator coordinates (EPSG:3857) to WGS84 decimal degrees (EPSG:4326).
2. **`process-mfy.cjs`**:
   - Converts 909 mahalla polygons from EPSG:3857 to EPSG:4326.
   - Restores missing SOATO IDs (`1703230076` for Baxor MFY, `1703203072` for Oʻrikzor 2 MFY).
   - Generates centroids and calculates bounding boxes.
   - Saves to `data/processed/mahallas.geojson`.
3. **`process-streets.cjs`**:
   - Normalizes 28,058 street polylines.
   - Generates deterministic unique fallback IDs for streets missing `Kocha_ID`.
   - Saves to `data/processed/streets.geojson`.
4. **`dissolve-districts.cjs`**:
   - Synthesizes 16 district boundaries by grouping and dissolving MFY polygons by 7-digit SOATO `code`.
   - Applies Douglas-Peucker line simplification to ensure payload size is strictly **< 1.5 MB** (actual: 1.04 MB).
   - Flags pilot launch zones (`Andijon shahri` and `Asaka tumani`).
   - Saves to `data/processed/districts.geojson`.
5. **`generate-data-quality-report.cjs`**:
   - Validates topology, coordinates, bounding boxes, and toponyms.
   - Generates `docs/geo-data-quality.md`.

---

## 🌐 Spatial API Endpoints (PostGIS)

- `GET /api/geo/lookup?lat=...&lng=...`: Point-in-polygon lookup returning the district and mahalla for a venue.
- `GET /api/geo/streets?q=Navoiy&districtCode=1703401`: Fast street suggestions during merchant onboarding.
- `GET /api/geo/mahallas?bbox=minLng,minLat,maxLng,maxLat`: Bounding box query for client map views.
- `GET /api/geo/districts`: Returns the 16 districts with `isLaunchZone` boolean flags.
