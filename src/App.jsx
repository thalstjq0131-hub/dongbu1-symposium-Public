// src/App.jsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  Sparkles,
  Plus,
  X,
  Search,
  Trash2,
  Inbox,
  Loader2,
  AlertCircle,
} from 'lucide-react';

import {
  supabase,
  isSupabaseConfigured,
  fetchEntries,
  insertEntries,
  updateEntryDb,
  deleteEntryDb,
  deleteEntriesDb,
  clearAssigneeForEntries,
  fetchManagers,
  replaceManagers,
  dbToEntry,
} from './lib/supabase';

import Dashboard from './components/Dashboard';
import AssigneeFilter from './components/AssigneeFilter';
import EntryCard from './components/EntryCard';
import AddPanel from './components/AddPanel';
import ManagerSettings from './components/ManagerSettings';

export default function App() {
  const [entries, setEntries] = useState([]);
  const [managers, setManagers] = useState([]);
  const [hydrated, setHydrated] = useState(false);
  const [loadError, setLoadError] = useState(null);

  // UI state
  const [adding, setAdding] = useState(false);
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [managerSettingsOpen, setManagerSettingsOpen] = useState(false);
  const [activeAssignee, setActiveAssignee] = useState(null);
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [bulkDeleteConfirmOpen, setBulkDeleteConfirmOpen] = useState(false);
  const [opError, setOpError] = useState(null);

  // === 초기 로드 ===
  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!isSupabaseConfigured) {
        if (!mounted) return;
        setLoadError(
          'Supabase 환경변수가 설정되지 않았습니다.\n\n' +
            '.env.local 파일에 다음 두 값을 추가하세요:\n' +
            '  VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co\n' +
            '  VITE_SUPABASE_ANON_KEY=eyJhbGc...\n\n' +
            'Vercel에 배포한 경우 Vercel Settings → Environment Variables에서 추가하세요.'
        );
        setHydrated(true);
        return;
      }
      try {
        const [entriesData, managersData] = await Promise.all([
          fetchEntries(),
          fetchManagers(),
        ]);
        if (!mounted) return;
        setEntries(entriesData);
        setManagers(managersData);
        setHydrated(true);
      } catch (err) {
        console.error('Load error:', err);
        if (!mounted) return;
        setLoadError(
          '데이터를 불러올 수 없습니다. Supabase 설정이 올바른지 확인해주세요.\n' +
            (err?.message || '')
        );
        setHydrated(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // === 실시간 구독 ===
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const channel = supabase
      .channel('sinbaram-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'entries' },
        (payload) => {
          setEntries((prev) => {
            if (payload.eventType === 'INSERT') {
              const newEntry = dbToEntry(payload.new);
              // 이미 있으면 추가하지 않음 (낙관적 업데이트 후 실시간 알림 도착 케이스)
              if (prev.some((e) => e.id === newEntry.id)) return prev;
              return [newEntry, ...prev].sort((a, b) =>
                (b.registeredAt || '').localeCompare(a.registeredAt || '')
              );
            }
            if (payload.eventType === 'UPDATE') {
              const updated = dbToEntry(payload.new);
              return prev.map((e) => (e.id === updated.id ? updated : e));
            }
            if (payload.eventType === 'DELETE') {
              return prev.filter((e) => e.id !== payload.old.id);
            }
            return prev;
          });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'managers' },
        async () => {
          // 담당자 변경은 통째로 재조회 (순서/색상 일관성)
          try {
            const fresh = await fetchManagers();
            setManagers(fresh);
          } catch (err) {
            console.error('Managers refresh error:', err);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // === 작업 핸들러들 ===

  const handleSaveNewEntries = async (newEntries) => {
    // 낙관적 업데이트
    setEntries((prev) => [...newEntries, ...prev]);
    try {
      await insertEntries(newEntries);
    } catch (err) {
      console.error('Insert error:', err);
      // 롤백
      const ids = new Set(newEntries.map((e) => e.id));
      setEntries((prev) => prev.filter((e) => !ids.has(e.id)));
      throw err;
    }
  };

  const updateEntry = useCallback(async (id, patch) => {
    // 낙관적 업데이트
    setEntries((prev) =>
      prev.map((e) => (e.id === id ? { ...e, ...patch } : e))
    );
    try {
      await updateEntryDb(id, patch);
    } catch (err) {
      console.error('Update error:', err);
      setOpError('수정에 실패했습니다. 새로고침 후 다시 시도해주세요.');
      // 재조회로 복원
      try {
        const fresh = await fetchEntries();
        setEntries(fresh);
      } catch {}
    }
  }, []);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    // 낙관적 업데이트
    setEntries((prev) => prev.filter((e) => e.id !== id));
    setSelectedIds((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    setDeleteTarget(null);
    try {
      await deleteEntryDb(id);
    } catch (err) {
      console.error('Delete error:', err);
      setOpError('삭제에 실패했습니다.');
      // 재조회
      try {
        const fresh = await fetchEntries();
        setEntries(fresh);
      } catch {}
    }
  };

  const bulkDelete = async () => {
    if (selectedIds.size === 0) return;
    const ids = Array.from(selectedIds);
    // 낙관적 업데이트
    setEntries((prev) => prev.filter((e) => !selectedIds.has(e.id)));
    setSelectedIds(new Set());
    setBulkDeleteConfirmOpen(false);
    try {
      await deleteEntriesDb(ids);
    } catch (err) {
      console.error('Bulk delete error:', err);
      setOpError('일괄 삭제에 실패했습니다.');
      try {
        const fresh = await fetchEntries();
        setEntries(fresh);
      } catch {}
    }
  };

  const saveManagers = async (newList) => {
    const oldNames = new Set(managers.map((m) => m.name));
    const newNames = new Set(newList.map((m) => m.name));
    const removed = [...oldNames].filter((n) => !newNames.has(n));

    // 낙관적 업데이트
    if (removed.length > 0) {
      setEntries((prev) =>
        prev.map((e) =>
          e.assignee && removed.includes(e.assignee)
            ? { ...e, assignee: null }
            : e
        )
      );
      if (activeAssignee && removed.includes(activeAssignee)) {
        setActiveAssignee(null);
      }
    }
    setManagers(newList);

    try {
      // 1) entries에서 삭제된 담당자 해제
      if (removed.length > 0) {
        await clearAssigneeForEntries(removed);
      }
      // 2) managers 교체
      await replaceManagers(newList);
    } catch (err) {
      console.error('Save managers error:', err);
      setOpError('담당자 변경 저장에 실패했습니다.');
      // 재조회로 복원
      try {
        const [freshEntries, freshManagers] = await Promise.all([
          fetchEntries(),
          fetchManagers(),
        ]);
        setEntries(freshEntries);
        setManagers(freshManagers);
      } catch {}
    }
  };

  // === 선택 핸들러 ===
  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const clearSelection = () => setSelectedIds(new Set());
  const selectAllFiltered = () => setSelectedIds(new Set(filtered.map((e) => e.id)));

  // === 계산값 ===
  const displayEntries = (() => {
    if (activeAssignee === null) return entries;
    if (activeAssignee === '__unassigned__') {
      return entries.filter((e) => !e.assignee);
    }
    return entries.filter((e) => e.assignee === activeAssignee);
  })();

  const assigneeCounts = (() => {
    const counts = { __unassigned__: 0 };
    managers.forEach((m) => {
      counts[m.name] = 0;
    });
    entries.forEach((e) => {
      if (e.assignee && counts[e.assignee] !== undefined) {
        counts[e.assignee]++;
      } else if (!e.assignee) {
        counts.__unassigned__++;
      }
    });
    return counts;
  })();

  const stats = (() => {
    const s = { codeO: 0, codeX: 0, rxO: 0, rxX: 0 };
    displayEntries.forEach((e) => {
      if (e.hasCode === 'O') s.codeO++;
      else if (e.hasCode === 'X') s.codeX++;
      if (e.hasPrescription === 'O') s.rxO++;
      else if (e.hasPrescription === 'X') s.rxX++;
    });
    return s;
  })();

  const filtered = displayEntries.filter((e) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (e.hospital || '').toLowerCase().includes(q) ||
      (e.address || '').toLowerCase().includes(q) ||
      (e.date || '').toLowerCase().includes(q) ||
      (e.licenseDate || '').toLowerCase().includes(q) ||
      (e.statusNote || '').toLowerCase().includes(q) ||
      (e.assignee || '').toLowerCase().includes(q)
    );
  });

  // === 렌더 ===

  if (loadError) {
    return (
      <div
        className="min-h-screen w-full flex items-center justify-center p-6"
        style={{
          background: 'radial-gradient(ellipse at top, #f5f3ee 0%, #ebe7df 100%)',
        }}
      >
        <div className="max-w-md bg-white rounded-2xl shadow-lg border border-stone-200 p-6">
          <AlertCircle className="w-8 h-8 text-red-600 mb-3" />
          <h1 className="text-lg font-bold text-stone-900 mb-2">
            데이터를 불러올 수 없습니다
          </h1>
          <p className="text-sm text-stone-600 whitespace-pre-wrap">
            {loadError}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen w-full"
      style={{
        background:
          'radial-gradient(ellipse at top, #f5f3ee 0%, #ebe7df 100%)',
      }}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-12">
        {/* Header */}
        <header className="mb-6 sm:mb-8 flex items-start justify-between gap-4 flex-wrap">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-2 sm:mb-3">
              <Sparkles className="w-4 h-4 text-amber-700" strokeWidth={2.5} />
              <span className="text-[10px] sm:text-xs uppercase tracking-[0.2em] text-amber-800 font-semibold">
                Sinbaram Status Board
              </span>
            </div>
            <h1
              className="text-3xl sm:text-4xl md:text-5xl font-bold text-stone-900 tracking-tight mb-2"
              style={{ letterSpacing: '-0.03em' }}
            >
              신바람 현황
            </h1>
            <p className="text-stone-600 text-sm sm:text-base leading-relaxed">
              메일 스크린샷에서 신규처 정보를 자동 정리하고 게시판으로 관리합니다.
            </p>
          </div>
        </header>

        {/* 현황판 */}
        <Dashboard
          displayEntries={displayEntries}
          managers={managers}
          activeAssignee={activeAssignee}
          stats={stats}
          onOpenManagerSettings={() => setManagerSettingsOpen(true)}
        />

        {/* 담당자별 필터 */}
        {entries.length > 0 && (
          <AssigneeFilter
            managers={managers}
            assigneeCounts={assigneeCounts}
            totalCount={entries.length}
            activeAssignee={activeAssignee}
            onChange={setActiveAssignee}
          />
        )}

        {/* 검색 + 추가 버튼 */}
        <div className="flex items-center gap-3 mb-5 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="병원명, 주소로 검색..."
              className="w-full bg-white border border-stone-200 rounded-xl pl-10 pr-4 py-3 text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-stone-900 focus:border-transparent transition-all"
              style={{ fontSize: '16px' }}
            />
          </div>
          <button
            onClick={() => setAdding(true)}
            className="bg-stone-900 hover:bg-stone-800 active:bg-stone-700 text-amber-50 font-semibold px-4 sm:px-5 py-3 rounded-xl transition-all duration-200 flex items-center gap-2 shadow-md hover:shadow-lg whitespace-nowrap"
          >
            <Plus className="w-4 h-4" strokeWidth={2.5} />
            <span className="hidden sm:inline">신규처 추가</span>
            <span className="sm:hidden">추가</span>
          </button>
        </div>

        {/* 선택 액션 바 */}
        {selectedIds.size > 0 && (
          <div className="sticky top-2 sm:top-4 z-30 mb-4 bg-stone-900 text-amber-50 rounded-xl shadow-2xl px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={clearSelection}
                className="flex-shrink-0 w-7 h-7 rounded-md hover:bg-stone-700 transition-colors flex items-center justify-center"
                title="선택 취소"
              >
                <X className="w-4 h-4" />
              </button>
              <span className="font-bold text-sm">
                {selectedIds.size}개 선택됨
              </span>
              {filtered.length > selectedIds.size && (
                <button
                  onClick={selectAllFiltered}
                  className="text-xs font-medium text-amber-200/80 hover:text-amber-50 hover:underline"
                >
                  전체 선택 ({filtered.length})
                </button>
              )}
            </div>
            <button
              onClick={() => setBulkDeleteConfirmOpen(true)}
              className="flex-shrink-0 bg-red-600 hover:bg-red-700 px-3 py-1.5 rounded-lg font-semibold text-xs flex items-center gap-1.5 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {selectedIds.size}건 삭제
            </button>
          </div>
        )}

        {/* 게시판 */}
        {!hydrated ? (
          <div className="bg-white rounded-2xl border border-stone-200 p-8 sm:p-12 flex items-center justify-center">
            <Loader2 className="w-5 h-5 animate-spin text-stone-400" />
          </div>
        ) : entries.length === 0 ? (
          <div className="bg-white rounded-2xl border border-stone-200 p-8 sm:p-12 text-center">
            <div className="w-14 h-14 rounded-full bg-stone-100 flex items-center justify-center mx-auto mb-4">
              <Inbox className="w-6 h-6 text-stone-400" />
            </div>
            <h3 className="text-lg font-semibold text-stone-900 mb-1">
              아직 등록된 신규처가 없습니다
            </h3>
            <p className="text-sm text-stone-500 mb-5">
              신바람 메일 스크린샷을 추가하여 시작해보세요.
            </p>
            <button
              onClick={() => setAdding(true)}
              className="bg-stone-900 hover:bg-stone-800 active:bg-stone-700 text-amber-50 font-semibold px-5 py-3 rounded-xl transition-all inline-flex items-center gap-2 shadow-md"
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} />
              첫 신규처 추가하기
            </button>
          </div>
        ) : filtered.length === 0 && search.trim() ? (
          <div className="bg-white rounded-2xl border border-stone-200 p-8 sm:p-12 text-center">
            <Search className="w-6 h-6 text-stone-400 mx-auto mb-3" />
            <p className="text-stone-600">
              <span className="font-semibold">"{search}"</span>에 대한 검색
              결과가 없습니다.
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-stone-200 p-8 sm:p-12 text-center">
            <div className="w-14 h-14 rounded-full bg-stone-100 flex items-center justify-center mx-auto mb-4">
              <Inbox className="w-6 h-6 text-stone-400" />
            </div>
            <h3 className="text-lg font-semibold text-stone-900 mb-1">
              {activeAssignee === '__unassigned__'
                ? '담당자 미지정 게시글이 없습니다'
                : `${activeAssignee} 담당 게시글이 없습니다`}
            </h3>
            <p className="text-sm text-stone-500 mb-5">
              다른 담당자를 선택하거나 전체를 확인해보세요.
            </p>
            <button
              onClick={() => setActiveAssignee(null)}
              className="bg-stone-900 hover:bg-stone-800 active:bg-stone-700 text-amber-50 font-semibold px-5 py-3 rounded-xl transition-all inline-flex items-center gap-2 shadow-md"
            >
              <X className="w-4 h-4" strokeWidth={2.5} />
              필터 해제하기
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filtered.map((entry) => {
              const num =
                entries.length - entries.findIndex((e) => e.id === entry.id);
              return (
                <EntryCard
                  key={entry.id}
                  entry={entry}
                  num={num}
                  isSelected={selectedIds.has(entry.id)}
                  managers={managers}
                  onToggleSelect={toggleSelect}
                  onUpdate={updateEntry}
                  onDelete={setDeleteTarget}
                  onOpenSettings={() => setManagerSettingsOpen(true)}
                />
              );
            })}
          </div>
        )}

        {/* 모달들 */}
        {adding && (
          <AddPanel
            entries={entries}
            onClose={() => setAdding(false)}
            onSaveAll={handleSaveNewEntries}
          />
        )}

        {deleteTarget && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: 'rgba(28, 25, 23, 0.5)' }}
            onClick={() => setDeleteTarget(null)}
          >
            <div
              className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center flex-shrink-0">
                  <Trash2 className="w-5 h-5 text-red-600" />
                </div>
                <div>
                  <h3 className="font-bold text-stone-900 text-lg">
                    삭제하시겠습니까?
                  </h3>
                  <p className="text-sm text-stone-600 mt-1">
                    <span className="font-semibold">
                      {deleteTarget.hospital}
                    </span>{' '}
                    항목이 영구적으로 삭제됩니다. 이 작업은 되돌릴 수 없습니다.
                  </p>
                </div>
              </div>
              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => setDeleteTarget(null)}
                  className="px-4 py-2.5 bg-white border border-stone-200 text-stone-700 rounded-lg hover:bg-stone-50 transition-all font-medium text-sm"
                >
                  취소
                </button>
                <button
                  onClick={confirmDelete}
                  className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-all font-semibold text-sm"
                >
                  삭제
                </button>
              </div>
            </div>
          </div>
        )}

        {bulkDeleteConfirmOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: 'rgba(28, 25, 23, 0.5)' }}
            onClick={() => setBulkDeleteConfirmOpen(false)}
          >
            <div
              className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center flex-shrink-0">
                  <Trash2 className="w-5 h-5 text-red-600" />
                </div>
                <div>
                  <h3 className="font-bold text-stone-900 text-lg">
                    {selectedIds.size}건 일괄 삭제
                  </h3>
                  <p className="text-sm text-stone-600 mt-1">
                    선택한{' '}
                    <span className="font-bold text-red-600">
                      {selectedIds.size}건
                    </span>
                    의 게시글이 영구적으로 삭제됩니다. 이 작업은 되돌릴 수 없습니다.
                  </p>
                </div>
              </div>
              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => setBulkDeleteConfirmOpen(false)}
                  className="px-4 py-2.5 bg-white border border-stone-200 text-stone-700 rounded-lg hover:bg-stone-50 transition-all font-medium text-sm"
                >
                  취소
                </button>
                <button
                  onClick={bulkDelete}
                  className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-all font-semibold text-sm flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {selectedIds.size}건 모두 삭제
                </button>
              </div>
            </div>
          </div>
        )}

        {managerSettingsOpen && (
          <ManagerSettings
            managers={managers}
            entries={entries}
            onSave={saveManagers}
            onClose={() => setManagerSettingsOpen(false)}
          />
        )}

        {/* 작업 에러 토스트 */}
        {opError && (
          <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 bg-red-600 text-white rounded-xl shadow-2xl px-4 py-3 flex items-center gap-2 max-w-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span className="text-sm">{opError}</span>
            <button
              onClick={() => setOpError(null)}
              className="ml-auto text-white/80 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Footer */}
        <footer className="mt-10 text-center">
          <p className="text-xs text-stone-400">
            Powered by Claude · 모든 사용자가 실시간으로 데이터를 공유합니다
          </p>
        </footer>
      </div>
    </div>
  );
}
