-- 1. Entity Counts
SELECT 'District' AS entity, count(*) AS count FROM "District"
UNION ALL
SELECT 'Mahalla', count(*) FROM "Mahalla"
UNION ALL
SELECT 'Street', count(*) FROM "Street";

-- 2. Mahallas Distribution by District
SELECT 
  d.code AS district_soato,
  d.name AS district_name,
  count(m.id) AS mahallas_count
FROM "District" d
LEFT JOIN "Mahalla" m ON m."districtCode" = d.code
GROUP BY d.code, d.name
ORDER BY mahallas_count DESC, d.name ASC;

-- 3. Zero Cyrillic in name fields audit
SELECT 'District Cyrillic' AS check_name, count(*) AS cyrillic_count FROM "District" WHERE name ~ '[\u0400-\u04FF]'
UNION ALL
SELECT 'Mahalla Cyrillic', count(*) FROM "Mahalla" WHERE name ~ '[\u0400-\u04FF]'
UNION ALL
SELECT 'Street Cyrillic', count(*) FROM "Street" WHERE name ~ '[\u0400-\u04FF]';
