-- Run this once in Supabase SQL Editor. This is a standalone setup script, not a migration.
begin;

alter table public.profiles
  add column if not exists role text not null default 'student';

alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check check (role in ('student', 'admin'));

-- Remove the broad self-service write policies created during the prototype.
-- Students keep read access to lessons/grades and can only update their own
-- assignment completion state through the existing assignment update policy.
drop policy if exists "Users can create their own lessons" on public.lessons;
drop policy if exists "Users can update their own lessons" on public.lessons;
drop policy if exists "Users can delete their own lessons" on public.lessons;
drop policy if exists "Users can create their own assignments" on public.assignments;
drop policy if exists "Users can delete their own assignments" on public.assignments;
drop policy if exists "Users can create their own grades" on public.grades;
drop policy if exists "Users can update their own grades" on public.grades;
drop policy if exists "Users can delete their own grades" on public.grades;

create schema if not exists private;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on function private.is_admin() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.is_admin() to authenticated;

create or replace function private.protect_assignment_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() and (
    new.user_id is distinct from old.user_id
    or new.subject is distinct from old.subject
    or new.title is distinct from old.title
    or new.description is distinct from old.description
    or new.due_at is distinct from old.due_at
  ) then
    raise exception 'Students may only change assignment completion status';
  end if;
  return new;
end;
$$;

revoke all on function private.protect_assignment_fields() from public, anon, authenticated;

drop trigger if exists protect_assignment_fields_trigger on public.assignments;
create trigger protect_assignment_fields_trigger
before update on public.assignments
for each row execute function private.protect_assignment_fields();

create policy "Admins can view all profiles"
on public.profiles for select
to authenticated
using ((select private.is_admin()));

create policy "Admins can view all lessons"
on public.lessons for select to authenticated
using ((select private.is_admin()));
create policy "Admins can create lessons"
on public.lessons for insert to authenticated
with check ((select private.is_admin()));
create policy "Admins can update lessons"
on public.lessons for update to authenticated
using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins can delete lessons"
on public.lessons for delete to authenticated
using ((select private.is_admin()));

create policy "Admins can view all assignments"
on public.assignments for select to authenticated
using ((select private.is_admin()));
create policy "Admins can create assignments"
on public.assignments for insert to authenticated
with check ((select private.is_admin()));
create policy "Admins can update assignments"
on public.assignments for update to authenticated
using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins can delete assignments"
on public.assignments for delete to authenticated
using ((select private.is_admin()));

create policy "Admins can view all grades"
on public.grades for select to authenticated
using ((select private.is_admin()));
create policy "Admins can create grades"
on public.grades for insert to authenticated
with check ((select private.is_admin()));
create policy "Admins can update grades"
on public.grades for update to authenticated
using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins can delete grades"
on public.grades for delete to authenticated
using ((select private.is_admin()));

commit;

-- After registering your administrator account, run this separately and replace the email:
-- update public.profiles
-- set role = 'admin'
-- where id = (select id from auth.users where email = 'admin@example.com');
