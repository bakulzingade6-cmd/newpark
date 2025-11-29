-- Auth Migration: Add user roles and update profiles table
-- Run this in your Supabase SQL Editor

-- 1. Create user_roles table
create table if not exists public.user_roles (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null unique,
  role text not null check (role in ('admin', 'customer')),
  created_at timestamptz default now()
);

-- 2. Update profiles table to link with auth.users
alter table public.profiles 
  add column if not exists user_id uuid references auth.users(id) on delete cascade unique;

-- 3. Enable RLS on user_roles
alter table public.user_roles enable row level security;

-- 4. Create policies for user_roles
drop policy if exists "Users can view their own role" on public.user_roles;
create policy "Users can view their own role" 
  on public.user_roles for select 
  using (auth.uid() = user_id);

drop policy if exists "Users can update their own role" on public.user_roles;
create policy "Users can update their own role" 
  on public.user_roles for update 
  using (auth.uid() = user_id);

drop policy if exists "Service role can manage all roles" on public.user_roles;
create policy "Service role can manage all roles" 
  on public.user_roles for all 
  using (auth.role() = 'service_role');

-- 5. Create function to automatically assign customer role on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.user_roles (user_id, role)
  values (new.id, 'customer');
  return new;
end;
$$ language plpgsql security definer;

-- 6. Create trigger to call function on new user signup
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 7. Update profiles RLS policies
drop policy if exists "Public Access Profiles" on public.profiles;

create policy "Users can view their own profile" 
  on public.profiles for select 
  using (auth.uid() = user_id);

create policy "Users can insert their own profile" 
  on public.profiles for insert 
  with check (auth.uid() = user_id);

create policy "Users can update their own profile" 
  on public.profiles for update 
  using (auth.uid() = user_id);

-- 8. Create helper function to get user role
create or replace function public.get_user_role(uid uuid)
returns text as $$
  select role from public.user_roles where user_id = uid;
$$ language sql security definer;

-- IMPORTANT: After running this migration, you can:
-- Option 1: Register as admin via the app using the admin code
-- Option 2: Manually create admin user via SQL:
--    update public.user_roles set role = 'admin' where user_id = 'YOUR_USER_ID';
