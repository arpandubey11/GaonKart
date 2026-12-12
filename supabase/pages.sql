-- Run after GaonKart-setup-v2.sql. Deletes nothing. Safe to run again.
create table if not exists site(key text primary key, value text not null default '');
alter table site enable row level security;
insert into site(key,value) values
('phone',''),('email',''),('address',''),('hours','8 AM to 8 PM, all days'),
('about','GaonKart delivers items from registered local shops to homes in nearby villages. Prices are shown in Indian Rupees on each item. A delivery charge for your village is shown before you order. Payment is cash on delivery.'),
('privacy',E'We collect your name, mobile number, address and order details only to deliver your order. These are shared with the shop and the delivery partner handling it. If you use "current location", it is used on your phone to find the nearest village and is not saved. We do not sell your data. To ask for your data to be corrected or deleted, contact us.'),
('terms',E'Items are sold by the registered shop; GaonKart arranges the order and delivery. Give a correct name, mobile number and address. A shop may decline an order, for example if an item is out of stock or the address is too far. Delivery time is an estimate. Share your delivery PIN only after receiving your items. Fake orders may be blocked.'),
('refund',E'Cancellation: you can cancel free before the shop accepts the order.\nWrong, damaged or missing item: tell us within 24 hours of delivery. We will replace it or return the money.\nRefunds: approved refunds are returned within 7 working days.'),
('delivery',E'We deliver only in the villages listed in the app. Orders are usually delivered the same day during working hours, often within 30 to 60 minutes. The delivery charge is shown before you place the order.')
on conflict do nothing;
create or replace function site_info() returns jsonb language sql security definer set search_path=public as $$
  select coalesce(jsonb_object_agg(key,value),'{}') from site $$;
create or replace function save_site(p_pw text,p_data jsonb) returns jsonb language plpgsql security definer set search_path=public as $$
declare r jsonb;
begin
  r:=partner('ADMIN',p_pw);
  if r ? 'error' then return r; end if;
  update site s set value=left(d.value,5000) from jsonb_each_text(p_data) d where d.key=s.key;
  return '{"ok":true}';
end $$;
grant execute on function site_info(), save_site(text,jsonb) to anon;
