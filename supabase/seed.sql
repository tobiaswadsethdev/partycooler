-- =============================================================================
-- Local development seed — runs automatically on `npm run db:reset`.
-- Never run against production.
--
-- Demo accounts (password: partycooler):
--   alice@example.com  ·  bob@example.com
-- =============================================================================

-- Auth users (GoTrue needs the token columns to be '' rather than NULL).
INSERT INTO auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
SELECT
  '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
  extensions.crypt('partycooler', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', jsonb_build_object('name', u.name), now(), now(),
  '', '', '', ''
FROM (VALUES
  ('a1111111-1111-4111-8111-111111111111'::uuid, 'alice@example.com', 'Alice Andersson'),
  ('b2222222-2222-4222-8222-222222222222'::uuid, 'bob@example.com',   'Bob Berg')
) AS u(id, email, name);

INSERT INTO auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
SELECT gen_random_uuid(), u.id, u.id::text,
       jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
       'email', now(), now(), now()
FROM auth.users u;

-- Products (profiles were created by the on_auth_user_created trigger).
INSERT INTO public.products (id, user_id, name, category, reorder_threshold) VALUES
  ('c0000000-0000-4000-8000-000000000001', 'a1111111-1111-4111-8111-111111111111', 'Pepsi Max',      'Soda',   6),
  ('c0000000-0000-4000-8000-000000000002', 'a1111111-1111-4111-8111-111111111111', 'Coca-Cola Zero', 'Soda',   6),
  ('c0000000-0000-4000-8000-000000000003', 'b2222222-2222-4222-8222-222222222222', 'Loka Citron',    'Water',  4),
  ('c0000000-0000-4000-8000-000000000004', 'b2222222-2222-4222-8222-222222222222', 'Red Bull',       'Energy', 4),
  ('c0000000-0000-4000-8000-000000000005', 'a1111111-1111-4111-8111-111111111111', 'Celsius',        'Energy', 3);

-- 30 days of history: weekly restocks (every other one paid by pant), daily
-- consumption, and the odd adjustment.
INSERT INTO public.inventory_transactions (user_id, product_id, transaction_type, quantity, paid_by_pant, notes, transaction_date)
SELECT
  CASE WHEN d % 2 = 0 THEN 'a1111111-1111-4111-8111-111111111111'::uuid ELSE 'b2222222-2222-4222-8222-222222222222'::uuid END,
  p.id, 'ingress', 6 + (abs(hashtext(p.name)) % 3), (d / 7) % 2 = 1, NULL,
  now() - make_interval(days => d, hours => 2)
FROM generate_series(28, 0, -7) AS d
CROSS JOIN public.products p;

INSERT INTO public.inventory_transactions (user_id, product_id, transaction_type, quantity, transaction_date)
SELECT
  CASE WHEN (d + n) % 3 = 0 THEN 'b2222222-2222-4222-8222-222222222222'::uuid ELSE 'a1111111-1111-4111-8111-111111111111'::uuid END,
  (ARRAY['c0000000-0000-4000-8000-000000000001','c0000000-0000-4000-8000-000000000002',
         'c0000000-0000-4000-8000-000000000003','c0000000-0000-4000-8000-000000000004',
         'c0000000-0000-4000-8000-000000000005']::uuid[])[1 + (d * 7 + n * 3) % 5],
  'egress', 1 + (d + n) % 3,
  now() - make_interval(days => d, hours => n * 3 + 1)
FROM generate_series(27, 0, -1) AS d
CROSS JOIN generate_series(0, 2) AS n;

INSERT INTO public.inventory_transactions (user_id, product_id, transaction_type, quantity, notes, transaction_date) VALUES
  ('b2222222-2222-4222-8222-222222222222', 'c0000000-0000-4000-8000-000000000003', 'adjustment', 2, 'Two bottles found leaking', now() - interval '9 days'),
  ('a1111111-1111-4111-8111-111111111111', 'c0000000-0000-4000-8000-000000000004', 'adjustment', 1, 'Count was off after the party', now() - interval '2 days');

-- Leave Red Bull exactly out of stock so the "Out" states show up.
INSERT INTO public.inventory_transactions (user_id, product_id, transaction_type, quantity, transaction_date)
VALUES ('b2222222-2222-4222-8222-222222222222', 'c0000000-0000-4000-8000-000000000004', 'ingress', 4, now() - interval '20 days');
