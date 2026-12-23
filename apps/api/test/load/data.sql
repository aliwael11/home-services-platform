-- Load-test data: 5,000 customers and 50,000 orders over about a year. Only for a *_load database.
DO $$ BEGIN
  IF current_database() NOT LIKE '%\_load' THEN
    RAISE EXCEPTION 'Refusing to fill "%": not a *_load database', current_database();
  END IF;
END $$;

-- Customer n has a fixed id, so the test can sign a token for it.
INSERT INTO users (id, role, phone, full_name, updated_at)
SELECT ('00000000-0000-7000-8000-' || lpad(n::text, 12, '0'))::uuid, 'CUSTOMER',
       '+9665' || lpad(n::text, 8, '0'), 'Customer ' || n, now()
FROM generate_series(1, 5000) n;

INSERT INTO teams (id, name, category, city_id, updated_at)
SELECT gen_random_uuid(), 'Team ' || n, 'CLEANING',
       (SELECT id FROM cities WHERE is_active ORDER BY sort_order LIMIT 1), now()
FROM generate_series(1, 10) n;

WITH o AS (SELECT array_agg(id) AS ids FROM service_options WHERE deleted_at IS NULL),
     c AS (SELECT array_agg(id) AS ids FROM cities WHERE is_active),
     t AS (SELECT array_agg(id) AS ids FROM teams)
INSERT INTO orders (id, customer_id, service_option_id, city_id, status, quoted_price_halalas,
                    payment_method, scheduled_date, time_slot, district, idempotency_key,
                    team_id, created_at, updated_at)
SELECT gen_random_uuid(),
       ('00000000-0000-7000-8000-' || lpad((1 + n % 5000)::text, 12, '0'))::uuid,
       o.ids[1 + n % array_length(o.ids, 1)], c.ids[1 + n % array_length(c.ids, 1)],
       s.status, 20000, 'CASH', (now() - age)::date, '10:00', 'District', gen_random_uuid(),
       CASE WHEN s.status IN ('NEW', 'CANCELLED') THEN NULL ELSE t.ids[1 + n % 10] END,
       now() - age, now() - age
FROM generate_series(1, 50000) n
CROSS JOIN o CROSS JOIN c CROSS JOIN t
CROSS JOIN LATERAL (SELECT (50000 - n) * interval '10 minutes' AS age) a
CROSS JOIN LATERAL (SELECT (CASE WHEN n > 49900 THEN 'NEW' WHEN n > 49700 THEN 'CONFIRMED'
                                 WHEN n % 10 = 0 THEN 'CANCELLED' ELSE 'COMPLETED' END)::order_status AS status) s;

INSERT INTO order_status_history (id, order_id, to_status, changed_by_id, created_at)
SELECT gen_random_uuid(), id, 'NEW', customer_id, created_at FROM orders;

ANALYZE;
