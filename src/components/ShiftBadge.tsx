import React from 'react';
import { Coffee, Moon, Sun, Sunrise } from 'lucide-react';
import { SHIFT_META, ShiftCode } from '../types/lumio';

export const SHIFT_TONE_CLASSES: Record<
  ShiftCode,
  { surface: string; text: string; border: string; accentText: string }
> = {
  MORNING: {
    surface: 'bg-amber-50 dark:bg-amber-950/40',
    text: 'text-amber-900 dark:text-amber-200',
    border: 'border-amber-200 dark:border-amber-800/70',
    accentText: 'text-amber-700 dark:text-amber-400',
  },
  AFTERNOON: {
    surface: 'bg-sky-50 dark:bg-sky-950/40',
    text: 'text-sky-900 dark:text-sky-200',
    border: 'border-sky-200 dark:border-sky-800/70',
    accentText: 'text-sky-700 dark:text-sky-400',
  },
  FIXED_10_20: {
    surface: 'bg-teal-50 dark:bg-teal-950/40',
    text: 'text-teal-900 dark:text-teal-200',
    border: 'border-teal-200 dark:border-teal-800/70',
    accentText: 'text-teal-700 dark:text-teal-400',
  },
  OFF: {
    surface: 'bg-slate-100 dark:bg-slate-800/70',
    text: 'text-slate-600 dark:text-slate-400',
    border: 'border-slate-200 dark:border-slate-700',
    accentText: 'text-slate-500 dark:text-slate-400',
  },
};

export const ShiftIcon: React.FC<{ code: ShiftCode; className?: string }> = ({
  code,
  className = 'w-4 h-4',
}) => {
  if (code === 'MORNING') return <Sunrise className={className} />;
  if (code === 'AFTERNOON') return <Moon className={className} />;
  if (code === 'FIXED_10_20') return <Sun className={className} />;
  return <Coffee className={className} />;
};

export const ShiftTag: React.FC<{ code: ShiftCode; compact?: boolean }> = ({
  code,
  compact = false,
}) => {
  const tone = SHIFT_TONE_CLASSES[code];
  const meta = SHIFT_META[code];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${tone.surface} ${tone.text} ${tone.border}`}
    >
      <ShiftIcon code={code} className="w-3.5 h-3.5 shrink-0" />
      <span>{compact ? meta.shortLabel : meta.label}</span>
    </span>
  );
};
