-- Settings page (user, 2026-12-22): "Dice and play" choices follow the account. Everything that is about one device
-- (theme, background, size, motion) stays on the device. Safe to run twice.
alter table public.profiles add column if not exists settings jsonb not null default '{}'::jsonb;
alter table public.profiles drop constraint if exists profiles_settings_small;
alter table public.profiles add constraint profiles_settings_small check (jsonb_typeof(settings) = 'object' and pg_column_size(settings) < 4000);
grant update (settings) on public.profiles to authenticated;
