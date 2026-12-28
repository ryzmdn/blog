create index if not exists posts_published_at_desc_idx
  on public.posts (published_at desc);

create or replace function public.get_schema_health()
returns jsonb
language sql
security definer
set search_path = public, pg_catalog
as $$
  select jsonb_build_object(
    'rls', jsonb_build_object(
      'authors', coalesce(
        (select c.relrowsecurity
         from pg_class c
         join pg_namespace n on n.oid = c.relnamespace
         where n.nspname = 'public' and c.relname = 'authors'),
        false
      ),
      'posts', coalesce(
        (select c.relrowsecurity
         from pg_class c
         join pg_namespace n on n.oid = c.relnamespace
         where n.nspname = 'public' and c.relname = 'posts'),
        false
      )
    ),
    'policies', coalesce(
      (select jsonb_agg(policyname order by policyname)
       from pg_policies
       where schemaname = 'public' and tablename in ('authors', 'posts')),
      '[]'::jsonb
    ),
    'indexes', coalesce(
      (select jsonb_agg(indexname order by indexname)
       from pg_indexes
       where schemaname = 'public' and tablename = 'posts'),
      '[]'::jsonb
    ),
    'triggers', coalesce(
      (select jsonb_agg(t.tgname order by t.tgname)
       from pg_trigger t
       join pg_class c on c.oid = t.tgrelid
       join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public'
         and c.relname in ('authors', 'posts')
         and not t.tgisinternal),
      '[]'::jsonb
    ),
    'functions', coalesce(
      (select jsonb_agg(p.proname order by p.proname)
       from pg_proc p
       join pg_namespace n on n.oid = p.pronamespace
       where n.nspname = 'public'
         and p.proname in ('increment_view', 'search_posts')),
      '[]'::jsonb
    )
  );
$$;

revoke all on function public.get_schema_health() from public, anon, authenticated;
grant execute on function public.get_schema_health() to service_role;
