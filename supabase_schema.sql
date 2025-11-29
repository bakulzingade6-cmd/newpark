-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. Slots Table
create table public.slots (
  id uuid primary key default uuid_generate_v4(),
  label text unique not null,
  status text not null default 'AVAILABLE', -- 'AVAILABLE', 'BOOKED', 'OCCUPIED'
  distance float not null,
  booked_at timestamptz,
  occupied_at timestamptz,
  vehicle_number text,
  extended_hours int default 0
);

-- 2. Tickets Table
create table public.tickets (
  id uuid primary key default uuid_generate_v4(),
  slot_id uuid references public.slots(id),
  slot_label text not null,
  vehicle_number text not null,
  entry_time timestamptz not null,
  exit_time timestamptz not null,
  duration_hours float not null,
  amount float not null
);

-- 3. Reports Table
create table public.reports (
  id uuid primary key default uuid_generate_v4(),
  slot_id uuid references public.slots(id),
  slot_label text not null,
  image_url text,
  created_at timestamptz default now(),
  status text default 'pending' -- 'pending', 'resolved', 'rejected'
);

-- 4. Profiles Table (Simple version)
create table public.profiles (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  phone text,
  vehicle_number text,
  registered_at timestamptz default now()
);

-- 5. Nearby Parking Table
create table public.nearby_parking (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  distance_km float not null,
  price_per_hour float not null,
  available_spots int not null,
  area text,
  lat float,
  lng float
);

-- Enable Row Level Security (RLS) - Optional for now, but good practice
alter table public.slots enable row level security;
alter table public.tickets enable row level security;
alter table public.reports enable row level security;
alter table public.profiles enable row level security;
alter table public.nearby_parking enable row level security;

-- Create policies to allow public access (since we aren't doing full auth yet)
-- WARNING: This allows anyone to read/write. For production, restrict this!
create policy "Public Access Slots" on public.slots for all using (true);
create policy "Public Access Tickets" on public.tickets for all using (true);
create policy "Public Access Reports" on public.reports for all using (true);
create policy "Public Access Profiles" on public.profiles for all using (true);
create policy "Public Access Nearby" on public.nearby_parking for all using (true);

-- Seed Data for Slots (12 slots)
insert into public.slots (label, distance, status) values
('P-1', 10, 'AVAILABLE'),
('P-2', 15, 'AVAILABLE'),
('P-3', 20, 'AVAILABLE'),
('P-4', 25, 'AVAILABLE'),
('P-5', 30, 'AVAILABLE'),
('P-6', 35, 'AVAILABLE'),
('P-7', 40, 'AVAILABLE'),
('P-8', 45, 'AVAILABLE'),
('P-9', 50, 'AVAILABLE'),
('P-10', 55, 'AVAILABLE'),
('P-11', 60, 'AVAILABLE'),
('P-12', 65, 'AVAILABLE');

-- Seed Data for Nearby Parking
insert into public.nearby_parking (name, distance_km, price_per_hour, available_spots, area, lat, lng) values
('Dadar Station West', 1.2, 40, 15, 'Dadar, Mumbai', 19.0178, 72.8478),
('Phoenix Palladium', 5.0, 80, 42, 'Lower Parel, Mumbai', 18.9934, 72.8311),
('Bandra Kurla Complex', 8.5, 60, 25, 'Bandra East, Mumbai', 19.0668, 72.8696),
('Juhu Beach Parking', 12.0, 50, 8, 'Juhu, Mumbai', 19.0988, 72.8264),
('Gateway of India', 15.0, 100, 5, 'Colaba, Mumbai', 18.9220, 72.8347),
('Infinity Mall', 14.5, 45, 60, 'Andheri West, Mumbai', 19.1411, 72.8313);
