-- BUILD CLUB — The Makers' Studio (Vishnu Institute of Technology, Bhimavaram)
-- Initial Relational Schema & Row Level Security Policies

create extension if not exists "pgcrypto";

-- 1. Profiles (extends auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text not null,
  avatar_url text,
  branch text,
  year_of_study text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Admin Roles
create table if not exists public.admin_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text not null,
  role text not null check (role in ('super_admin', 'editor', 'moderator')) default 'editor',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Helper function for RLS: check whether authenticated caller is an active admin
create or replace function public.is_active_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_roles ar
    where (ar.user_id = auth.uid() or lower(ar.email) = lower(coalesce(auth.jwt() ->> 'email', '')))
      and ar.is_active = true
  );
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_roles ar
    where (ar.user_id = auth.uid() or lower(ar.email) = lower(coalesce(auth.jwt() ->> 'email', '')))
      and ar.is_active = true
      and ar.role = 'super_admin'
  );
$$;

-- 3. Events
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  summary text not null,
  description text not null,
  category text not null check (category in ('Hackathon', 'Workshop', 'Open Lab', 'Talk', 'Build Sprint')),
  status text not null check (status in ('upcoming', 'ongoing', 'past')) default 'upcoming',
  registration_status text not null check (registration_status in ('open', 'closing_soon', 'full', 'closed')) default 'open',
  event_date_label text not null,
  starts_at timestamptz,
  ends_at timestamptz,
  venue text not null,
  eligibility text not null default 'All VIT Students (1st–4th Year)',
  capacity integer not null default 60 check (capacity > 0),
  registered_count integer not null default 0 check (registered_count >= 0),
  cover_image text not null,
  schedule jsonb not null default '[]'::jsonb,
  requirements jsonb not null default '[]'::jsonb,
  featured boolean not null default false,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_events_status_published on public.events (status, is_published);
create index if not exists idx_events_slug on public.events (slug);

-- 4. Event Registrations
create table if not exists public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  full_name text not null,
  email text not null,
  roll_number text not null,
  branch text not null,
  year_of_study text not null,
  phone text,
  team_name text,
  notes text,
  status text not null check (status in ('pending', 'confirmed', 'waitlisted', 'cancelled')) default 'confirmed',
  created_at timestamptz not null default now(),
  unique (event_id, email),
  unique (event_id, roll_number)
);

create index if not exists idx_event_registrations_event_id on public.event_registrations (event_id);

-- 5. Projects
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  tagline text not null,
  description text not null,
  category text not null check (category in ('Robotics & Hardware', 'IoT & Embedded', 'Creative Tech', 'Software Systems')),
  status text not null check (status in ('Prototype', 'Active Build', 'Shipped', 'Research')) default 'Prototype',
  contributors jsonb not null default '[]'::jsonb,
  technologies jsonb not null default '[]'::jsonb,
  cover_image text not null,
  gallery_images jsonb not null default '[]'::jsonb,
  demo_url text,
  repo_url text,
  build_notes text not null default '',
  featured boolean not null default false,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_projects_category_published on public.projects (category, is_published);

-- 6. Team Members
create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text not null,
  group_type text not null check (group_type in ('faculty', 'leadership', 'executive', 'working_group')),
  working_group text not null default 'Core Studio',
  branch text not null default '',
  year_label text not null default '',
  bio text not null default '',
  avatar_url text,
  github_url text,
  linkedin_url text,
  display_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

-- 7. Gallery Items
create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  caption text not null,
  category text not null check (category in ('Workshops', 'Hardware Builds', 'Hackathons', 'Studio Life')),
  media_type text not null check (media_type in ('image', 'video')) default 'image',
  media_url text not null,
  thumbnail_url text,
  captured_label text not null default '',
  aspect_ratio text not null check (aspect_ratio in ('landscape', 'portrait', 'square')) default 'landscape',
  featured boolean not null default false,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

-- 8. Blog Posts (Journal)
create table if not exists public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  excerpt text not null,
  content text not null,
  category text not null check (category in ('Engineering', 'Hardware', 'Studio Notes', 'Community')),
  author_name text not null,
  author_role text not null default 'BUILD CLUB Member',
  reading_time_minutes integer not null default 5 check (reading_time_minutes > 0),
  cover_image text not null,
  featured boolean not null default false,
  is_published boolean not null default false,
  published_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_blog_posts_published on public.blog_posts (is_published, published_at desc);

-- 9. Announcements
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  summary text not null,
  body text not null,
  category text not null check (category in ('Intake', 'Schedule', 'Lab Notice', 'Showcase')),
  priority text not null check (priority in ('high', 'normal', 'low')) default 'normal',
  published_label text not null,
  is_published boolean not null default false,
  published_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- 10. Membership Applications
