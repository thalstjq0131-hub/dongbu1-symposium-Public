// src/components/StatusToggle.jsx
import React from 'react';

export default function StatusToggle({ label, Icon, value, onChange }) {
  return (
    <div className="inline-flex items-center gap-1.5">
      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-stone-500 uppercase tracking-wider">
        {Icon && <Icon className="w-2.5 h-2.5" />}
        {label}
      </span>
      <div className="inline-flex rounded-md bg-stone-100 p-0.5 gap-0.5">
        <button
          onClick={() => onChange(value === 'O' ? null : 'O')}
          className={`w-8 h-7 rounded text-xs font-bold transition-all ${
            value === 'O'
              ? 'bg-emerald-500 text-white shadow-sm'
              : 'text-stone-400 hover:text-stone-700 active:bg-stone-200'
          }`}
        >
          O
        </button>
        <button
          onClick={() => onChange(value === 'X' ? null : 'X')}
          className={`w-8 h-7 rounded text-xs font-bold transition-all ${
            value === 'X'
              ? 'bg-rose-500 text-white shadow-sm'
              : 'text-stone-400 hover:text-stone-700 active:bg-stone-200'
          }`}
        >
          X
        </button>
      </div>
    </div>
  );
}
