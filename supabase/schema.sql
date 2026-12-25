-- Beauty Place appointments. Run once in the Supabase SQL editor.
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
  customer_name text not null check (char_length(customer_name) between 2 and 80),
  phone text not null check (phone ~ '^\+?[0-9]{10,13}$'),
  service text not null, slot_date date not null check (slot_date >= current_date), slot_time time not null,
  notes text check (char_length(notes) <= 600), estimate_inr integer check (estimate_inr >= 0), design jsonb,
  status text not null default 'requested' check (status in ('requested','confirmed','completed','cancelled'))
);
-- one live booking per slot; a cancelled booking frees it
create unique index if not exists appointments_slot on public.appointments (slot_date, slot_time) where status <> 'cancelled';
alter table public.appointments enable row level security;
-- visitors may create a request but can never read anyone's details
create policy "public can request" on public.appointments for insert to anon with check (status = 'requested');
create or replace function public.booked_slots(day date) returns table (slot_time time)
  language sql stable security definer set search_path = '' as $$ select a.slot_time from public.appointments a where a.slot_date = day and a.status <> 'cancelled' $$;
grant execute on function public.booked_slots(date) to anon;

-- Optional: design previews shared in WhatsApp booking messages. Private bucket; the site's server uploads with the
-- service role key and shares 30-day signed links. Images contain only the rendered hand, never customer details.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('design-previews', 'design-previews', false, 2500000, array['image/jpeg']) on conflict (id) do nothing;

-- Custom nail orders sent from the studio on WhatsApp (app/api/order). Written only by the site's server with the service
-- role key: row level security is on and there are deliberately no policies, so no browser key can read or write orders.
-- An order starts as 'Pending Customer Submission' (WhatsApp was opened with the message, which the customer still has to send);
-- the salon moves it on by hand once the message arrives.
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
  order_ref text not null unique check (order_ref ~ '^BP-[A-Z0-9]{6}$'),
  request_id uuid not null unique,
  status text not null default 'Pending Customer Submission'
    check (status in ('Pending Customer Submission', 'Received', 'Confirmed', 'Completed', 'Cancelled')),
  customer_name text not null check (char_length(customer_name) between 2 and 80),
  whatsapp_number text not null check (whatsapp_number ~ '^\+?[0-9]{10,13}$'),
  preferred_date date not null, preferred_time time not null,
  notes text check (char_length(notes) <= 600),
  customization jsonb not null, pricing jsonb not null, estimate_inr integer not null check (estimate_inr >= 0),
  preview_url text, preview_path text
);
create index if not exists orders_created on public.orders (created_at desc);
alter table public.orders enable row level security;
