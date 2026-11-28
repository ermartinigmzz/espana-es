create table public.espana_feedback (
 id uuid primary key, category text not null check(category in ('idea','problem','design','answer')),
 message text not null check(length(message) between 10 and 3000), page text not null check(length(page)<=200),
 created_at timestamptz not null default now(), notification_status text not null default 'pending' check(notification_status in ('pending','sent')),
 notified_at timestamptz
);
alter table public.espana_feedback enable row level security;
revoke all on public.espana_feedback from anon,authenticated;
grant select,insert,update on public.espana_feedback to service_role;
create index espana_feedback_pending on public.espana_feedback(created_at) where notification_status='pending';

