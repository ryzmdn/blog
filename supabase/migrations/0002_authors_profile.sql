alter table public.authors
  add column if not exists bio text not null default '',
  add column if not exists links jsonb not null default '[]'::jsonb;
