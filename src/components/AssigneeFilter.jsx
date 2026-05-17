// src/components/AssigneeFilter.jsx
import React from 'react';
import { Users, X, UserPlus } from 'lucide-react';

export default function AssigneeFilter({
  managers,
  assigneeCounts,
  totalCount,
  activeAssignee,
  onChange,
}) {
  return (
    <div className="mb-5">
      <div className="flex items-center gap-2 mb-2.5 px-1">
        <Users className="w-3.5 h-3.5 text-stone-500" />
        <span className="text-[11px] font-bold text-stone-600 uppercase tracking-wider">
          담당자별 보기
        </span>
        {activeAssignee && (
          <button
            onClick={() => onChange(null)}
            className="ml-auto text-[11px] font-semibold text-stone-500 hover:text-stone-900 hover:underline flex items-center gap-1"
          >
            <X className="w-3 h-3" />
            필터 해제
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {/* 전체 */}
        <button
          onClick={() => onChange(null)}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-sm font-semibold transition-all ${
            activeAssignee === null
              ? 'bg-stone-900 text-amber-50 shadow-md'
              : 'bg-white text-stone-700 border border-stone-200 hover:border-stone-400 active:bg-stone-50'
          }`}
        >
          전체
          <span
            className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold ${
              activeAssignee === null
                ? 'bg-amber-50 text-stone-900'
                : 'bg-stone-100 text-stone-600'
            }`}
          >
            {totalCount}
          </span>
        </button>

        {/* 각 담당자 */}
        {managers.map((m) => {
          const count = assigneeCounts[m.name] || 0;
          const isActive = activeAssignee === m.name;
          return (
            <button
              key={m.name}
              onClick={() => onChange(m.name)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-sm font-semibold transition-all ${
                isActive
                  ? 'bg-stone-900 text-amber-50 shadow-md'
                  : 'bg-white text-stone-700 border border-stone-200 hover:border-stone-400 active:bg-stone-50'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${m.color}`} />
              {m.name}
              <span
                className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold ${
                  isActive
                    ? 'bg-amber-50 text-stone-900'
                    : 'bg-stone-100 text-stone-600'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}

        {/* 미지정 */}
        {assigneeCounts.__unassigned__ > 0 && (
          <button
            onClick={() => onChange('__unassigned__')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-sm font-semibold transition-all ${
              activeAssignee === '__unassigned__'
                ? 'bg-stone-900 text-amber-50 shadow-md'
                : 'bg-white text-stone-500 border border-dashed border-stone-300 hover:border-stone-400 active:bg-stone-50'
            }`}
          >
            <UserPlus className="w-3 h-3" />
            미지정
            <span
              className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold ${
                activeAssignee === '__unassigned__'
                  ? 'bg-amber-50 text-stone-900'
                  : 'bg-stone-100 text-stone-600'
              }`}
            >
              {assigneeCounts.__unassigned__}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
