import React, {useEffect} from 'react';
import {DataValue, trackAirtableAggregate, useInspectAttrs} from '../lib/airtable-hooks';

export function Val({record, field, className, format}: {record: any; field: string; className?: string; format?: (s: string) => string}) {
  const attrs = useInspectAttrs(record, field);
  const text = record.getCellValueAsString(field);
  return <span {...attrs} className={className}>{format ? format(text) : text}</span>;
}

export function Agg({value, display, records, table, fields, label, className}: {
  value: any; display: string; records: any[]; table: any; fields: string[]; label: string; className?: string;
}) {
  const provenance = trackAirtableAggregate({
    value, records, table, fields, label, displayValue: display,
    transform: {type: 'aggregate', description: label},
  } as any);
  return <DataValue provenance={provenance} className={className}>{display}</DataValue>;
}

export const cardCls = 'bg-surface rounded p-7 shadow-md';
export const primaryBtn =
  'inline-flex min-h-[56px] items-center justify-center rounded-full bg-accent px-8 text-xl font-bold text-accentForeground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/40 disabled:opacity-40';
export const secondaryBtn =
  'inline-flex min-h-[48px] items-center justify-center rounded-full bg-surfaceAlt px-6 text-lg font-semibold text-foreground transition-colors hover:bg-border focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/40 disabled:opacity-40';
export const inputCls =
  'w-full min-h-[56px] rounded-full bg-surfaceAlt px-6 text-lg text-foreground placeholder:text-foregroundMuted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/40';

export function Field({label, children}: {label: string; children: React.ReactNode}) {
  return (
    <label className="block">
      <span className="mb-2 block text-base font-semibold text-foregroundMuted">{label}</span>
      {children}
    </label>
  );
}

export function SelectField({label, value, onChange, options, hideLabel}: {
  label: string; value: string; onChange: (v: string) => void; options: (string | {value: string; label: string})[]; hideLabel?: boolean;
}) {
  const sel = (
    <div className="relative">
      <select
        aria-label={label}
        value={value}
        onChange={(e: any) => onChange(e.target.value)}
        className={inputCls + ' appearance-none pr-14'}
      >
        {options.map((o) => {
          const v = typeof o === 'string' ? o : o.value;
          const l = typeof o === 'string' ? o : o.label;
          return <option key={v} value={v}>{l}</option>;
        })}
      </select>
      <svg className="pointer-events-none absolute right-5 top-1/2 h-5 w-5 -translate-y-1/2 text-foregroundMuted" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
  return hideLabel ? sel : <Field label={label}>{sel}</Field>;
}

export function Sheet({title, onClose, children}: {title: string; onClose: () => void; children: React.ReactNode}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-label={title}>
      <div className="fixed inset-0 bg-foreground/40" onClick={onClose} />
      <div className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-[28px] bg-surface px-7 pb-10 pt-7 shadow-md">
        <div className="mb-6 flex items-center justify-between gap-4">
          <h2 className="text-3xl font-semibold leading-tight">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="min-h-[48px] min-w-[48px] rounded-full bg-surfaceAlt text-xl text-foreground hover:bg-border focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/40">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Pill({children}: {children: React.ReactNode}) {
  return <span className="inline-flex items-center rounded-full bg-surfaceAlt px-3 py-1 text-base font-medium text-foreground">{children}</span>;
}
