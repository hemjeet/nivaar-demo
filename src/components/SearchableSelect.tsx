"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Plus, Search, X } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
  badge?: string;
  sublabel?: string;
}

interface SearchableSelectProps {
  label: string;
  required?: boolean;
  value: string;
  options: SelectOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
  loading?: boolean;
  emptyMessage?: string;
  /** Optional "Other / not listed" row pinned at the bottom of the dropdown */
  otherOption?: {
    value: string;
    label: string;
  };
  onChange: (value: string) => void;
}

export function SearchableSelect({
  label,
  required,
  value,
  options,
  placeholder = "Select an option...",
  searchPlaceholder = "Search...",
  disabled = false,
  loading = false,
  emptyMessage = "No matching options",
  otherOption,
  onChange,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setQuery("");
      setTimeout(() => searchRef.current?.focus(), 20);
    }
  }, [open]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(needle) ||
        (opt.sublabel || "").toLowerCase().includes(needle) ||
        (opt.badge || "").toLowerCase().includes(needle)
    );
  }, [options, query]);

  const selectedLabel = useMemo(() => {
    if (otherOption && value === otherOption.value) return otherOption.label;
    return options.find((o) => o.value === value)?.label || "";
  }, [options, value, otherOption]);

  return (
    <div ref={containerRef} className="relative space-y-1.5 text-[13px]">
      <span className="block font-semibold text-[#172522]">
        {label} {required && <span className="text-rose-600">*</span>}
      </span>

      <button
        type="button"
        disabled={disabled || loading}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`input-field w-full flex items-center justify-between gap-2 text-left transition ${
          disabled || loading
            ? "opacity-60 bg-[#F2F4EF] cursor-not-allowed"
            : "bg-white hover:border-[#124B43]"
        } ${open ? "border-[#124B43] ring-2 ring-[#124B43]/10" : ""}`}
      >
        <span
          className={`truncate ${
            selectedLabel ? "text-[#172522] font-medium" : "text-[#667570]"
          }`}
        >
          {loading ? "Loading options..." : selectedLabel || placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 text-[#53615D] transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && !disabled && (
        <div
          role="listbox"
          className="absolute z-40 left-0 right-0 mt-1 rounded-[12px] bg-white border border-[#CFD6CC] shadow-xl overflow-hidden"
        >
          {/* Search box */}
          <div className="p-2 border-b border-[#EFF2EB] flex items-center gap-2 bg-[#F7F8F4]">
            <Search className="w-4 h-4 text-[#667570] shrink-0" />
            <input
              ref={searchRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="flex-1 bg-transparent text-[13px] text-[#172522] placeholder-[#667570] focus:outline-none min-w-0"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="p-0.5 rounded hover:bg-[#E3E7DF] text-[#53615D]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Options list */}
          <div className="max-h-60 overflow-y-auto py-1">
            {filtered.length === 0 ? (
              <div className="px-3 py-3 text-[12px] text-[#667570] text-center">
                {emptyMessage}
              </div>
            ) : (
              filtered.map((opt) => {
                const active = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 transition ${
                      active
                        ? "bg-[#E9F1EE] text-[#124B43] font-semibold"
                        : "text-[#172522] hover:bg-[#F7F8F4]"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate">{opt.label}</span>
                        {opt.badge && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#EFF2EB] text-[#4B5C57] shrink-0">
                            {opt.badge}
                          </span>
                        )}
                      </div>
                      {opt.sublabel && (
                        <div className="text-[11px] text-[#667570] truncate">
                          {opt.sublabel}
                        </div>
                      )}
                    </div>
                    {active && <Check className="w-4 h-4 shrink-0 text-[#124B43]" />}
                  </button>
                );
              })
            )}
          </div>

          {/* Pinned manual fallback option */}
          {otherOption && (
            <div className="border-t border-[#EFF2EB] bg-[#F7F8F4] p-1">
              <button
                type="button"
                role="option"
                aria-selected={value === otherOption.value}
                onClick={() => {
                  onChange(otherOption.value);
                  setOpen(false);
                }}
                className={`w-full px-3 py-2 rounded-[8px] text-left flex items-center gap-1.5 text-[13px] font-semibold transition ${
                  value === otherOption.value
                    ? "bg-[#124B43] text-white"
                    : "text-[#124B43] hover:bg-[#E9F1EE]"
                }`}
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>{otherOption.label}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
