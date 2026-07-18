-- Seed Script for EkipKap MVP
-- Run this directly inside the Supabase SQL Editor.

DO $$ 
DECLARE
  provider1_id UUID := gen_random_uuid();
  provider2_id UUID := gen_random_uuid();
  provider3_id UUID := gen_random_uuid();
  provider4_id UUID := gen_random_uuid();
  customer1_id UUID := gen_random_uuid();
  customer2_id UUID := gen_random_uuid();
  
  biz1_id UUID := gen_random_uuid();
  biz2_id UUID := gen_random_uuid();
  biz3_id UUID := gen_random_uuid();
  biz4_id UUID := gen_random_uuid();

  deal1_id UUID := gen_random_uuid();
  deal2_id UUID := gen_random_uuid();
  deal3_id UUID := gen_random_uuid();
  deal4_id UUID := gen_random_uuid();

  squad_id UUID := gen_random_uuid();
BEGIN
  -- 1. Insert Users into auth.users (This automatically triggers profiles creation via 002_auth_trigger.sql)
  -- Note: password for all accounts is 'password123'
  
  INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_user_meta_data, created_at, updated_at)
  VALUES 
    (provider1_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'gaming@ekipkap.com', crypt('password123', gen_salt('bf')), now(), '{"role":"provider","full_name":"LevelUp Arena Admin"}', now(), now()),
    (provider2_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sports@ekipkap.com', crypt('password123', gen_salt('bf')), now(), '{"role":"provider","full_name":"Turf Masters Admin"}', now(), now()),
    (provider3_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'food@ekipkap.com', crypt('password123', gen_salt('bf')), now(), '{"role":"provider","full_name":"Smash Bros Burger"}', now(), now()),
    (provider4_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'cafe@ekipkap.com', crypt('password123', gen_salt('bf')), now(), '{"role":"provider","full_name":"Study Bean Admin"}', now(), now()),
    (customer1_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'student1@gelisim.edu.tr', crypt('password123', gen_salt('bf')), now(), '{"role":"student","full_name":"Mehmet Yilmaz"}', now(), now()),
    (customer2_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'student2@gelisim.edu.tr', crypt('password123', gen_salt('bf')), now(), '{"role":"student","full_name":"Ayse Kaya"}', now(), now());

  -- 2. Insert Businesses
  INSERT INTO public.businesses (id, owner_id, name, description, category, address, latitude, longitude, is_verified, created_at, updated_at)
  VALUES 
    (biz1_id, provider1_id, 'LevelUp Arena', 'Premium PS5 and PC gaming lounge. Best gear in town.', '🎮 Gaming', 'Avcılar Kampüs Yanı, Istanbul', 40.98, 28.71, true, now(), now()),
    (biz2_id, provider2_id, 'Turf Masters', 'High quality 7v7 football pitches with HD camera recording.', '⚽ Sports', 'Beylikdüzü Spor Kompleksi', 41.00, 28.65, true, now(), now()),
    (biz3_id, provider3_id, 'Smash Bros Burger', 'Authentic smash burgers loved by students. 100% beef.', '🍔 Food', 'Gelişim Üniversitesi Karşısı', 40.99, 28.70, true, now(), now()),
    (biz4_id, provider4_id, 'Study Bean Cafe', 'Quiet atmosphere, high speed internet, artisan coffee.', '☕ Cafes', 'Avcılar Merkez', 40.98, 28.72, true, now(), now());

  -- 3. Insert Deals (Dead Hours)
  INSERT INTO public.deals (id, business_id, original_price, discounted_price, start_time, end_time, required_squad_size, is_active, created_at, updated_at)
  VALUES 
    (deal1_id, biz1_id, 200, 100, now() + interval '1 hour', now() + interval '5 hours', 4, true, now(), now()),
    (deal2_id, biz2_id, 1400, 700, now() + interval '2 hours', now() + interval '8 hours', 14, true, now(), now()),
    (deal3_id, biz3_id, 300, 150, now() + interval '30 minutes', now() + interval '2 hours', 3, true, now(), now()),
    (deal4_id, biz4_id, 120, 60, now() + interval '1 hour', now() + interval '4 hours', 2, true, now(), now());

  -- 4. Insert Example Squad (A forming group)
  INSERT INTO public.squads (id, deal_id, host_id, squad_type, status, expires_at, created_at, updated_at)
  VALUES 
    (squad_id, deal1_id, customer1_id, 'public', 'pending', now() + interval '4 hours', now(), now());

  -- 5. Insert Squad Members
  INSERT INTO public.squad_members (squad_id, user_id, joined_at)
  VALUES 
    (squad_id, customer1_id, now()),
    (squad_id, customer2_id, now());

END $$;
