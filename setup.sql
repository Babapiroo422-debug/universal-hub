-- UNIVERSAL HUB: güvenli ilk uygulama politikaları
-- Bu dosyayı Supabase > SQL Editor > New query alanında çalıştır.
-- Daha önce oluşturduğun tabloları silmez.

create or replace function public.is_hub_owner(check_hub_id uuid)
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.hubs h
    where h.id = check_hub_id
      and h.created_by = (select auth.uid())
  );
$$;

revoke all on function public.is_hub_owner(uuid) from public;
grant execute on function public.is_hub_owner(uuid) to authenticated;

-- Yeni kayıt olan kullanıcı için profil oluştur.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, username, full_name)
  values (
    new.id,
    nullif(new.raw_user_meta_data ->> 'username', ''),
    nullif(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Profiles: yalnızca kendi profilini görme/düzenleme.
drop policy if exists "Users can view own profile" on public.profiles;
drop policy if exists "Users can create own profile" on public.profiles;
drop policy if exists "Users can update own profile" on public.profiles;
create policy "profile_select_self" on public.profiles
for select to authenticated using (id = (select auth.uid()));
create policy "profile_insert_self" on public.profiles
for insert to authenticated with check (id = (select auth.uid()));
create policy "profile_update_self" on public.profiles
for update to authenticated using (id = (select auth.uid()))
with check (id = (select auth.uid()));

-- Hubs: kullanıcı kendi hub'ını oluşturur; yalnızca üye olduğu hub'ları görür.
drop policy if exists "Members can view their hubs" on public.hubs;
create policy "hub_select_members" on public.hubs
for select to authenticated using (public.is_hub_member(id));
create policy "hub_insert_owner" on public.hubs
for insert to authenticated with check (created_by = (select auth.uid()));
create policy "hub_update_owner" on public.hubs
for update to authenticated using (public.is_hub_owner(id))
with check (created_by = (select auth.uid()));
create policy "hub_delete_owner" on public.hubs
for delete to authenticated using (public.is_hub_owner(id));

-- Hub üyelikleri: üyeler listeyi görebilir. Yeni hub sahibi kendisini ekleyebilir.
drop policy if exists "Members can view hub membership" on public.hub_members;
create policy "membership_select_members" on public.hub_members
for select to authenticated using (public.is_hub_member(hub_id));
create policy "membership_insert_owner_self" on public.hub_members
for insert to authenticated
with check (
  user_id = (select auth.uid())
  and public.is_hub_owner(hub_id)
);
create policy "membership_delete_owner_or_self" on public.hub_members
for delete to authenticated
using (user_id = (select auth.uid()) or public.is_hub_owner(hub_id));

-- Roller: üye okuyabilir, sadece hub sahibi yönetebilir.
drop policy if exists "Members can view hub roles" on public.hub_roles;
create policy "roles_select_members" on public.hub_roles
for select to authenticated using (public.is_hub_member(hub_id));
create policy "roles_insert_owner" on public.hub_roles
for insert to authenticated with check (public.is_hub_owner(hub_id));
create policy "roles_update_owner" on public.hub_roles
for update to authenticated using (public.is_hub_owner(hub_id))
with check (public.is_hub_owner(hub_id));
create policy "roles_delete_owner" on public.hub_roles
for delete to authenticated using (public.is_hub_owner(hub_id));

-- Forum: sadece üye okuyabilir; üye kendi adına konu/cevap yazabilir.
drop policy if exists "Members can view forum categories" on public.forum_categories;
create policy "categories_select_members" on public.forum_categories
for select to authenticated using (public.is_hub_member(hub_id));
create policy "categories_insert_owner" on public.forum_categories
for insert to authenticated with check (public.is_hub_owner(hub_id));

drop policy if exists "Members can view forum topics" on public.forum_topics;
create policy "topics_select_members" on public.forum_topics
for select to authenticated using (public.is_hub_member(hub_id));
create policy "topics_insert_members" on public.forum_topics
for insert to authenticated
with check (
  author_id = (select auth.uid())
  and public.is_hub_member(hub_id)
);
create policy "topics_update_author" on public.forum_topics
for update to authenticated
using (author_id = (select auth.uid()))
with check (author_id = (select auth.uid()) and public.is_hub_member(hub_id));
create policy "topics_delete_author_or_owner" on public.forum_topics
for delete to authenticated
using (author_id = (select auth.uid()) or public.is_hub_owner(hub_id));

drop policy if exists "Members can view forum replies" on public.forum_replies;
create policy "replies_select_members" on public.forum_replies
for select to authenticated
using (
  exists (
    select 1 from public.forum_topics t
    where t.id = topic_id and public.is_hub_member(t.hub_id)
  )
);
create policy "replies_insert_members" on public.forum_replies
for insert to authenticated
with check (
  author_id = (select auth.uid())
  and exists (
    select 1 from public.forum_topics t
    where t.id = topic_id and public.is_hub_member(t.hub_id)
  )
);
create policy "replies_delete_author" on public.forum_replies
for delete to authenticated using (author_id = (select auth.uid()));

-- İstemcinin tablo işlemleri için gerekli izinler.
grant select, insert, update, delete on public.hubs to authenticated;
grant select, insert, update, delete on public.hub_members to authenticated;
grant select, insert, update, delete on public.hub_roles to authenticated;
grant select, insert, update, delete on public.forum_categories to authenticated;
grant select, insert, update, delete on public.forum_topics to authenticated;
grant select, insert, update, delete on public.forum_replies to authenticated;
grant select, insert, update on public.profiles to authenticated;
