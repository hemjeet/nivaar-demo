"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  LocateFixed,
  MapPin,
  Plus,
  Search,
  X,
} from "lucide-react";
import {
  INDIA_CITY_RECORDS,
  INDIA_STATES,
  QUICK_POPULAR_CITIES,
  filterIndiaCities,
  getCitiesByState,
  getCityCountForState,
  getStateForCity,
} from "@/lib/indiaCities";
import { normalizeDetectedCity } from "@/lib/constants";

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
  /** Optional custom GPS handler (e.g. Sell page also extracts locality). If omitted, built-in GPS→IP lookup runs. */
  onUseCurrentLocation?: () => Promise<void> | void;
  /** Hide the "Use my current location" button if already shown right beside the picker */
  showDetectButton?: boolean;
  detectingLocation?: boolean;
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
  onUseCurrentLocation,
  showDetectButton = true,
  detectingLocation = false,
  onSelectOther,
  otherLabel = "Other Indian city not listed",
  error = false,
  className = "",
  ariaLabel,
}: CitySelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedState, setSelectedState] = useState<string | null>(null);
  const [internalDetecting, setInternalDetecting] = useState(false);
  const [detectError, setDetectError] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const isDetecting = detectingLocation || internalDetecting;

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
      setSelectedState(null);
      setDetectError("");
      setTimeout(() => searchRef.current?.focus(), 20);
    }
  }, [open]);

  const trimmedQuery = query.trim();
  const isSearching = trimmedQuery.length > 0;

  // Search either globally (when no state is selected) or strictly inside selectedState
  const searchMatches = useMemo(
    () => (isSearching && !selectedState ? filterIndiaCities(trimmedQuery, 80) : []),
    [isSearching, selectedState, trimmedQuery]
  );

  const stateCities = useMemo(
    () => (selectedState ? getCitiesByState(selectedState, trimmedQuery, 120) : []),
    [selectedState, trimmedQuery]
  );

  const totalInState = selectedState ? getCityCountForState(selectedState) : 0;

  const activeCityState = useMemo(
    () => (value && value !== "All India" ? getStateForCity(value) : ""),
    [value]
  );

  const totalCount = INDIA_CITY_RECORDS.length;
  const displayLabel = value || placeholder;

  const pickCity = (nextCity: string) => {
    onChange(nextCity);
    setOpen(false);
  };

  const handleBuiltInDetect = async () => {
    if (onUseCurrentLocation) {
      await onUseCurrentLocation();
      setOpen(false);
      return;
    }

    setInternalDetecting(true);
    setDetectError("");
    try {
      // 1) Try instant Vercel edge IP geo lookup first (~100ms, zero prompt)
      const ipRes = await fetch("/api/location/detect", { cache: "no-store" });
      if (ipRes.ok) {
        const data = await ipRes.json();
        if (data.city) {
          pickCity(normalizeDetectedCity(data.city));
          return;
        }
      }

      // 2) Fallback: coarse Wi-Fi/cell geolocation (fast indoor lock, 3.5s cap)
      if (typeof navigator !== "undefined" && navigator.geolocation) {
        const coords = await new Promise<GeolocationCoordinates | null>((resolve) => {
          navigator.geolocation.getCurrentPosition(
            (pos) => resolve(pos.coords),
            () => resolve(null),
            { enableHighAccuracy: false, timeout: 3500, maximumAge: 300000 }
          );
        });
        if (coords) {
          const res = await fetch(
            `/api/location/detect?lat=${coords.latitude}&lon=${coords.longitude}`,
            { cache: "no-store" }
          );
          if (res.ok) {
            const data = await res.json();
            if (data.city) {
              pickCity(normalizeDetectedCity(data.city));
              return;
            }
          }
        }
      }

      setDetectError("Couldn't detect location — browse by state below.");
    } catch {
      setDetectError("Location check failed — browse by state below.");
    } finally {
      setInternalDetecting(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative ${variant === "field" ? "space-y-1" : ""} ${className}`}
    >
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
          aria-label="Select state and city in India"
          className={`absolute z-50 mt-1.5 rounded-[14px] bg-white border border-[#CFD6CC] shadow-2xl overflow-hidden ${
            variant === "inline"
              ? "left-0 sm:left-auto sm:right-0 w-[min(340px,calc(100vw-2rem))]"
              : "left-0 right-0 min-w-[260px]"
          }`}
        >
          {/* Search Bar */}
          <div className="p-2 border-b border-[#EFF2EB] flex items-center gap-2 bg-[#F7F8F4]">
            <Search className="w-4 h-4 text-[#667570] shrink-0" />
            <input
              ref={searchRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                selectedState
                  ? `Search ${totalInState} cities in ${selectedState}...`
                  : `Search ${totalCount.toLocaleString("en-IN")} cities or states...`
              }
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

          {/* Use current location button */}
          {showDetectButton && !isSearching && !selectedState && (
            <div className="px-2 pt-2">
              <button
                type="button"
                disabled={isDetecting}
                onClick={handleBuiltInDetect}
                className="w-full px-3 py-2 rounded-[10px] bg-[#E9F1EE] hover:bg-[#dce8e3] text-[#124B43] text-[12px] font-semibold flex items-center justify-center gap-1.5 transition disabled:opacity-60"
              >
                <LocateFixed
                  className={`w-3.5 h-3.5 shrink-0 ${isDetecting ? "animate-pulse" : ""}`}
                />
                <span>
                  {isDetecting ? "Detecting your city..." : "Use my current location"}
                </span>
              </button>
              {detectError && (
                <p className="text-[11px] text-amber-800 px-1 pt-1">{detectError}</p>
              )}
            </div>
          )}

          {/* Body: Cities in Selected State | Global Search Results | States & Popular Cities */}
          <div className="max-h-72 overflow-y-auto py-1.5">
            {selectedState ? (
              /* State Drill-Down: All cities inside the chosen State / UT */
              <div>
                <div className="sticky top-0 z-10 bg-white px-2 pb-1.5 border-b border-[#EFF2EB] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedState(null);
                      setQuery("");
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[12px] font-semibold text-[#124B43] hover:bg-[#E9F1EE] transition"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    All States
                  </button>
                  <span className="text-[12px] font-bold text-[#172522] truncate pr-1">
                    {selectedState}
                  </span>
                </div>
                <div className="pt-1">
                  {stateCities.length === 0 ? (
                    <div className="px-3 py-4 text-[12px] text-[#667570] text-center">
                      No city in {selectedState} matches &ldquo;{trimmedQuery}&rdquo;
                    </div>
                  ) : (
                    <>
                      {stateCities.map((entry) => {
                        const active = value.toLowerCase() === entry.name.toLowerCase();
                        return (
                          <button
                            key={entry.name}
                            type="button"
                            role="option"
                            aria-selected={active}
                            onClick={() => pickCity(entry.name)}
                            className={`w-full px-3.5 py-2 text-left text-[13px] flex items-center justify-between gap-2 transition ${
                              active
                                ? "bg-[#E9F1EE] text-[#124B43] font-semibold"
                                : "text-[#172522] hover:bg-[#F7F8F4]"
                            }`}
                          >
                            <span className="truncate">{entry.name}</span>
                            {active && (
                              <Check className="w-4 h-4 shrink-0 text-[#124B43]" />
                            )}
                          </button>
                        );
                      })}
                      {!isSearching && totalInState > stateCities.length && (
                        <div className="px-3 py-2 text-[11px] text-[#667570] text-center border-t border-[#EFF2EB]">
                          Showing first {stateCities.length} of {totalInState} cities —
                          type above to filter.
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            ) : isSearching ? (
              searchMatches.length === 0 ? (
                <div className="px-3 py-4 text-[12px] text-[#667570] text-center space-y-1">
                  <div>No city matches &ldquo;{trimmedQuery}&rdquo;</div>
                  {onSelectOther && (
                    <div className="text-[11px]">
                      Tap &ldquo;{otherLabel}&rdquo; below to enter it manually.
                    </div>
                  )}
                </div>
              ) : (
                searchMatches.map((entry) => {
                  const active = value.toLowerCase() === entry.name.toLowerCase();
                  return (
                    <button
                      key={`${entry.name}-${entry.state}`}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => pickCity(entry.name)}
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
                  );
                })
              )
            ) : (
              /* Default View: All India + Popular pills + Browse by State (36 States & UTs) */
              <div className="space-y-2">
                {allowAllIndia && (
                  <div className="px-2">
                    <button
                      type="button"
                      role="option"
                      aria-selected={value === "All India"}
                      onClick={() => pickCity("All India")}
                      className={`w-full px-3 py-2 rounded-[9px] text-left text-[13px] flex items-center justify-between transition border ${
                        value === "All India"
                          ? "bg-[#E9F1EE] border-[#124B43]/30 text-[#124B43] font-semibold"
                          : "bg-[#F7F8F4] border-[#E3E7DF] text-[#172522] hover:border-[#124B43]/40 font-medium"
                      }`}
                    >
                      <span>All India</span>
                      {value === "All India" && (
                        <Check className="w-4 h-4 text-[#124B43]" />
                      )}
                    </button>
                  </div>
                )}

                {/* Quick Popular Cities */}
                <div className="px-3 space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#667570]">
                    Popular Cities
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_POPULAR_CITIES.map((c) => {
                      const active = value.toLowerCase() === c.toLowerCase();
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() => pickCity(c)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition ${
                            active
                              ? "bg-[#124B43] border-[#124B43] text-white"
                              : "bg-white border-[#CFD6CC] text-[#172522] hover:border-[#124B43] hover:bg-[#E9F1EE]/60"
                          }`}
                        >
                          {c}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Browse by State / UT */}
                <div className="pt-1 border-t border-[#EFF2EB]">
                  <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#667570]">
                    Browse by State / UT ({INDIA_STATES.length})
                  </div>
                  {INDIA_STATES.map(({ state, count }) => {
                    const hasSelected = activeCityState === state;
                    return (
                      <button
                        key={state}
                        type="button"
                        onClick={() => setSelectedState(state)}
                        className={`w-full px-3.5 py-2 text-left text-[13px] flex items-center justify-between gap-2 transition ${
                          hasSelected
                            ? "bg-[#E9F1EE]/70 text-[#124B43] font-semibold"
                            : "text-[#172522] hover:bg-[#F7F8F4]"
                        }`}
                      >
                        <span className="truncate">{state}</span>
                        <span className="flex items-center gap-1 text-[11px] text-[#667570] shrink-0 tabular-nums">
                          <span>{count}</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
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
