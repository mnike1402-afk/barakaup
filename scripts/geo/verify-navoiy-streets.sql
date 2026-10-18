-- 1. Prefix search: "Navoiy%"
SELECT count(*) AS prefix_count FROM "Street"
WHERE replace(replace(replace(replace(name, '‘', ''''), '’', ''''), 'ʻ', ''''), '`', '''') ILIKE 'Navoiy%';

SELECT DISTINCT name, type, "districtName"
FROM "Street"
WHERE replace(replace(replace(replace(name, '‘', ''''), '’', ''''), 'ʻ', ''''), '`', '''') ILIKE 'Navoiy%'
ORDER BY name ASC
LIMIT 10;

-- 2. Contains search: "%Navoiy%"
SELECT count(*) AS contains_count FROM "Street"
WHERE replace(replace(replace(replace(name, '‘', ''''), '’', ''''), 'ʻ', ''''), '`', '''') ILIKE '%Navoiy%';

SELECT DISTINCT name, type, "districtName"
FROM "Street"
WHERE replace(replace(replace(replace(name, '‘', ''''), '’', ''''), 'ʻ', ''''), '`', '''') ILIKE '%Navoiy%'
ORDER BY name ASC
LIMIT 10;

-- 3. Combined autocomplete with prefix priority, similarity, and trgm index
SELECT * FROM (
  SELECT DISTINCT ON (
    replace(replace(replace(replace(name, '‘', ''''), '’', ''''), 'ʻ', ''''), '`', ''''),
    "districtName"
  )
    name,
    type,
    "districtName",
    CASE 
      WHEN replace(replace(replace(replace(name, '‘', ''''), '’', ''''), 'ʻ', ''''), '`', '''') ILIKE 'Navoiy%' THEN 1
      WHEN replace(replace(replace(replace(name, '‘', ''''), '’', ''''), 'ʻ', ''''), '`', '''') ILIKE '%Navoiy%' THEN 2
      ELSE 3
    END AS priority,
    similarity(name, 'Navoiy') AS sim
  FROM "Street"
  WHERE 
    replace(replace(replace(replace(name, '‘', ''''), '’', ''''), 'ʻ', ''''), '`', '''') ILIKE '%Navoiy%'
    OR similarity(name, 'Navoiy') > 0.3
) sub
ORDER BY priority ASC, sim DESC, name ASC
LIMIT 15;
