-- Point-in-polygon verification for 5 points
WITH test_points AS (
  SELECT 1 AS pt_id, 'Andijon shahri markazi' AS description, 40.7825 AS lat, 72.3442 AS lng
  UNION ALL
  SELECT 2, 'Asaka shahri markazi', 40.6415, 72.2388
  UNION ALL
  SELECT 3, 'Xonobod shahri markazi', 40.8038, 73.0031
  UNION ALL
  SELECT 4, 'Shahrixon tumani markazi', 40.7132, 72.0569
  UNION ALL
  SELECT 5, 'Toshkent shahri (Viloyatdan tashqarida)', 41.2995, 69.2401
)
SELECT 
  tp.pt_id,
  tp.description,
  tp.lat,
  tp.lng,
  d.code AS district_soato,
  d.name AS district_name,
  m.name AS mahalla_name
FROM test_points tp
LEFT JOIN "District" d 
  ON ST_Contains(d.geom, ST_SetSRID(ST_Point(tp.lng, tp.lat), 4326))
LEFT JOIN "Mahalla" m 
  ON ST_Contains(m.geom, ST_SetSRID(ST_Point(tp.lng, tp.lat), 4326))
ORDER BY tp.pt_id;
