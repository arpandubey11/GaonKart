-- Run AFTER GaonKart-setup-v2.sql. Adds payments. Does not delete anything. Safe to run again.
begin;
alter table orders add column if not exists pay_method text not null default 'cod',
  add column if not exists paid boolean not null default false,
  add column if not exists paid_via text, add column if not exists cf_link text;

create or replace function place_online(p_village int,p_shop text,p_items jsonb,p_name text,p_phone text,p_address text,p_note text default '')
returns jsonb language plpgsql security definer set search_path=public as $$
declare r jsonb;
begin
  update orders set status='Cancelled' where status='Awaiting payment' and created_at<now()-interval '30 minutes';
  r:=place_order(p_village,p_shop,p_items,p_name,p_phone,p_address,p_note);
  update orders set pay_method='online',status='Awaiting payment',times='{}' where no=(r->>'no')::bigint;
  return r;
end $$;

create or replace function cancel_order(p_token uuid) returns void language sql security definer set search_path=public as $$
  select set_status(no,'Cancelled') from orders where token=p_token and status in('New','Awaiting payment') $$;

create or replace function set_link(p_no bigint,p_link text) returns void language sql security definer set search_path=public as $$
  update orders set cf_link=p_link where no=p_no $$;

create or replace function mark_paid(p_link text,p_amount numeric) returns void language sql security definer set search_path=public as $$
  update orders set paid=true,paid_via='online',
    status=case when status='Awaiting payment' then 'New' else status end,
    times=case when status='Awaiting payment' then times||jsonb_build_object('New',now()) else times end
  where cf_link=p_link and not paid and p_amount>=total $$;

-- an unpaid order that gets delivered was paid in cash
create or replace function cash_on_delivery() returns trigger language plpgsql set search_path=public as $$
begin
  if new.status='Delivered' and not new.paid then new.paid:=true; new.paid_via:='cash'; end if;
  return new;
end $$;
drop trigger if exists cash_on_delivery on orders;
create trigger cash_on_delivery before update on orders for each row execute function cash_on_delivery();

revoke execute on function set_link(bigint,text), mark_paid(text,numeric) from public, anon, authenticated;
grant execute on function set_link(bigint,text), mark_paid(text,numeric) to service_role;
grant execute on function place_online(int,text,jsonb,text,text,text,text), cancel_order(uuid) to anon;
commit;
