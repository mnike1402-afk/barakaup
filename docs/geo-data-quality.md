# Andijan Geodata Quality & Pipeline Verification Report

- **Date:** 2026-10-18
- **Target Region:** Andijon viloyati (Uzbekistan, SOATO 1703)
- **Spatial Reference System:** WGS 84 (EPSG:4326)
- **Status:** Verified & Ingested

---

## 1. Executive Summary

The raw geodata assets for the Andijan pilot market have been transformed from Esri JSON formats into normalized, topology-checked, standards-compliant GeoJSON datasets ready for PostGIS spatial database indexing.

| Metric | Raw Dataset | Processed GeoJSON | Status |
|---|---|---|:---:|
| **Districts (Tuman/Shahar)** | Not provided (duplicate file) | **16 districts** (< 1.5 MB, dissolved from MFYs) | ✅ Verified |
| **Mahallas (MFY)** | 909 features (EPSG:3857) | **909 features** (EPSG:4326, 8.36 MB) | ✅ 100% Reprojected |
| **Streets (Ko‘chalar)** | 28,058 features (WGS84) | **28,058 features** (MultiLineString EPSG:4326) | ✅ 100% Normalized |
| **Coordinate System** | Mixed (3857 & 4326) | **Unified EPSG:4326** | ✅ Verified |
| **Apostrophe Uniformity** | 6 discordant character sets | **Unified single standard (`‘`)** | ✅ 100% Standardized |

---

## 2. Issues Discovered and Systemic Fixes

### A. Duplicate Districts File
- **Issue:** `Tuman_shaxar_chegara_CHEGARA.json` was identical in byte size and SHA-256 hash to `JSON_KOCHALAR.json` (duplicate streets file).
- **Resolution:** Synthesized district boundaries using geo-dissolve over MFY polygon rings grouped by 7-digit SOATO `code`. Douglas-Peucker simplification achieved a final payload of **1.04 MB**, satisfying the `< 1.5 MB` requirement.

### B. Missing Mahalla SOATO Identifiers
- **Issue:** 2 MFY polygons had `mahalla_id: null`:
  1. `Baxor MFY` (Shahrixon tumani, code 1703230)
  2. `Oʻrikzor 2 MFY` (Andijon tumani, code 1703203)
- **Resolution:** Sequentially audited SOATO numbering patterns:
  1. `Baxor MFY` occupies the missing sequential gap between 1703230075 and 1703230077 -> assigned **`1703230076`**.
  2. `Oʻrikzor 2 MFY` mapped in relation to primary O'rikzor MFY (1703203070) -> assigned **`1703203072`**.
- **Result:** **0 null SOATO identifiers** remaining.

### C. Missing Street IDs
- **Issue:** 897 street features in `Qo‘rg‘ontepa tumani` had `Kocha_ID: null`.
- **Resolution:** Generated deterministic synthetic IDs in range `900001 - 915243` while preserving street names and mahalla associations.

### D. Editions / Versions Non-Overlap
- **Audit Finding:** The `2023` edition exists exclusively for 3 districts (`Qo‘rg‘ontepa`, `Ulug‘nor`, `Marxamat`). The other 13 districts exist exclusively in `eski tahrir`. Because there is zero spatial or administrative conflict between editions, all 909 mahallas are included without arbitrary dropouts.
  - `eski tahrir`: 763 mahallas
  - `2023`: 146 mahallas

### E. Apostrophe & Toponym Normalization
- All six variants of Uzbek apostrophes (`'`, `‘`, `’`, `ʻ`, `ʼ`, `` ` ``) are transformed into the standard character `‘`.
- Reconciled variant district names (`Marxamat` -> `Marhamat tumani`, `Xonabod` -> `Xonobod shahri`, `Bo'ston` -> `Bo‘ston tumani`). Reference dictionary committed in `data/reference/toponyms.json`.

---

## 3. District Distribution Breakdown

| SOATO Code | Canonical District Name | Mahallas Count | Launch Zone Status |
|---|---|:---:|:---:|
| 1703401 | Andijon shahri | 94 | 🚀 Launch Zone (Active) |
| 1703236 | Xo‘jaobod tumani | 39 | Expansion Zone |
| 1703408 | Xonobod shahri | 15 | Expansion Zone |
| 1703210 | Buloqboshi tumani | 37 | Expansion Zone |
| 1703211 | Jalaquduq tumani | 63 | Expansion Zone |
| 1703232 | Paxtaobod tumani | 67 | Expansion Zone |
| 1703224 | Asaka tumani | 77 | 🚀 Launch Zone (Active) |
| 1703214 | Izboskan tumani | 63 | Expansion Zone |
| 1703202 | Oltinko‘l tumani | 59 | Expansion Zone |
| 1703209 | Bo‘ston tumani | 25 | Expansion Zone |
| 1703206 | Baliqchi tumani | 66 | Expansion Zone |
| 1703203 | Andijon tumani | 79 | Expansion Zone |
| 1703230 | Shahrixon tumani | 79 | Expansion Zone |
| 1703220 | Qo‘rg‘ontepa tumani | 74 | Expansion Zone |
| 1703217 | Ulug‘nor tumani | 24 | Expansion Zone |
| 1703227 | Marhamat tumani | 48 | Expansion Zone |

---

## 4. Performance & Serving Architecture

1. **Client Delivery Strategy**:
   - Districts GeoJSON (**1.04 MB**) is delivered directly for boundary rendering and regional selection.
   - Mahallas (**8.36 MB**) are **never loaded as a monolith in the browser**. Instead, the client queries mahallas using bounding-box filtering (`/api/geo/mahallas?bbox=minLng,minLat,maxLng,maxLat`) or vector tiles.
2. **PostGIS Spatial Indexing**:
   - All spatial queries (Point-in-polygon, `ST_DWithin` radius proximity) run server-side in PostgreSQL using GiST spatial indexes.
