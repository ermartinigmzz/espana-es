-- Caché de respuestas del chat (proyecto Supabase mgzsocial).
-- Solo service_role; sin lectura pública. Aplicar en SQL Editor o CLI.

create table if not exists public.espana_chat_cache (
  query_hash text primary key,
  query_normalized text not null,
  response text not null check (char_length(response) between 1 and 50000),
  sources jsonb not null default '[]'::jsonb,
  sede_context text,
  intent text,
  hit_count integer not null default 0 check (hit_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists espana_chat_cache_updated_at
  on public.espana_chat_cache (updated_at desc);

create index if not exists espana_chat_cache_sede
  on public.espana_chat_cache (sede_context)
  where sede_context is not null;

alter table public.espana_chat_cache enable row level security;

-- Sin policies: anon/authenticated quedan bloqueados por RLS + revoke.
-- service_role bypassa RLS en PostgREST/Supabase y necesita grants explícitos.
revoke all on public.espana_chat_cache from anon, authenticated;
grant select, insert, update, delete on public.espana_chat_cache to service_role;
