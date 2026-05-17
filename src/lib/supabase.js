// src/lib/supabase.js
// Supabase 클라이언트 + 데이터 액세스 함수들

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

if (!isSupabaseConfigured) {
  console.error(
    'Supabase 환경변수가 설정되지 않았습니다. .env.local에 VITE_SUPABASE_URL과 VITE_SUPABASE_ANON_KEY를 추가해주세요.'
  );
}

// 환경변수가 없으면 createClient 에 dummy URL을 넣어 throw 방지
// (앱은 isSupabaseConfigured 체크로 에러 화면 표시)
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder',
  {
    auth: { persistSession: false },
    realtime: { params: { eventsPerSecond: 10 } },
  }
);

// === 직렬화/역직렬화 ===
// DB의 snake_case ↔ 코드의 camelCase 매핑

export const dbToEntry = (row) => ({
  id: row.id,
  hospital: row.hospital,
  address: row.address,
  licenseDate: row.license_date,
  date: row.date,
  hasCode: row.has_code,
  hasPrescription: row.has_prescription,
  statusNote: row.status_note,
  assignee: row.assignee,
  registeredAt: row.registered_at,
});

export const entryToDb = (entry) => ({
  id: entry.id,
  hospital: entry.hospital ?? null,
  address: entry.address ?? null,
  license_date: entry.licenseDate ?? null,
  date: entry.date ?? null,
  has_code: entry.hasCode ?? null,
  has_prescription: entry.hasPrescription ?? null,
  status_note: entry.statusNote ?? null,
  assignee: entry.assignee ?? null,
  registered_at: entry.registeredAt ?? new Date().toISOString(),
});

// === entries 액세스 ===

export async function fetchEntries() {
  const { data, error } = await supabase
    .from('entries')
    .select('*')
    .order('registered_at', { ascending: false });
  if (error) throw error;
  return (data || []).map(dbToEntry);
}

export async function insertEntries(entries) {
  if (!entries || entries.length === 0) return [];
  const rows = entries.map(entryToDb);
  const { data, error } = await supabase
    .from('entries')
    .insert(rows)
    .select();
  if (error) throw error;
  return (data || []).map(dbToEntry);
}

export async function updateEntryDb(id, patch) {
  // patch: camelCase 부분 업데이트
  const dbPatch = {};
  if ('hospital' in patch) dbPatch.hospital = patch.hospital;
  if ('address' in patch) dbPatch.address = patch.address;
  if ('licenseDate' in patch) dbPatch.license_date = patch.licenseDate;
  if ('date' in patch) dbPatch.date = patch.date;
  if ('hasCode' in patch) dbPatch.has_code = patch.hasCode;
  if ('hasPrescription' in patch) dbPatch.has_prescription = patch.hasPrescription;
  if ('statusNote' in patch) dbPatch.status_note = patch.statusNote;
  if ('assignee' in patch) dbPatch.assignee = patch.assignee;
  dbPatch.updated_at = new Date().toISOString();

  const { error } = await supabase
    .from('entries')
    .update(dbPatch)
    .eq('id', id);
  if (error) throw error;
}

export async function deleteEntryDb(id) {
  const { error } = await supabase.from('entries').delete().eq('id', id);
  if (error) throw error;
}

export async function deleteEntriesDb(ids) {
  if (!ids || ids.length === 0) return;
  const { error } = await supabase.from('entries').delete().in('id', ids);
  if (error) throw error;
}

export async function clearAssigneeForEntries(removedAssigneeNames) {
  if (!removedAssigneeNames || removedAssigneeNames.length === 0) return;
  const { error } = await supabase
    .from('entries')
    .update({ assignee: null })
    .in('assignee', removedAssigneeNames);
  if (error) throw error;
}

// === managers 액세스 ===

export async function fetchManagers() {
  const { data, error } = await supabase
    .from('managers')
    .select('*')
    .order('position', { ascending: true })
    .order('id', { ascending: true });
  if (error) throw error;
  return (data || []).map((m) => ({ name: m.name, color: m.color }));
}

// 담당자 목록 전체 교체 - 트랜잭션 대용
export async function replaceManagers(newList) {
  // 1) 전체 삭제
  const { error: delError } = await supabase
    .from('managers')
    .delete()
    .neq('id', 0); // 모든 row 삭제
  if (delError) throw delError;

  // 2) 새로 삽입
  if (newList.length > 0) {
    const rows = newList.map((m, idx) => ({
      name: m.name,
      color: m.color,
      position: idx + 1,
    }));
    const { error: insError } = await supabase.from('managers').insert(rows);
    if (insError) throw insError;
  }
}
