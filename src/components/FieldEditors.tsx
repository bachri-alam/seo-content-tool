"use client";

import { Cross } from "@/components/Glyph";
import { useI18n } from "@/i18n/provider";

export function TextField({
  label,
  value,
  onChange,
  hint,
  multiline,
  rows = 3,
  limit,
  className = "",
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  hint?: string;
  multiline?: boolean;
  rows?: number;
  limit?: number;
  className?: string;
}) {
  const over = limit ? value.length > limit : false;
  return (
    <div className={className}>
      <label className="label">{label}</label>
      {multiline ? (
        <textarea
          className="textarea mt-2"
          rows={rows}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input className="input mt-2" value={value} onChange={(e) => onChange(e.target.value)} />
      )}
      {(hint || limit) && (
        <p className="hint mt-1.5" style={over ? { color: "var(--caution)" } : undefined}>
          {limit ? `${value.length} of ${limit} characters` : hint}
        </p>
      )}
    </div>
  );
}

export function ListField({
  label,
  items,
  onChange,
  placeholder,
  multiline,
  className = "",
}: {
  label: string;
  items: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  multiline?: boolean;
  className?: string;
}) {
  const { t } = useI18n();
  const update = (index: number, value: string) =>
    onChange(items.map((item, i) => (i === index ? value : item)));

  return (
    <div className={className}>
      <label className="label">{label}</label>
      <div className="mt-2 grid gap-2">
        {items.length === 0 && <p className="hint">{t.common.nothingYet}</p>}
        {items.map((item, index) => (
          <div key={index} className="flex items-start gap-2">
            {multiline ? (
              <textarea
                className="textarea"
                rows={2}
                value={item}
                onChange={(e) => update(index, e.target.value)}
              />
            ) : (
              <input
                className="input"
                value={item}
                onChange={(e) => update(index, e.target.value)}
              />
            )}
            <button
              type="button"
              className="btn btn-quiet btn-sm shrink-0"
              aria-label={t.common.removeEntry({ index: index + 1 })}
              onClick={() => onChange(items.filter((_, i) => i !== index))}
            >
              <Cross />
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        className="btn btn-secondary btn-sm mt-2"
        onClick={() => onChange([...items, ""])}
      >
        {placeholder}
      </button>
    </div>
  );
}

export function PairListField<T extends Record<string, string>>({
  label,
  items,
  keys,
  labels,
  onChange,
  addLabel,
  className = "",
}: {
  label: string;
  items: T[];
  keys: [keyof T & string, keyof T & string];
  labels: [string, string];
  onChange: (next: T[]) => void;
  addLabel: string;
  className?: string;
}) {
  const { t } = useI18n();
  const update = (index: number, key: keyof T & string, value: string) =>
    onChange(items.map((item, i) => (i === index ? { ...item, [key]: value } : item)));

  return (
    <div className={className}>
      <label className="label">{label}</label>
      <div className="mt-2 grid gap-3">
        {items.length === 0 && <p className="hint">{t.common.nothingYet}</p>}
        {items.map((item, index) => (
          <div key={index} className="card-sunken p-3">
            <div className="flex items-start gap-2">
              <div className="grid flex-1 gap-2 sm:grid-cols-2">
                <div>
                  <label className="label">{labels[0]}</label>
                  <input
                    className="input mt-1.5"
                    value={item[keys[0]] ?? ""}
                    onChange={(e) => update(index, keys[0], e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">{labels[1]}</label>
                  <input
                    className="input mt-1.5"
                    value={item[keys[1]] ?? ""}
                    onChange={(e) => update(index, keys[1], e.target.value)}
                  />
                </div>
              </div>
              <button
                type="button"
                className="btn btn-quiet btn-sm shrink-0"
                aria-label={t.common.removeEntry({ index: index + 1 })}
                onClick={() => onChange(items.filter((_, i) => i !== index))}
              >
                <Cross />
              </button>
            </div>
          </div>
        ))}
      </div>
      <button
        type="button"
        className="btn btn-secondary btn-sm mt-2"
        onClick={() => onChange([...items, { [keys[0]]: "", [keys[1]]: "" } as unknown as T])}
      >
        {addLabel}
      </button>
    </div>
  );
}
