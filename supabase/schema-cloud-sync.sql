-- PartyTime – Cloud-Synchronisierung
-- STATUS: VORBEREITET, NICHT AKTIV. Die App nutzt diese Tabellen noch nicht.
-- Voraussetzungen: Supabase Auth (jede Person meldet sich an) und ein privater Storage-Bucket "fotos".
-- Grundsatz: Niemand sieht Daten einer Gruppe, der er nicht angehört. Kein öffentlicher Lesezugriff.

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.group_members (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'mitglied' check (role in ('gastgeber', 'mitglied')),
  primary key (group_id, user_id)
);

create table if not exists public.profiles (
  id text primary key,                         -- pr_… aus der App
  owner uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 24),
  color text, avatar text, settings jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

create table if not exists public.evenings (
  id text primary key,
  group_id uuid not null references public.groups(id) on delete cascade,
  data jsonb not null,                         -- Teilnehmende, Spiele, Gewinner, Ablauf
  started_at timestamptz not null, ended_at timestamptz,
  created_by uuid not null references auth.users(id)
);

create table if not exists public.photos (
  id text primary key,
  group_id uuid not null references public.groups(id) on delete cascade,
  evening_id text references public.evenings(id) on delete cascade,
  storage_path text not null,                  -- im privaten Bucket "fotos": <group_id>/<id>.jpg
  profile_ids text[] not null default '{}',
  consent boolean not null check (consent),    -- ohne Zustimmung kein Datensatz
  created_by uuid not null references auth.users(id),
  taken_at timestamptz not null
);

alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.profiles enable row level security;
alter table public.evenings enable row level security;
alter table public.photos enable row level security;

create or replace function public.is_member(g uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from group_members where group_id = g and user_id = auth.uid());
$$;

create policy "Gruppen: Mitglieder lesen" on public.groups for select using (public.is_member(id));
create policy "Gruppen: anlegen" on public.groups for insert with check (created_by = auth.uid());
create policy "Gruppen: Ersteller löscht" on public.groups for delete using (created_by = auth.uid());

create policy "Mitglieder: sehen eigene Gruppen" on public.group_members for select using (public.is_member(group_id));
create policy "Mitglieder: Gastgeber verwaltet" on public.group_members for all
  using (exists (select 1 from group_members m where m.group_id = group_members.group_id and m.user_id = auth.uid() and m.role = 'gastgeber'))
  with check (exists (select 1 from group_members m where m.group_id = group_members.group_id and m.user_id = auth.uid() and m.role = 'gastgeber'));

create policy "Profile: nur Besitzer" on public.profiles for all using (owner = auth.uid()) with check (owner = auth.uid());

create policy "Abende: Mitglieder lesen" on public.evenings for select using (public.is_member(group_id));
create policy "Abende: Mitglieder schreiben" on public.evenings for insert with check (public.is_member(group_id) and created_by = auth.uid());
create policy "Abende: Ersteller ändert/löscht" on public.evenings for update using (created_by = auth.uid());
create policy "Abende: Ersteller löscht" on public.evenings for delete using (created_by = auth.uid());

create policy "Fotos: Mitglieder lesen" on public.photos for select using (public.is_member(group_id));
create policy "Fotos: Mitglieder hochladen" on public.photos for insert with check (public.is_member(group_id) and created_by = auth.uid());
create policy "Fotos: Fotograf oder Abgebildete löschen" on public.photos for delete
  using (created_by = auth.uid() or exists (select 1 from profiles p where p.owner = auth.uid() and p.id = any(photos.profile_ids)));

-- Storage (Bucket "fotos", privat): Zugriff nur für Mitglieder der Gruppe im ersten Pfadteil
-- create policy "Fotos lesen" on storage.objects for select using (bucket_id = 'fotos' and public.is_member((storage.foldername(name))[1]::uuid));
-- create policy "Fotos hochladen" on storage.objects for insert with check (bucket_id = 'fotos' and public.is_member((storage.foldername(name))[1]::uuid));
