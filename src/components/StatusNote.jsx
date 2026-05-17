// src/components/StatusNote.jsx
import React, { useState, useEffect, useRef } from 'react';
import { FileText, Pencil, Check } from 'lucide-react';

export default function StatusNote({ value, onChange }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value || '');
  const textareaRef = useRef(null);

  useEffect(() => {
    if (editing && textareaRef.current) {
      textareaRef.current.focus();
      const len = textareaRef.current.value.length;
      textareaRef.current.setSelectionRange(len, len);
    }
  }, [editing]);

  const startEdit = () => {
    setDraft(value || '');
    setEditing(true);
  };

  const save = () => {
    const trimmed = draft.trim();
    onChange(trimmed || null);
    setEditing(false);
  };

  const cancel = () => {
    setDraft(value || '');
    setEditing(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      cancel();
    } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      save();
    }
  };

  if (editing) {
    return (
      <div className="bg-amber-50/60 rounded-xl border border-amber-200 overflow-hidden">
        <div className="px-4 py-2.5 bg-amber-100/60 border-b border-amber-200 flex items-center gap-2">
          <FileText className="w-3.5 h-3.5 text-amber-800" />
          <span className="text-xs font-semibold text-amber-900 uppercase tracking-wider">
            현황
          </span>
          <span className="ml-auto text-[10px] text-amber-700/70 hidden sm:inline">
            ⌘ + Enter 저장 · Esc 취소
          </span>
        </div>
        <textarea
          ref={textareaRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="방문 일정, 미팅 결과, 처방 현황 등을 자유롭게 기록하세요..."
          rows={3}
          className="w-full px-4 py-3 bg-transparent text-stone-900 placeholder:text-stone-400 focus:outline-none resize-none leading-relaxed"
          style={{ fontSize: '16px' }}
        />
        <div className="px-3 py-2 border-t border-amber-200 bg-white/40 flex items-center justify-end gap-2">
          <button
            onClick={cancel}
            className="px-3 py-1.5 text-xs font-medium text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-md transition-colors"
          >
            취소
          </button>
          <button
            onClick={save}
            className="px-3 py-1.5 text-xs font-semibold text-white bg-stone-900 hover:bg-stone-800 rounded-md transition-colors flex items-center gap-1.5"
          >
            <Check className="w-3 h-3" strokeWidth={2.5} />
            저장
          </button>
        </div>
      </div>
    );
  }

  if (value) {
    return (
      <div
        onClick={startEdit}
        className="group/note cursor-pointer bg-amber-50/40 hover:bg-amber-50 rounded-xl border border-amber-200/60 hover:border-amber-300 transition-all overflow-hidden"
      >
        <div className="px-4 py-2.5 border-b border-amber-200/60 flex items-center gap-2 bg-amber-100/40">
          <FileText className="w-3.5 h-3.5 text-amber-800" />
          <span className="text-xs font-semibold text-amber-900 uppercase tracking-wider">
            현황
          </span>
          <Pencil className="ml-auto w-3 h-3 text-amber-700/60" />
        </div>
        <p className="px-4 py-3 text-sm text-stone-800 leading-relaxed whitespace-pre-wrap break-words">
          {value}
        </p>
      </div>
    );
  }

  return (
    <button
      onClick={startEdit}
      className="w-full px-4 py-2.5 rounded-xl border border-dashed border-stone-300 hover:border-amber-400 hover:bg-amber-50/50 transition-all flex items-center justify-center gap-1.5 text-xs font-medium text-stone-500 hover:text-amber-800"
    >
      <FileText className="w-3.5 h-3.5" />
      현황 메모 추가하기
    </button>
  );
}
