// src/components/EntryCard.jsx
import React from 'react';
import {
  Trash2,
  BadgeCheck,
  Calendar,
  MapPin,
  ClipboardList,
  Check,
  FileCheck2,
  Pill,
} from 'lucide-react';
import StatusToggle from './StatusToggle';
import StatusNote from './StatusNote';
import AssigneePicker from './AssigneePicker';
import {
  findManagerColor,
  formatKoreanDate,
  formatRegistered,
} from '../lib/constants';

export default function EntryCard({
  entry,
  num,
  isSelected,
  managers,
  onToggleSelect,
  onUpdate,
  onDelete,
  onOpenSettings,
}) {
  const hasLicense = entry.licenseDate && entry.licenseDate !== '정보 없음';

  return (
    <article
      className={`bg-white rounded-xl border shadow-sm hover:shadow-md transition-all duration-200 group overflow-hidden flex flex-col ${
        isSelected
          ? 'border-emerald-400 ring-2 ring-emerald-200'
          : 'border-stone-200 hover:border-stone-300'
      }`}
    >
      {/* 상단 컬러 스트립 */}
      <div
        className={`h-1 ${
          entry.assignee
            ? findManagerColor(entry.assignee, managers)
            : 'bg-stone-200'
        }`}
      />

      <div className="p-4 flex-1 flex flex-col">
        {/* 헤더 */}
        <div className="flex items-start gap-2.5 mb-2.5">
          <button
            onClick={() => onToggleSelect(entry.id)}
            className={`flex-shrink-0 w-8 h-8 rounded-md font-bold text-xs flex items-center justify-center transition-all ${
              isSelected
                ? 'bg-emerald-600 text-white ring-2 ring-emerald-300'
                : 'bg-stone-900 text-amber-50 hover:bg-emerald-700 hover:ring-2 hover:ring-emerald-200'
            }`}
            title={isSelected ? '선택 해제' : '클릭해서 선택'}
          >
            {isSelected ? <Check className="w-4 h-4" strokeWidth={3} /> : num}
          </button>
          <div className="min-w-0 flex-1">
            {/* 병원명 - 크게 */}
            <h3 className="text-lg sm:text-xl font-bold text-stone-900 leading-tight mb-2 break-keep">
              {entry.hospital || '정보 없음'}
            </h3>
            {/* 날짜 가로 배치 */}
            <div className="flex items-center gap-x-3 gap-y-1 flex-wrap">
              {hasLicense && (
                <div className="inline-flex items-center gap-1.5 text-[11px]">
                  <BadgeCheck
                    className="w-3 h-3 text-amber-700 flex-shrink-0"
                    strokeWidth={2.5}
                  />
                  <span className="font-semibold text-stone-500">인허가</span>
                  <span className="font-bold text-amber-900">
                    {formatKoreanDate(entry.licenseDate)}
                  </span>
                </div>
              )}
              {hasLicense && (
                <span className="hidden sm:inline w-px h-3 bg-stone-200" />
              )}
              <div className="inline-flex items-center gap-1.5 text-[11px]">
                <Calendar className="w-3 h-3 text-stone-400 flex-shrink-0" />
                <span className="font-semibold text-stone-500">메일 수신</span>
                <span className="font-medium text-stone-700">
                  {formatKoreanDate(entry.date)}
                </span>
              </div>
            </div>
          </div>
          <button
            onClick={() => onDelete(entry)}
            className="flex-shrink-0 p-2 -m-1 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 active:bg-red-100 transition-all"
            title="삭제"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        {/* 주소 */}
        <div className="mb-3 flex-1">
          <div className="flex items-start gap-2 text-sm">
            <MapPin className="w-4 h-4 text-stone-500 flex-shrink-0 mt-0.5" />
            <span className="text-stone-900 font-semibold leading-snug break-keep">
              {entry.address || '정보 없음'}
            </span>
          </div>
        </div>

        {/* 코드/처방 토글 */}
        <div className="mb-3 flex items-center justify-between gap-2 px-3 py-2 bg-stone-50 rounded-lg border border-stone-100">
          <StatusToggle
            label="코드"
            Icon={FileCheck2}
            value={entry.hasCode || null}
            onChange={(v) => onUpdate(entry.id, { hasCode: v })}
          />
          <div className="w-px h-5 bg-stone-200" />
          <StatusToggle
            label="처방"
            Icon={Pill}
            value={entry.hasPrescription || null}
            onChange={(v) => onUpdate(entry.id, { hasPrescription: v })}
          />
        </div>

        {/* 현황 메모 */}
        <div className="mb-3">
          <StatusNote
            value={entry.statusNote || ''}
            onChange={(note) => onUpdate(entry.id, { statusNote: note })}
          />
        </div>

        {/* 푸터 */}
        <div className="pt-2.5 border-t border-stone-100 flex items-center justify-between gap-2 flex-wrap">
          <AssigneePicker
            value={entry.assignee || null}
            onChange={(name) => onUpdate(entry.id, { assignee: name })}
            managers={managers}
            onOpenSettings={onOpenSettings}
          />
          <span className="text-[11px] text-stone-400 flex items-center gap-1">
            <ClipboardList className="w-3 h-3" />
            <span className="font-semibold">등록일</span>
            <span>{formatRegistered(entry.registeredAt)}</span>
          </span>
        </div>
      </div>
    </article>
  );
}
