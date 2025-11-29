# Quick Fix for Admin Registration Error

## The Problem
You're getting "Failed to assign admin role" because either:
1. The database migration hasn't been run yet, OR
2. The `user_roles` table doesn't exist, OR
3. The RLS policies are blocking the update

## Solution: Run This SQL in Supabase

**Step 1:** Open your Supabase Dashboard → SQL Editor

**Step 2:** Copy and paste this COMPLETE script and click RUN:

```sql
-- First, check if table exists and drop it if needed (for clean slate)
drop table if exists public.user_roles cascade;

-- Create user_roles table
create table public.user_roles (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null unique,
  role text not null check (role in ('admin', 'customer')),
  created_at timestamptz default now()
);

-- Add user_id column to profiles if it doesn't exist
alter table public.profiles 
  add column if not exists user_id uuid references auth.users(id) on delete cascade unique;

-- Enable RLS
alter table public.user_roles enable row level security;

-- Create policies (drop first to avoid conflicts)
drop policy if exists "Users can view their own role" on public.user_roles;
drop policy if exists "Users can update their own role" on public.user_roles;
drop policy if exists "Service role can manage all roles" on public.user_roles;

create policy "Users can view their own role" 
  on public.user_roles for select 
  using (auth.uid() = user_id);

create policy "Users can update their own role" 
  on public.user_roles for update 
  using (auth.uid() = user_id);

create policy "Service role can manage all roles" 
  on public.user_roles for all 
  using (auth.role() = 'service_role');

-- Create function to automatically assign customer role on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.user_roles (user_id, role)
  values (new.id, 'customer');
  return new;
end;
$$ language plpgsql security definer;

-- Create trigger
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Update profiles RLS policies
drop policy if exists "Public Access Profiles" on public.profiles;
drop policy if exists "Users can view their own profile" on public.profiles;
drop policy if exists "Users can insert their own profile" on public.profiles;
drop policy if exists "Users can update their own profile" on public.profiles;

create policy "Users can view their own profile" 
  on public.profiles for select 
  using (auth.uid() = user_id);

create policy "Users can insert their own profile" 
  on public.profiles for insert 
  with check (auth.uid() = user_id);

create policy "Users can update their own profile" 
  on public.profiles for update 
  using (auth.uid() = user_id);
```

**Step 3:** After running the SQL, try registering as admin again

## If It Still Doesn't Work

Check the browser console (F12) for the actual error message and share it with me. The error will show exactly what's wrong.

## Alternative: Manual Admin Creation

If you just want to get started quickly:

1. Register as a customer first (any email)
2. Go to Supabase Dashboard → Authentication → Users
3. Copy your user ID
4. Go to SQL Editor and run:
   ```sql
   update public.user_roles 
   set role = 'admin' 
   where user_id = 'PASTE_YOUR_USER_ID_HERE';
   ```
5. Refresh the app and select "Admin" role

This will make your account an admin immediately.
