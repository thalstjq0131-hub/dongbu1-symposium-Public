// src/components/AssigneePicker.jsx
import React, { useState, useEffect } from 'react';
import {
  UserPlus,
  ChevronDown,
  Settings,
  X,
  Users,
  Check,
} from 'lucide-react';
import { findManagerColor } from '../lib/constants';

export default function AssigneePicker({
  value,
  onChange,
  managers,
  onOpenSettings,
}) {
  const [open, setOpen] = useState(false);

  // 모달 열렸을 때 배경 스크롤 방지
  useEffect(() => {
    if (open) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [open]);

  const select = (name) => {
    onChange(name);
    setOpen(false);
  };

  return (
    <>
      <button
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        className={
          value
            ? 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-stone-100 hover:bg-stone-200 active:bg-stone-300 transition-colors text-xs font-semibold text-stone-900'
            : 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-dashed border-stone-300 hover:border-stone-500 hover:bg-stone-50 active:bg-stone-100 transition-colors text-xs font-medium text-stone-500'
        }
      >
        {value ? (
          <>
            <span
              className={`w-2 h-2 rounded-full ${findManagerColor(
                value,
                managers
              )}`}
            />
            {value}
            <ChevronDown className="w-3 h-3 text-stone-500" />
          </>
        ) : (
          <>
            <UserPlus className="w-3 h-3" />
            담당자 지정
          </>
        )}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
          style={{ background: 'rgba(28, 25, 23, 0.5)' }}
          onClick={() => setOpen(false)}
        >
          <div
            className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full sm:max-w-sm max-h-[85vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 헤더 */}
            <div className="px-4 py-3 border-b border-stone-100 bg-stone-50 flex items-center justify-between flex-shrink-0">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-stone-700" strokeWidth={2.5} />
                <h3 className="font-bold text-stone-900 text-sm">담당자 선택</h3>
              </div>
              <div className="flex items-center gap-1">
                {onOpenSettings && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpen(false);
                      onOpenSettings();
                    }}
                    className="text-stone-500 hover:text-stone-900 active:bg-stone-200 transition-colors p-1.5 rounded-lg"
                    title="담당자 관리"
                  >
                    <Settings className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => setOpen(false)}
                  className="text-stone-500 hover:text-stone-900 active:bg-stone-200 transition-colors p-1.5 rounded-lg"
                  title="닫기"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* 담당자 목록 */}
            {managers.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <p className="text-sm text-stone-500 mb-3">
                  등록된 담당자가 없습니다
                </p>
                {onOpenSettings && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpen(false);
                      onOpenSettings();
                    }}
                    className="text-sm font-semibold text-stone-900 hover:underline"
                  >
                    담당자 추가하기 →
                  </button>
                )}
              </div>
            ) : (
              <div className="overflow-y-auto flex-1 py-1">
                {managers.map((m) => (
                  <button
                    key={m.name}
                    onClick={() => select(m.name)}
                    className="w-full px-4 py-3 flex items-center gap-3 hover:bg-stone-50 active:bg-stone-100 transition-colors text-left"
                  >
                    <span
                      className={`w-3 h-3 rounded-full flex-shrink-0 ${m.color}`}
                    />
                    <span className="text-base text-stone-900 flex-1 font-medium">
                      {m.name}
                    </span>
                    {value === m.name && (
                      <Check
                        className="w-5 h-5 text-emerald-600 flex-shrink-0"
                        strokeWidth={2.5}
                      />
                    )}
                  </button>
                ))}
              </div>
            )}

            {/* 푸터 */}
            {value && (
              <>
                <div className="border-t border-stone-100 flex-shrink-0" />
                <button
                  onClick={() => select(null)}
                  className="w-full px-4 py-3 flex items-center justify-center gap-2 hover:bg-stone-50 active:bg-stone-100 transition-colors text-sm text-stone-500 font-medium flex-shrink-0"
                >
                  <X className="w-4 h-4" />
                  지정 해제
                </button>
              </>
            )}

            <div className="sm:hidden h-2 flex-shrink-0" />
          </div>
        </div>
      )}
    </>
  );
}
