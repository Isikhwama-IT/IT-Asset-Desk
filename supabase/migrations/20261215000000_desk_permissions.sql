-- Keep the existing staff roster independent of future Auth sign-ups.
create schema if not exists desk_private;
revoke all on schema desk_private from public;
grant usage on schema desk_private to authenticated;
create table desk_private.staff (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table desk_private.staff enable row level security;
grant select on desk_private.staff to authenticated;
create policy own_membership on desk_private.staff for select to authenticated
  using (user_id = (select auth.uid()));
insert into desk_private.staff
select id from auth.users where email_confirmed_at is not null
  and deleted_at is null and (banned_until is null or banned_until < now());

create function desk_private.is_admin() returns boolean
language sql stable security invoker set search_path = ''
as $$
  select coalesce(auth.jwt()->'app_metadata'->>'role' = 'admin'
    and auth.jwt()->>'aal' = 'aal2',false);
$$;
create function desk_private.has_access() returns boolean
language sql stable security invoker set search_path = ''
as $$
  select exists(select 1 from desk_private.staff where user_id = auth.uid())
    and (coalesce(auth.jwt()->'app_metadata'->>'role','viewer') <> 'admin'
      or desk_private.is_admin())
    and exists (
      select 1 from jsonb_array_elements(auth.jwt()->'amr') as method
      where (method->>'timestamp')::bigint > extract(epoch from now()) - 43200
        and method->>'method' in ('password','otp','sso/saml','oauth')
    );
$$;
revoke execute on all functions in schema desk_private from public,anon;
grant execute on all functions in schema desk_private to authenticated;

do $permissions$
declare
  target text;
  restricted boolean;
begin
  foreach target in array array[
    'assets','contacts','locations','categories','departments','statuses','job_levels',
    'asset_assignments','maintenance_records','asset_status_history','asset_retirements',
    'app_settings','asset_requests','activity_log','onboarding_cases','onboarding_activity_log',
    'onboarding_printer_assignments','onboarding_spend_items','onboarding_spend_item_units',
    'printers','printer_toner_orders','printer_paper_orders','printer_tickets',
    'printer_meter_readings','printer_snmp_readings','printer_trays','printer_contracts',
    'printer_contract_assignments','location_paper_stock','consumable_types','external_contacts',
    'tasks','task_follow_ups','task_updates','task_dependencies','task_checklist_items'
  ] loop
    if to_regclass('public.' || target) is null then continue; end if;
    restricted := target like 'onboarding_%' or target in ('asset_requests','activity_log');
    execute format('alter table public.%I enable row level security',target);
    execute format('revoke all on public.%I from anon, public',target);
    execute format('revoke truncate, references, trigger on public.%I from authenticated',target);
    execute format('create policy desk_members on public.%I as restrictive for all to authenticated
      using ((select desk_private.has_access())) with check ((select desk_private.has_access()))',target);
    if restricted then
      execute format('create policy desk_private_read on public.%I as restrictive for select to authenticated
        using ((select desk_private.is_admin()))',target);
    end if;
    if target = 'onboarding_spend_item_units' then
      execute format('create policy desk_admin on public.%I for all to authenticated
        using ((select desk_private.is_admin())) with check ((select desk_private.is_admin()))',target);
    end if;
    if target in ('activity_log','onboarding_activity_log') then
      execute format('revoke update, delete on public.%I from authenticated',target);
    end if;
    if target = 'activity_log' then
      execute format('create policy desk_actor on public.%I as restrictive for insert to authenticated
        with check (user_id = (select auth.uid()))',target);
    else
      execute format('create policy desk_insert on public.%I as restrictive for insert to authenticated
        with check ((select desk_private.is_admin()))',target);
    end if;
    execute format('create policy desk_update on public.%I as restrictive for update to authenticated
      using ((select desk_private.is_admin())) with check ((select desk_private.is_admin()))',target);
    execute format('create policy desk_delete on public.%I as restrictive for delete to authenticated
      using ((select desk_private.is_admin()))',target);
  end loop;
end
$permissions$;
grant select (id,name) on public.categories to anon;
drop policy if exists "Allow anon insert" on public.asset_requests;
