"use client";

import { useId, useState, type KeyboardEvent } from "react";
import { X } from "lucide-react";
import { labelCls } from "@/components/ui";

type Props = {
  id?: string;
  label: string;
  value: string[];
  onChange: (next: string[]) => void;
  suggestions?: string[];
  placeholder?: string;
  max?: number;
};

export function TagInput({ id, label, value, onChange, suggestions = [], placeholder, max = 30 }: Props) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const listId = `${inputId}-options`;
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  function add(raw: string) {
    const name = raw.trim().replace(/\s+/g, " ");
    if (!name) {
      setDraft("");
      return;
    }
    if (name.length > 30) {
      setError("태그는 30자 이하입니다.");
      return;
    }
    const key = name.toLowerCase();
    if (value.some((v) => v.toLowerCase() === key)) {
      setDraft("");
      return;
    }
    if (value.length >= max) {
      setError(`최대 ${max}개까지 추가할 수 있습니다.`);
      return;
    }
    onChange([...value, name]);
    setDraft("");
    setError(null);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      add(draft);
    } else if (e.key === "Backspace" && !draft && value.length) {
      onChange(value.slice(0, -1));
    }
  }

  const options = suggestions.filter((s) => !value.some((v) => v.toLowerCase() === s.toLowerCase()));

  return (
    <div>
      <label htmlFor={inputId} className={labelCls}>
        {label}
      </label>
      <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2 py-1.5 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-200">
        {value.map((v) => (
          <span key={v} className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-800">
            {v}
            <button
              type="button"
              aria-label={`${v} 삭제`}
              onClick={() => onChange(value.filter((x) => x !== v))}
              className="rounded p-0.5 hover:bg-indigo-100"
            >
              <X className="h-3 w-3" aria-hidden />
            </button>
          </span>
        ))}
        <input
          id={inputId}
          list={listId}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setError(null);
          }}
          onKeyDown={onKeyDown}
          onBlur={() => add(draft)}
          placeholder={value.length ? undefined : placeholder}
          autoComplete="off"
          className="min-w-[8rem] flex-1 bg-transparent px-1 py-1 text-sm text-slate-900 outline-none placeholder:text-slate-400"
        />
        <datalist id={listId}>
          {options.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      </div>
      <p className="mt-1 text-xs text-slate-500">Enter 또는 쉼표로 추가하며, 대소문자는 구분하지 않습니다.</p>
      {error ? <p className="mt-1 text-xs text-rose-600">{error}</p> : null}
    </div>
  );
}
