// src/lib/constants.js

export const MAX_MANAGERS = 8;

export const COLOR_PALETTE = [
  'bg-rose-500',
  'bg-amber-500',
  'bg-emerald-500',
  'bg-sky-500',
  'bg-violet-500',
  'bg-orange-500',
  'bg-pink-500',
  'bg-teal-500',
  'bg-blue-500',
  'bg-fuchsia-500',
  'bg-lime-500',
  'bg-cyan-500',
  'bg-indigo-500',
  'bg-red-500',
  'bg-yellow-500',
  'bg-purple-500',
];

export const findManagerColor = (name, managers) =>
  managers.find((m) => m.name === name)?.color || 'bg-stone-400';

export const pickNextColor = (managers) => {
  const used = new Set(managers.map((m) => m.color));
  return COLOR_PALETTE.find((c) => !used.has(c)) || COLOR_PALETTE[0];
};

// 모든 날짜를 "0000년 0월 0일" 형식으로 통일
export const formatKoreanDate = (raw) => {
  if (!raw || raw === '정보 없음') return raw || '-';

  let year, month, day;

  // 1. 한글 형식
  const koMatch = raw.match(/(\d{4})\s*년\s*(\d{1,2})\s*월\s*(\d{1,2})\s*일/);
  if (koMatch) {
    [, year, month, day] = koMatch;
  } else {
    // 2. 대시/슬래시/점 구분
    const sepMatch = raw.match(/(\d{4})[-./](\d{1,2})[-./](\d{1,2})/);
    if (sepMatch) {
      [, year, month, day] = sepMatch;
    } else {
      // 3. Date 객체로 파싱 시도
      const d = new Date(raw);
      if (!isNaN(d.getTime())) {
        year = d.getFullYear();
        month = d.getMonth() + 1;
        day = d.getDate();
      } else {
        return raw;
      }
    }
  }

  return `${year}년 ${parseInt(month, 10)}월 ${parseInt(day, 10)}일`;
};

export const formatRegistered = (iso) => {
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '-';
    const yyyy = d.getFullYear();
    const m = d.getMonth() + 1;
    const dd = d.getDate();
    return `${yyyy}년 ${m}월 ${dd}일`;
  } catch {
    return '-';
  }
};

// 중복 판별: 병원명 + 주소가 같으면 중복
export const norm = (s) => (s || '').replace(/\s+/g, '').trim();
export const isSameEntry = (a, b) =>
  norm(a.hospital) === norm(b.hospital) &&
  norm(a.address) === norm(b.address) &&
  norm(a.hospital) !== '' &&
  norm(a.address) !== '';
