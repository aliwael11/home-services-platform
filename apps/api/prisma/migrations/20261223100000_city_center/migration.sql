-- US-07: where the map opens. Approximate centers from OpenStreetMap.
ALTER TABLE "cities" ADD COLUMN "latitude" DECIMAL(9,6),
ADD COLUMN "longitude" DECIMAL(9,6);

-- Cities that already exist. The seed only adds missing ones.
UPDATE "cities" AS c
SET "latitude" = v.latitude, "longitude" = v.longitude
FROM (VALUES
  ('Abha', 18.216, 42.504),
  ('Khamis Mushait', 18.3, 42.733),
  ('Bisha', 20.0, 42.6),
  ('Al-Namas', 19.117, 42.133),
  ('Muhayil', 18.546, 42.049),
  ('Ahad Rufaidah', 18.181, 42.841),
  ('Sarat Abidah', 18.087, 43.133),
  ('Dhahran Al-Janub', 17.662, 43.519),
  ('Rijal Alma', 18.212, 42.273),
  ('Tathlith', 19.533, 43.5),
  ('Al-Majardah', 19.13, 41.924),
  ('Balqarn', 19.563, 41.957),
  ('Tanomah', 18.954, 42.17),
  ('Tarib', 18.565, 43.204),
  ('Al-Birk', 18.217, 41.536),
  ('Bariq', 18.938, 41.946)
) AS v (name_en, latitude, longitude)
WHERE c."name_en" = v.name_en;
