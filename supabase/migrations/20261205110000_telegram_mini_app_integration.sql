create table if not exists public.tradebot_telegram_users (
  telegram_user_id text primary key,
  account_email text not null unique references public.tradebot_accounts(email) on delete cascade,
  username text,
  first_name text not null default '',
  last_name text not null default '',
  photo_url text,
  language_code text,
  is_premium boolean not null default false,
  allows_write_to_pm boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_auth_at timestamptz not null default now()
);

create index if not exists tradebot_telegram_users_account_email_idx on public.tradebot_telegram_users(account_email);
create index if not exists tradebot_telegram_users_username_idx on public.tradebot_telegram_users(username);

create table if not exists public.tradebot_platform_config (
  id text primary key,
  web_access_enabled boolean not null default true,
  telegram_enabled boolean not null default false,
  bot_username text,
  mini_app_url text,
  menu_button_text text not null default 'Open Ally Invest',
  bot_token_encrypted text,
  updated_at timestamptz not null default now()
);

insert into public.tradebot_platform_config (id, web_access_enabled, telegram_enabled, menu_button_text)
values ('default', true, false, 'Open Ally Invest')
on conflict (id) do nothing;

alter table public.tradebot_telegram_users enable row level security;
alter table public.tradebot_platform_config enable row level security;
revoke all on public.tradebot_telegram_users from anon, authenticated;
revoke all on public.tradebot_platform_config from anon, authenticated;