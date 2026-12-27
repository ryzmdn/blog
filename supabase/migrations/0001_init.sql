create extension if not exists pgcrypto;

create table if not exists public.authors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  position text not null,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null default '',
  content_markdown text not null default '',
  thumbnail_url text,
  status text not null default 'draft' check (status in ('draft', 'published', 'scheduled')),
  published_at timestamptz,
  featured boolean not null default false,
  tags text[] not null default '{}',
  read_time integer not null default 1 check (read_time > 0),
  views bigint not null default 0 check (views >= 0),
  author_id uuid references public.authors(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search_vector tsvector
);

create index if not exists posts_status_published_at_idx
  on public.posts (status, published_at desc);

create index if not exists posts_tags_gin_idx
  on public.posts using gin (tags);

create index if not exists posts_search_vector_gin_idx
  on public.posts using gin (search_vector);

create index if not exists posts_author_id_idx
  on public.posts (author_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists authors_set_updated_at on public.authors;
create trigger authors_set_updated_at
  before update on public.authors
  for each row
  execute function public.set_updated_at();

drop trigger if exists posts_set_updated_at on public.posts;
create trigger posts_set_updated_at
  before update on public.posts
  for each row
  execute function public.set_updated_at();

create or replace function public.posts_update_search_vector()
returns trigger
language plpgsql
as $$
begin
  new.search_vector :=
    setweight(to_tsvector('simple', coalesce(new.title, '')), 'A') ||
    setweight(
      to_tsvector(
        'simple',
        coalesce(new.description, '') || ' ' || coalesce(array_to_string(new.tags, ' '), '')
      ),
      'B'
    ) ||
    setweight(to_tsvector('simple', coalesce(new.content_markdown, '')), 'C');
  return new;
end;
$$;

drop trigger if exists posts_search_vector_trigger on public.posts;
create trigger posts_search_vector_trigger
  before insert or update of title, description, tags, content_markdown on public.posts
  for each row
  execute function public.posts_update_search_vector();

alter table public.authors enable row level security;
alter table public.posts enable row level security;

drop policy if exists "Public can read authors" on public.authors;
create policy "Public can read authors"
  on public.authors
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can read published posts" on public.posts;
create policy "Public can read published posts"
  on public.posts
  for select
  to anon, authenticated
  using (
    status in ('published', 'scheduled')
    and published_at is not null
    and published_at <= now()
  );

create or replace function public.increment_view(post_id uuid)
returns bigint
language sql
security definer
set search_path = public
as $$
  update public.posts
  set views = views + 1
  where id = post_id
    and status in ('published', 'scheduled')
    and published_at is not null
    and published_at <= now()
  returning views;
$$;

grant execute on function public.increment_view(uuid) to anon, authenticated;

create or replace function public.search_posts(search_query text)
returns setof public.posts
language sql
stable
security invoker
set search_path = public
as $$
  select p.*
  from public.posts p
  cross join websearch_to_tsquery('simple', trim(search_query)) q
  where trim(coalesce(search_query, '')) <> ''
    and p.status in ('published', 'scheduled')
    and p.published_at is not null
    and p.published_at <= now()
    and p.search_vector @@ q
  order by ts_rank(p.search_vector, q) desc, p.published_at desc;
$$;

grant execute on function public.search_posts(text) to anon, authenticated;

insert into storage.buckets (id, name, public)
values ('blog-media', 'blog-media', true)
on conflict (id) do update set public = true;

drop policy if exists "Public can view blog media" on storage.objects;
create policy "Public can view blog media"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'blog-media');
