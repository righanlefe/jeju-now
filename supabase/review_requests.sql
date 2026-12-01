-- 일정 검수 신청 테이블. Supabase SQL Editor에서 한 번 실행하세요.
-- 사이트(공개 anon 키)는 "쓰기만" 할 수 있고, 읽기·수정·삭제는 대시보드(관리자)에서만 됩니다.
create table if not exists public.review_requests (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  name        text not null check (char_length(name) between 1 and 40),
  phone       text not null check (phone ~ '^[0-9+\-\s()]{8,20}$'),
  start_date  date not null,
  people      int  not null default 1 check (people between 1 and 99),
  plan        text check (char_length(plan) <= 4000),
  consent_at  timestamptz not null,
  source      text check (char_length(source) <= 200),
  status      text not null default 'new' check (status in ('new', 'in_progress', 'done')),
  memo        text
);
alter table public.review_requests enable row level security;

-- 방문자(anon)는 새 신청 넣기만. status·memo는 기본값만 허용.
grant insert (name, phone, start_date, people, plan, consent_at, source) on public.review_requests to anon;
drop policy if exists "anyone can submit" on public.review_requests;
create policy "anyone can submit" on public.review_requests
  for insert to anon
  with check (status = 'new' and memo is null and consent_at <= now() + interval '5 minutes');

-- 보관 기간(6개월) 지난 신청 삭제: pg_cron 확장을 켠 뒤 실행
-- select cron.schedule('purge-review-requests', '0 4 * * *', $$delete from public.review_requests where created_at < now() - interval '6 months'$$);
