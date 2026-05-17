// src/components/ManagerSettings.jsx
import React, { useState, useEffect, useRef } from 'react';
import {
  Users,
  X,
  Plus,
  Pencil,
  Trash2,
  Check,
  AlertCircle,
} from 'lucide-react';
import { COLOR_PALETTE, MAX_MANAGERS, pickNextColor } from '../lib/constants';

export default function ManagerSettings({ managers, onSave, onClose, entries }) {
  const [list, setList] = useState(managers);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [editingIdx, setEditingIdx] = useState(null);
  const [editingName, setEditingName] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);
  const addInputRef = useRef(null);
  const editInputRef = useRef(null);

  useEffect(() => {
    if (adding && addInputRef.current) addInputRef.current.focus();
  }, [adding]);

  useEffect(() => {
    if (editingIdx !== null && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingIdx]);

  // 배경 스크롤 잠금
  useEffect(() => {
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = original;
    };
  }, []);

  const addManager = () => {
    const trimmed = newName.trim();
    if (!trimmed) {
      setAdding(false);
      setNewName('');
      return;
    }
    if (list.length >= MAX_MANAGERS) return;
    if (list.some((m) => m.name === trimmed)) return;
    const color = pickNextColor(list);
    setList([...list, { name: trimmed, color }]);
    setNewName('');
    setAdding(false);
  };

  const cycleColor = (idx) => {
    const current = list[idx].color;
    const currentIdx = COLOR_PALETTE.indexOf(current);
    const nextIdx = (currentIdx + 1) % COLOR_PALETTE.length;
    setList(
      list.map((m, i) =>
        i === idx ? { ...m, color: COLOR_PALETTE[nextIdx] } : m
      )
    );
  };

  const startEdit = (idx) => {
    setEditingIdx(idx);
    setEditingName(list[idx].name);
  };

  const saveEdit = () => {
    const trimmed = editingName.trim();
    if (!trimmed) {
      setEditingIdx(null);
      return;
    }
    if (list.some((m, i) => i !== editingIdx && m.name === trimmed)) return;
    setList(
      list.map((m, i) => (i === editingIdx ? { ...m, name: trimmed } : m))
    );
    setEditingIdx(null);
    setEditingName('');
  };

  const requestDelete = (idx) => {
    const name = list[idx].name;
    const assignedCount = entries.filter((e) => e.assignee === name).length;
    setConfirmDelete({ idx, name, assignedCount });
  };

  const doDelete = () => {
    if (confirmDelete === null) return;
    setList(list.filter((_, i) => i !== confirmDelete.idx));
    setConfirmDelete(null);
  };

  const handleSave = () => {
    onSave(list);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(28, 25, 23, 0.5)' }}
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[85vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between bg-stone-50">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-stone-700" strokeWidth={2.5} />
            <h3 className="font-bold text-stone-900">담당자 관리</h3>
          </div>
          <button
            onClick={onClose}
            className="text-stone-500 hover:text-stone-900 transition-colors p-1 rounded-lg hover:bg-stone-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {list.length === 0 && !adding && (
            <p className="text-sm text-stone-500 text-center py-8">
              등록된 담당자가 없습니다. 아래 버튼으로 추가해주세요.
            </p>
          )}

          <div className="space-y-1.5">
            {list.map((m, idx) => (
              <div
                key={`${m.name}-${idx}`}
                className="flex items-center gap-2 p-2 rounded-lg hover:bg-stone-50 transition-colors"
              >
                <button
                  onClick={() => cycleColor(idx)}
                  className={`w-5 h-5 rounded-full ${m.color} flex-shrink-0 hover:ring-2 hover:ring-stone-300 transition-all`}
                  title="클릭해서 색상 변경"
                />
                {editingIdx === idx ? (
                  <input
                    ref={editInputRef}
                    type="text"
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    onBlur={saveEdit}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') saveEdit();
                      else if (e.key === 'Escape') setEditingIdx(null);
                    }}
                    className="flex-1 text-stone-900 font-medium bg-white border border-stone-300 rounded px-2 py-1 focus:outline-none focus:border-stone-500"
                    style={{ fontSize: '16px' }}
                  />
                ) : (
                  <span
                    onClick={() => startEdit(idx)}
                    className="flex-1 text-sm text-stone-900 font-medium cursor-pointer"
                  >
                    {m.name}
                  </span>
                )}
                <button
                  onClick={() => startEdit(idx)}
                  className="text-stone-400 hover:text-stone-900 active:text-stone-700 p-2 rounded-md hover:bg-stone-100 active:bg-stone-200 transition-all"
                  title="이름 수정"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  onClick={() => requestDelete(idx)}
                  className="text-stone-400 hover:text-red-600 active:text-red-700 p-2 rounded-md hover:bg-red-50 active:bg-red-100 transition-all"
                  title="삭제"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {adding ? (
            <div className="mt-2 flex items-center gap-2 p-2 rounded-lg bg-amber-50 border border-amber-200">
              <span
                className={`w-5 h-5 rounded-full flex-shrink-0 ${pickNextColor(
                  list
                )}`}
              />
              <input
                ref={addInputRef}
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onBlur={() => {
                  if (newName.trim()) addManager();
                  else setAdding(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') addManager();
                  else if (e.key === 'Escape') {
                    setAdding(false);
                    setNewName('');
                  }
                }}
                placeholder="담당자 이름"
                className="flex-1 text-stone-900 font-medium bg-white border border-stone-300 rounded px-2 py-1 focus:outline-none focus:border-stone-500"
                style={{ fontSize: '16px' }}
              />
            </div>
          ) : list.length >= MAX_MANAGERS ? (
            <div className="mt-3 px-3 py-3 rounded-lg bg-stone-50 border border-stone-200 flex items-center gap-2 text-xs text-stone-600">
              <AlertCircle className="w-3.5 h-3.5 text-stone-400 flex-shrink-0" />
              <span>
                담당자는 최대 <span className="font-bold">{MAX_MANAGERS}명</span>까지
                등록할 수 있습니다
              </span>
            </div>
          ) : (
            <button
              onClick={() => setAdding(true)}
              className="mt-3 w-full py-2.5 rounded-lg border border-dashed border-stone-300 hover:border-stone-500 hover:bg-stone-50 active:bg-stone-100 transition-all text-sm font-medium text-stone-600 hover:text-stone-900 flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              새 담당자 추가
              <span className="text-[11px] text-stone-400 font-normal ml-1">
                ({list.length}/{MAX_MANAGERS})
              </span>
            </button>
          )}

          <p className="mt-4 text-[11px] text-stone-400 leading-relaxed">
            • 이름을 클릭하면 수정할 수 있습니다<br />
            • 색상 원을 클릭하면 색상이 변경됩니다<br />
            • 담당자는 최대 {MAX_MANAGERS}명까지 등록 가능합니다<br />
            • 변경사항은 [저장]을 눌러야 적용됩니다
          </p>
        </div>

        <div className="px-5 py-3 border-t border-stone-100 bg-stone-50 flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-3 py-2 text-sm font-medium text-stone-600 hover:text-stone-900 hover:bg-stone-200 rounded-lg transition-colors"
          >
            취소
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 text-sm font-semibold text-white bg-stone-900 hover:bg-stone-800 rounded-lg transition-colors flex items-center gap-1.5"
          >
            <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
            저장
          </button>
        </div>

        {confirmDelete && (
          <div
            className="absolute inset-0 flex items-center justify-center p-4 bg-stone-900/40"
            onClick={() => setConfirmDelete(null)}
          >
            <div
              className="bg-white rounded-xl shadow-2xl max-w-xs w-full p-5"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start gap-2.5 mb-3">
                <div className="w-8 h-8 rounded-full bg-red-50 flex items-center justify-center flex-shrink-0">
                  <Trash2 className="w-4 h-4 text-red-600" />
                </div>
                <div>
                  <h4 className="font-bold text-stone-900 text-sm">
                    "{confirmDelete.name}" 삭제
                  </h4>
                  {confirmDelete.assignedCount > 0 ? (
                    <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                      이 담당자가 지정된{' '}
                      <span className="font-bold text-red-600">
                        {confirmDelete.assignedCount}건
                      </span>
                      의 게시글에서 담당자 지정이 해제됩니다.
                    </p>
                  ) : (
                    <p className="text-xs text-stone-600 mt-1">
                      정말 삭제하시겠습니까?
                    </p>
                  )}
                </div>
              </div>
              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => setConfirmDelete(null)}
                  className="px-3 py-1.5 text-xs font-medium text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-md"
                >
                  취소
                </button>
                <button
                  onClick={doDelete}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md"
                >
                  삭제
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
