"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, MapPin, Plus, Search, X } from "lucide-react";
import { INDIA_CITY_RECORDS, filterIndiaCities } from "@/lib/indiaCities";

interface CitySelectProps {
  value: string;
  onChange: (city: string) => void;
  /** "field" for forms (Register, Sell); "inline" for compact homepage search bar */
  variant?: "field" | "inline";
  label?: string;
  required?: boolean;
  placeholder?: string;
  /** Pin an "All India" option at the top (marketplace filter) */
  allowAllIndia?: boolean;
  /** Pin an "Other city not listed" manual entry option at the bottom */
  onSelectOther?: () => void;
  otherLabel?: string;
  error?: boolean;
  className?: string;
  ariaLabel?: string;
}

export function CitySelect({
  value,
  onChange,
  variant = "field",
  label,
  required,
  placeholder = "Search city or state...",
  allowAllIndia = false,
  onSelectOther,
  otherLabel = "Other Indian city not listed",
  error = false,
  className = "",
  ariaLabel,
}: CitySelectProps) {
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

  const matches = useMemo(() => filterIndiaCities(query, 80), [query]);
  const showPopularHeader = !query.trim();

  const totalCount = INDIA_CITY_RECORDS.length;
  const displayLabel = value || placeholder;

  return (
    <div ref={containerRef} className={`relative ${variant === "field" ? "space-y-1" : ""} ${className}`}>
      {variant === "field" && label && (
        <span className="block font-semibold text-[#172522] text-[13px]">
          {label} {required && <span className="text-rose-600">*</span>}
        </span>
      )}

      {variant === "inline" ? (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={ariaLabel || "Select city in India"}
          className="w-full sm:w-auto flex items-center gap-1.5 py-1 px-1.5 text-[13px] font-semibold text-[#172522] hover:text-[#124B43] rounded-md transition whitespace-nowrap"
        >
          <MapPin className="w-4 h-4 text-[#124B43] shrink-0" />
          <span className="max-w-[140px] truncate">{displayLabel}</span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-[#53615D] shrink-0 transition-transform ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={ariaLabel || label || "Select city"}
          className={`input-field w-full flex items-center justify-between gap-2 text-left bg-white hover:border-[#124B43] transition ${
            open ? "border-[#124B43] ring-2 ring-[#124B43]/10" : ""
          } ${error ? "border-rose-400 focus:border-rose-500" : ""}`}
        >
          <span className={`truncate ${value ? "text-[#172522]" : "text-[#667570]"}`}>
            {displayLabel}
          </span>
          <ChevronDown
            className={`w-4 h-4 shrink-0 text-[#53615D] transition-transform ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>
      )}

      {open && (
        <div
          role="listbox"
          aria-label="Cities in India"
          className={`absolute z-50 mt-1.5 rounded-[12px] bg-white border border-[#CFD6CC] shadow-xl overflow-hidden ${
            variant === "inline"
              ? "left-0 sm:left-auto sm:right-0 w-[min(300px,calc(100vw-2rem))]"
              : "left-0 right-0"
          }`}
        >
          {/* Search box */}
          <div className="p-2 border-b border-[#EFF2EB] flex items-center gap-2 bg-[#F7F8F4]">
            <Search className="w-4 h-4 text-[#667570] shrink-0" />
            <input
              ref={searchRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${totalCount}+ cities or states...`}
              className="flex-1 bg-transparent text-[13px] text-[#172522] placeholder-[#667570] focus:outline-none min-w-0"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear city search"
                className="p-0.5 rounded hover:bg-[#E3E7DF] text-[#53615D]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="max-h-64 overflow-y-auto py-1">
            {allowAllIndia && !query.trim() && (
              <button
                type="button"
                role="option"
                aria-selected={value === "All India"}
                onClick={() => {
                  onChange("All India");
                  setOpen(false);
                }}
                className={`w-full px-3 py-2 text-left text-[13px] flex items-center justify-between transition border-b border-[#EFF2EB] mb-1 ${
                  value === "All India"
                    ? "bg-[#E9F1EE] text-[#124B43] font-semibold"
                    : "text-[#172522] hover:bg-[#F7F8F4] font-medium"
                }`}
              >
                <span>All India</span>
                {value === "All India" && <Check className="w-4 h-4 text-[#124B43]" />}
              </button>
            )}

            {showPopularHeader && (
              <div className="px-3 pt-1 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#667570]">
                Popular Cities
              </div>
            )}

            {matches.length === 0 ? (
              <div className="px-3 py-3 text-[12px] text-[#667570] text-center space-y-1">
                <div>No city matches &ldquo;{query.trim()}&rdquo;</div>
                {onSelectOther && (
                  <div className="text-[11px]">
                    Tap &ldquo;{otherLabel}&rdquo; below to enter it manually.
                  </div>
                )}
              </div>
            ) : (
              matches.map((entry, idx) => {
                const active = value.toLowerCase() === entry.name.toLowerCase();
                const prevPopular = idx > 0 ? matches[idx - 1].isPopular : true;
                const showAllHeader =
                  showPopularHeader && prevPopular && !entry.isPopular;

                return (
                  <div key={`${entry.name}-${entry.state}`}>
                    {showAllHeader && (
                      <div className="px-3 pt-2 pb-1 mt-1 border-t border-[#EFF2EB] text-[10px] font-bold uppercase tracking-wider text-[#667570]">
                        More Cities (type to search all {totalCount}+)
                      </div>
                    )}
                    <button
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => {
                        onChange(entry.name);
                        setOpen(false);
                      }}
                      className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 transition ${
                        active
                          ? "bg-[#E9F1EE] text-[#124B43] font-semibold"
                          : "text-[#172522] hover:bg-[#F7F8F4]"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-[13px] truncate">{entry.name}</div>
                        <div className="text-[11px] text-[#667570] truncate">
                          {entry.state}
                        </div>
                      </div>
                      {active && <Check className="w-4 h-4 shrink-0 text-[#124B43]" />}
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {onSelectOther && (
            <div className="border-t border-[#EFF2EB] bg-[#F7F8F4] p-1">
              <button
                type="button"
                onClick={() => {
                  onSelectOther();
                  setOpen(false);
                }}
                className="w-full px-3 py-2 rounded-[8px] text-left flex items-center gap-1.5 text-[12px] font-semibold text-[#124B43] hover:bg-[#E9F1EE] transition"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span>{otherLabel}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