create table if not exists public.membership_applications (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  roll_number text not null,
  branch text not null,
  year_of_study text not null,
  primary_track text not null,
  skills_or_tools text not null,
  why_join text not null,
  portfolio_url text,
  status text not null check (status in ('pending', 'shortlisted', 'accepted', 'declined')) default 'pending',
  reviewer_notes text,
  created_at timestamptz not null default now(),
  unique (email),
  unique (roll_number)
);

-- 11. Contact Messages
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  subject text not null,
  topic text not null check (topic in ('General', 'Collaboration', 'Event Inquiry', 'Lab Access')) default 'General',
  message text not null,
  status text not null check (status in ('unread', 'read', 'replied', 'archived')) default 'unread',
  created_at timestamptz not null default now()
);

-- 12. Studio Settings (singleton config)
create table if not exists public.club_settings (
  id integer primary key default 1 check (id = 1),
  club_name text not null default 'BUILD CLUB',
  tagline text not null default 'IDEAS DON''T BUILD THEMSELVES. WE DO.',
  institution_name text not null default 'Vishnu Institute of Technology',
  institution_location text not null default 'Bhimavaram, Andhra Pradesh, India',
  contact_email text not null default '[Placeholder: buildclub@vishnu.edu.in]',
  membership_open boolean not null default true,
  membership_cohort_label text not null default '[Placeholder: Current Cohort Intake]',
  updated_at timestamptz not null default now()
);

-- Enable Row Level Security across all tables
alter table public.profiles enable row level security;
alter table public.admin_roles enable row level security;
alter table public.events enable row level security;
alter table public.event_registrations enable row level security;
alter table public.projects enable row level security;
alter table public.team_members enable row level security;
alter table public.gallery_items enable row level security;
alter table public.blog_posts enable row level security;
alter table public.announcements enable row level security;
alter table public.membership_applications enable row level security;
alter table public.contact_messages enable row level security;
alter table public.club_settings enable row level security;

-- Public Read Policies (Published records only)
create policy "Public read published events" on public.events
  for select using (is_published = true);

create policy "Public read published projects" on public.projects
  for select using (is_published = true);

create policy "Public read published team" on public.team_members
  for select using (is_published = true);

create policy "Public read published gallery" on public.gallery_items
  for select using (is_published = true);

create policy "Public read published blog" on public.blog_posts
  for select using (is_published = true);

create policy "Public read published announcements" on public.announcements
  for select using (is_published = true);

create policy "Public read club settings" on public.club_settings
  for select using (true);

-- Public Insert Policies (Validated public submissions; server routes enforce rate limiting & checks)
create policy "Public submit event registration" on public.event_registrations
  for insert with check (
    exists (
      select 1 from public.events e
      where e.id = event_id
        and e.is_published = true
        and e.registration_status in ('open', 'closing_soon')
    )
  );

create policy "Public submit membership application" on public.membership_applications
  for insert with check (true);

create policy "Public submit contact message" on public.contact_messages
  for insert with check (true);

-- Profile Policies
create policy "Users manage own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

-- Admin Full Management Policies
create policy "Admins manage events" on public.events
  for all using (public.is_active_admin()) with check (public.is_active_admin());

create policy "Admins manage registrations" on public.event_registrations
  for all using (public.is_active_admin()) with check (public.is_active_admin());

create policy "Admins manage projects" on public.projects
  for all using (public.is_active_admin()) with check (public.is_active_admin());

create policy "Admins manage team" on public.team_members
  for all using (public.is_active_admin()) with check (public.is_active_admin());

create policy "Admins manage gallery" on public.gallery_items
  for all using (public.is_active_admin()) with check (public.is_active_admin());

create policy "Admins manage blog" on public.blog_posts
  for all using (public.is_active_admin()) with check (public.is_active_admin());

create policy "Admins manage announcements" on public.announcements
  for all using (public.is_active_admin()) with check (public.is_active_admin());

create policy "Admins manage applications" on public.membership_applications
  for all using (public.is_active_admin()) with check (public.is_active_admin());

create policy "Admins manage messages" on public.contact_messages
  for all using (public.is_active_admin()) with check (public.is_active_admin());

create policy "Admins read admin_roles" on public.admin_roles
  for select using (public.is_active_admin());

create policy "Super admins manage admin_roles" on public.admin_roles
  for all using (public.is_super_admin()) with check (public.is_super_admin());

create policy "Admins update club settings" on public.club_settings
  for all using (public.is_active_admin()) with check (public.is_active_admin());
