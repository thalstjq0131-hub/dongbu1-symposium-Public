-- ============================================
-- 신바람 현황 - Supabase 스키마
-- Supabase SQL Editor에 그대로 붙여넣고 실행
-- ============================================

-- 1. entries 테이블 (신바람 게시글)
create table if not exists entries (
  id text primary key,
  hospital text,
  address text,
  license_date text,
  date text,
  has_code text,            -- 'O' | 'X' | null
  has_prescription text,    -- 'O' | 'X' | null
  status_note text,
  assignee text,
  registered_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 인덱스 (조회 성능)
create index if not exists entries_registered_at_idx on entries (registered_at desc);
create index if not exists entries_assignee_idx on entries (assignee);

-- 2. managers 테이블 (담당자 목록)
create table if not exists managers (
  id bigserial primary key,
  name text unique not null,
  color text not null,
  position int default 0,
  updated_at timestamptz default now()
);

-- 3. 기본 담당자 6명 추가 (이미 있으면 무시)
insert into managers (name, color, position) values
  ('김은종', 'bg-rose-500', 1),
  ('김은주', 'bg-amber-500', 2),
  ('소민섭', 'bg-emerald-500', 3),
  ('이상원', 'bg-sky-500', 4),
  ('최진혁', 'bg-violet-500', 5),
  ('허종환', 'bg-orange-500', 6)
on conflict (name) do nothing;

-- 4. Row Level Security - 익명 사용자도 모두 읽기/쓰기 가능
alter table entries enable row level security;
alter table managers enable row level security;

-- 기존 정책 제거 후 재생성 (멱등성)
drop policy if exists "Anyone can read entries" on entries;
drop policy if exists "Anyone can insert entries" on entries;
drop policy if exists "Anyone can update entries" on entries;
drop policy if exists "Anyone can delete entries" on entries;

drop policy if exists "Anyone can read managers" on managers;
drop policy if exists "Anyone can insert managers" on managers;
drop policy if exists "Anyone can update managers" on managers;
drop policy if exists "Anyone can delete managers" on managers;

create policy "Anyone can read entries" on entries for select using (true);
create policy "Anyone can insert entries" on entries for insert with check (true);
create policy "Anyone can update entries" on entries for update using (true);
create policy "Anyone can delete entries" on entries for delete using (true);

create policy "Anyone can read managers" on managers for select using (true);
create policy "Anyone can insert managers" on managers for insert with check (true);
create policy "Anyone can update managers" on managers for update using (true);
create policy "Anyone can delete managers" on managers for delete using (true);

-- 5. 실시간 구독 활성화 (다른 사람의 변경사항이 바로 보이도록)
alter publication supabase_realtime add table entries;
alter publication supabase_realtime add table managers;
