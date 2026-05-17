// src/components/Dashboard.jsx
import React from 'react';
import {
  LayoutDashboard,
  ClipboardList,
  Users,
  Settings,
  FileCheck2,
  Pill,
} from 'lucide-react';
import { findManagerColor } from '../lib/constants';

export default function Dashboard({
  displayEntries,
  managers,
  activeAssignee,
  stats,
  onOpenManagerSettings,
}) {
  const total = displayEntries.length;

  return (
    <div className="bg-white rounded-2xl border border-stone-200 shadow-sm mb-5 overflow-hidden">
      {/* 헤더 */}
      <div className="bg-gradient-to-r from-stone-900 to-stone-800 px-4 sm:px-5 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <LayoutDashboard
            className="w-4 h-4 text-amber-50"
            strokeWidth={2.5}
          />
          <h2 className="text-sm font-bold text-amber-50 tracking-wide">
            현황판
          </h2>
        </div>
        <span className="text-[10px] font-medium text-amber-50/60 uppercase tracking-[0.15em]">
          Dashboard
        </span>
      </div>

      {/* 상단 요약 */}
      <div className="grid grid-cols-2 divide-x divide-stone-100 border-b border-stone-100">
        {/* 누적 등록 / 담당 건수 */}
        <div className="px-4 sm:px-5 py-4">
          <div className="flex items-center gap-1.5 mb-1.5">
            <ClipboardList className="w-3.5 h-3.5 text-stone-400" />
            <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
              {activeAssignee ? '담당 건수' : '누적 등록'}
            </span>
          </div>
          <p className="text-3xl sm:text-4xl font-bold text-stone-900 leading-none">
            {total}
            <span className="text-base sm:text-lg text-stone-400 font-medium ml-1.5">
              건
            </span>
          </p>
        </div>

        {/* 담당자 영역 */}
        {activeAssignee && activeAssignee !== '__unassigned__' ? (
          <div className="px-4 sm:px-5 py-4">
            <div className="flex items-center gap-1.5 mb-1.5">
              <Users className="w-3.5 h-3.5 text-stone-400" />
              <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                담당자
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`w-3 h-3 rounded-full flex-shrink-0 ${findManagerColor(
                  activeAssignee,
                  managers
                )}`}
              />
              <p className="text-2xl sm:text-3xl font-bold text-stone-900 leading-none truncate">
                {activeAssignee}
              </p>
            </div>
          </div>
        ) : activeAssignee === '__unassigned__' ? (
          <div className="px-4 sm:px-5 py-4">
            <div className="flex items-center gap-1.5 mb-1.5">
              <Users className="w-3.5 h-3.5 text-stone-400" />
              <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                담당자
              </span>
            </div>
            <p className="text-2xl sm:text-3xl font-bold text-stone-400 leading-none">
              미지정
            </p>
          </div>
        ) : (
          <button
            onClick={onOpenManagerSettings}
            className="px-4 sm:px-5 py-4 text-left hover:bg-stone-50 active:bg-stone-100 transition-colors group"
          >
            <div className="flex items-center gap-1.5 mb-1.5">
              <Users className="w-3.5 h-3.5 text-stone-400" />
              <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                담당자
              </span>
              <Settings className="w-3 h-3 text-stone-300 group-hover:text-stone-500 ml-auto" />
            </div>
            <p className="text-3xl sm:text-4xl font-bold text-stone-900 leading-none">
              {managers.length}
              <span className="text-base sm:text-lg text-stone-400 font-medium ml-1.5">
                명
              </span>
            </p>
          </button>
        )}
      </div>

      {/* 코드/처방 현황 */}
      {total > 0 && (
        <div className="p-4 sm:p-5 space-y-3">
          {/* 코드 현황 */}
          <StatRow
            title="코드 현황"
            Icon={FileCheck2}
            total={total}
            oCount={stats.codeO}
            xCount={stats.codeX}
          />

          {/* 처방 현황 */}
          <StatRow
            title="처방 현황"
            Icon={Pill}
            total={total}
            oCount={stats.rxO}
            xCount={stats.rxX}
          />
        </div>
      )}
    </div>
  );
}

function StatRow({ title, Icon, total, oCount, xCount }) {
  const oPct = total > 0 ? Math.round((oCount / total) * 100) : 0;
  const xPct = total > 0 ? Math.round((xCount / total) * 100) : 0;

  return (
    <div className="bg-stone-50/50 rounded-xl border border-stone-100 p-3 sm:p-4">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-8 h-8 rounded-lg bg-stone-900 flex items-center justify-center">
          <Icon className="w-4 h-4 text-amber-50" strokeWidth={2.5} />
        </div>
        <span className="text-base font-bold text-stone-900">{title}</span>
        <span className="ml-auto text-sm font-bold text-stone-700">
          총 <span className="text-stone-900">{total}</span>처
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="bg-emerald-50 border border-emerald-100 rounded-lg px-3 py-2.5 flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-emerald-500 text-white text-sm font-bold flex-shrink-0">
            O
          </span>
          <p className="text-2xl font-bold text-emerald-900 leading-none">
            {oCount}
            <span className="text-xs font-medium text-emerald-700/70 ml-1">
              처
            </span>
          </p>
          <span className="ml-auto text-xs font-semibold text-emerald-700/70">
            {oPct}%
          </span>
        </div>
        <div className="bg-rose-50 border border-rose-100 rounded-lg px-3 py-2.5 flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-rose-500 text-white text-sm font-bold flex-shrink-0">
            X
          </span>
          <p className="text-2xl font-bold text-rose-900 leading-none">
            {xCount}
            <span className="text-xs font-medium text-rose-700/70 ml-1">
              처
            </span>
          </p>
          <span className="ml-auto text-xs font-semibold text-rose-700/70">
            {xPct}%
          </span>
        </div>
      </div>
    </div>
  );
}
