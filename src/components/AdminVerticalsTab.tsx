"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  History,
  Plus,
  Save,
  SlidersHorizontal,
} from "lucide-react";
import { formatINRCompact, timeAgo } from "@/lib/constants";
import type {
  CategoryConfigDTO,
  RolloutStage,
  SpecFieldConfigDTO,
  VerticalDTO,
} from "@/lib/types";
import { IconByKey } from "./IconByKey";

const ALL_TX_TYPES = ["SALE", "RENT", "LEASE", "PG"] as const;
const STAGE_STYLES: Record<RolloutStage, string> = {
  off: "bg-slate-100 text-slate-700 border-slate-300",
  admin_only: "bg-amber-50 text-amber-900 border-amber-300",
  beta: "bg-[#E9F1EE] text-[#124B43] border-[#124B43]/30",
  public: "bg-emerald-50 text-emerald-900 border-emerald-300",
};

interface AuditEntry {
  id: string;
  actorUserId: string;
  entityType: string;
  entityId: string;
  action: string;
  beforeJson: unknown;
  afterJson: unknown;
  createdAt: string;
}

export function AdminVerticalsTab({
  onToast,
}: {
  onToast: (msg: string) => void;
}) {
  const [verticals, setVerticals] = useState<VerticalDTO[]>([]);
  const [categories, setCategories] = useState<CategoryConfigDTO[]>([]);
  const [specFields, setSpecFields] = useState<SpecFieldConfigDTO[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Partial<VerticalDTO>>>({});
  const [expandedVert, setExpandedVert] = useState<string | null>("furniture-home");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);

  // Add Category form state
  const [newCatOpen, setNewCatOpen] = useState(false);
  const [newCatVert, setNewCatVert] = useState("furniture-home");
  const [newCatId, setNewCatId] = useState("");
  const [newCatLabel, setNewCatLabel] = useState("");
  const [newCatShort, setNewCatShort] = useState("");

  // Add Spec Field form state
  const [newSpecOpen, setNewSpecOpen] = useState(false);
  const [newSpecVert, setNewSpecVert] = useState("furniture-home");
  const [newSpecCat, setNewSpecCat] = useState("");
  const [newSpecKey, setNewSpecKey] = useState("");
  const [newSpecLabel, setNewSpecLabel] = useState("");
  const [newSpecType, setNewSpecType] = useState<SpecFieldConfigDTO["fieldType"]>("select");
  const [newSpecOptions, setNewSpecOptions] = useState("");
  const [newSpecRequired, setNewSpecRequired] = useState(false);
  const [newSpecFilterable, setNewSpecFilterable] = useState(true);

  const loadConfig = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/verticals", { cache: "no-store" });
      if (!res.ok) {
        onToast("Could not load marketplace configuration");
        return;
      }
      const data = await res.json();
      setVerticals(data.verticals || []);
      setCategories(data.categories || []);
      setSpecFields(data.specFields || []);
      setAuditLogs(data.auditLogs || []);
      setDrafts({});
    } finally {
      setLoading(false);
    }
  }, [onToast]);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const patchDraft = (id: string, partial: Partial<VerticalDTO>) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || {}), ...partial },
    }));
  };

  const getEffective = (v: VerticalDTO): VerticalDTO => ({
    ...v,
    ...(drafts[v.id] || {}),
  });

  const saveVertical = async (v: VerticalDTO) => {
    const patch = drafts[v.id];
    if (!patch || Object.keys(patch).length === 0) return;
    setSavingId(v.id);
    try {
      const res = await fetch("/api/admin/verticals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: v.id, ...patch }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error || "Update failed");
        return;
      }
      onToast(`${v.label} updated & cache cleared`);
      await loadConfig();
    } finally {
      setSavingId(null);
    }
  };

  const updateCategory = async (
    cat: CategoryConfigDTO,
    updates: { isEnabled?: boolean; rolloutStage?: RolloutStage }
  ) => {
    const res = await fetch("/api/admin/categories", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: cat.id, ...updates }),
    });
    const data = await res.json();
    if (!res.ok) {
      onToast(data.error || "Category update failed");
      return;
    }
    onToast(`${cat.shortLabel} updated`);
    await loadConfig();
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: newCatId.trim().toLowerCase(),
        verticalId: newCatVert,
        label: newCatLabel.trim(),
        shortLabel: newCatShort.trim() || newCatLabel.trim().slice(0, 20),
        rolloutStage: "admin_only",
        supportsCatalog: false,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      onToast(data.error || "Could not create category");
      return;
    }
    onToast(`Category "${newCatLabel.trim()}" added (admin_only)`);
    setNewCatId("");
    setNewCatLabel("");
    setNewCatShort("");
    setNewCatOpen(false);
    await loadConfig();
  };

  const handleCreateSpec = async (e: React.FormEvent) => {
    e.preventDefault();
    const options = newSpecOptions
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const res = await fetch("/api/admin/spec-fields", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        verticalId: newSpecCat ? null : newSpecVert,
        categoryId: newSpecCat || null,
        fieldKey: newSpecKey.trim(),
        label: newSpecLabel.trim(),
        fieldType: newSpecType,
        options,
        required: newSpecRequired,
        isFilterable: newSpecFilterable,
        filterType: newSpecType === "number" ? "max" : "exact",
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      onToast(data.error || "Could not create spec field");
      return;
    }
    onToast(`Spec field "${newSpecLabel.trim()}" added`);
    setNewSpecKey("");
    setNewSpecLabel("");
    setNewSpecOptions("");
    setNewSpecOpen(false);
    await loadConfig();
  };

  if (loading) {
    return (
      <div className="py-10 text-xs text-[#73767C]">
        Loading verticals &amp; feature flags...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-bold text-[#172522] flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#124B43]" />
            Verticals, Limits &amp; Feature Flags
          </h2>
          <p className="text-xs text-[#53615D]">
            Configure rollout stages, transaction types, listing limits &amp; photo/price caps without code changes. Rollout order: <strong>Furniture &amp; Home → Vehicles → Properties</strong>.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setNewCatOpen((v) => !v);
              setNewSpecOpen(false);
            }}
            className="brand-outline px-3 py-1.5 rounded-lg text-xs inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Category
          </button>
          <button
            type="button"
            onClick={() => {
              setNewSpecOpen((v) => !v);
              setNewCatOpen(false);
            }}
            className="brand-outline px-3 py-1.5 rounded-lg text-xs inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Spec Field
          </button>
        </div>
      </div>

      {/* Inline Add Category Form */}
      {newCatOpen && (
        <form
          onSubmit={handleCreateCategory}
          className="card-surface p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs border-[#124B43]/30 bg-[#E9F1EE]/40"
        >
          <label className="space-y-1">
            <span className="font-semibold text-[#172522]">Vertical</span>
            <select
              value={newCatVert}
              onChange={(e) => setNewCatVert(e.target.value)}
              className="input-field py-1.5 text-xs"
            >
              {verticals.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-[#172522]">Category ID (slug)</span>
            <input
              required
              pattern="^[a-z0-9-]+$"
              value={newCatId}
              onChange={(e) => setNewCatId(e.target.value)}
              placeholder="e.g. garden-tools"
              className="input-field py-1.5 text-xs font-mono"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-[#172522]">Full Label</span>
            <input
              required
              value={newCatLabel}
              onChange={(e) => setNewCatLabel(e.target.value)}
              placeholder="e.g. Garden & Lawn Tools"
              className="input-field py-1.5 text-xs"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-[#172522]">Short Label</span>
            <div className="flex gap-2">
              <input
                required
                value={newCatShort}
                onChange={(e) => setNewCatShort(e.target.value)}
                placeholder="Garden"
                className="input-field py-1.5 text-xs"
              />
              <button type="submit" className="brand-btn px-3 py-1.5 rounded-lg shrink-0">
                Create
              </button>
            </div>
          </label>
        </form>
      )}

      {/* Inline Add Spec Field Form */}
      {newSpecOpen && (
        <form
          onSubmit={handleCreateSpec}
          className="card-surface p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs border-[#124B43]/30 bg-[#E9F1EE]/40"
        >
          <label className="space-y-1">
            <span className="font-semibold text-[#172522]">Vertical (if shared)</span>
            <select
              value={newSpecVert}
              onChange={(e) => {
                setNewSpecVert(e.target.value);
                setNewSpecCat("");
              }}
              className="input-field py-1.5 text-xs"
            >
              {verticals.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-[#172522]">Specific Category (optional)</span>
            <select
              value={newSpecCat}
              onChange={(e) => setNewSpecCat(e.target.value)}
              className="input-field py-1.5 text-xs"
            >
              <option value="">Share across whole vertical</option>
              {categories
                .filter((c) => c.verticalId === newSpecVert)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-[#172522]">Field Key (camelCase)</span>
            <input
              required
              pattern="^[a-zA-Z][a-zA-Z0-9_]*$"
              value={newSpecKey}
              onChange={(e) => setNewSpecKey(e.target.value)}
              placeholder="e.g. balconyCount"
              className="input-field py-1.5 text-xs font-mono"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-[#172522]">Display Label</span>
            <input
              required
              value={newSpecLabel}
              onChange={(e) => setNewSpecLabel(e.target.value)}
              placeholder="e.g. Balconies"
              className="input-field py-1.5 text-xs"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-[#172522]">Type</span>
            <select
              value={newSpecType}
              onChange={(e) => setNewSpecType(e.target.value as SpecFieldConfigDTO["fieldType"])}
              className="input-field py-1.5 text-xs"
            >
              <option value="select">Select Dropdown</option>
              <option value="text">Text</option>
              <option value="number">Number</option>
              <option value="year">Year</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-[#172522]">Options (comma-separated)</span>
            <input
              value={newSpecOptions}
              onChange={(e) => setNewSpecOptions(e.target.value)}
              placeholder="1, 2, 3, 4+"
              className="input-field py-1.5 text-xs"
            />
          </label>
          <div className="sm:col-span-2 md:col-span-3 flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-1.5 font-medium">
                <input
                  type="checkbox"
                  checked={newSpecRequired}
                  onChange={(e) => setNewSpecRequired(e.target.checked)}
                />
                Required
              </label>
              <label className="flex items-center gap-1.5 font-medium">
                <input
                  type="checkbox"
                  checked={newSpecFilterable}
                  onChange={(e) => setNewSpecFilterable(e.target.checked)}
                />
                Filterable in feed
              </label>
            </div>
            <button type="submit" className="brand-btn px-4 py-1.5 rounded-lg text-xs">
              Save Spec Field
            </button>
          </div>
        </form>
      )}

      {/* Vertical Cards */}
      <div className="space-y-4">
        {verticals.map((raw) => {
          const v = getEffective(raw);
          const dirty = Boolean(drafts[raw.id] && Object.keys(drafts[raw.id]).length > 0);
          const vertCats = categories.filter((c) => c.verticalId === raw.id);
          const vertSpecsCount = specFields.filter(
            (sf) =>
              sf.verticalId === raw.id ||
              vertCats.some((c) => c.id === sf.categoryId)
          ).length;
          const isExpanded = expandedVert === raw.id;

          return (
            <div key={raw.id} className="card-surface p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#E9F1EE] text-[#124B43] flex items-center justify-center shrink-0">
                    <IconByKey iconKey={raw.iconKey} className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-heading font-bold text-base text-[#172522]">
                        {raw.label}
                      </h3>
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                          STAGE_STYLES[v.rolloutStage]
                        }`}
                      >
                        {v.rolloutStage.replace("_", " ")}
                      </span>
                      {!v.isEnabled && (
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-rose-100 text-rose-800">
                          Disabled
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#667570]">
                      {vertCats.length} subcategories · {vertSpecsCount} spec fields · Max{" "}
                      {formatINRCompact(v.maxPriceInr)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!dirty || savingId === raw.id}
                    onClick={() => saveVertical(raw)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition ${
                      dirty
                        ? "brand-btn"
                        : "bg-[#EFF2EB] text-[#667570] cursor-not-allowed"
                    }`}
                  >
                    <Save className="w-3.5 h-3.5" />
                    {savingId === raw.id ? "Saving..." : "Save"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpandedVert(isExpanded ? null : raw.id)}
                    className="p-1.5 rounded-lg border border-[#E3E7DF] hover:bg-[#F7F8F4] text-[#53615D]"
                    aria-label="Toggle subcategories"
                  >
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronRight className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Controls Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 text-xs pt-2 border-t border-[#EFF2EB]">
                <label className="space-y-1">
                  <span className="font-semibold text-[#53615D]">Enabled</span>
                  <div className="pt-1">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium">
                      <input
                        type="checkbox"
                        checked={v.isEnabled}
                        onChange={(e) => patchDraft(raw.id, { isEnabled: e.target.checked })}
                      />
                      {v.isEnabled ? "On" : "Kill-switch Off"}
                    </label>
                  </div>
                </label>

                <label className="space-y-1">
                  <span className="font-semibold text-[#53615D]">Visibility Stage</span>
                  <select
                    value={v.rolloutStage}
                    onChange={(e) =>
                      patchDraft(raw.id, { rolloutStage: e.target.value as RolloutStage })
                    }
                    className="input-field py-1.5 text-xs"
                  >
                    <option value="off">Off</option>
                    <option value="admin_only">Admin Only</option>
                    <option value="beta">Beta (all users)</option>
                    <option value="public">Public</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-semibold text-[#53615D]">Max Active / User</span>
                  <input
                    type="number"
                    min={1}
                    max={25}
                    value={v.maxActiveListings}
                    onChange={(e) =>
                      patchDraft(raw.id, { maxActiveListings: Number(e.target.value) || 1 })
                    }
                    className="input-field py-1.5 text-xs tabular-nums"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold text-[#53615D]">Min Photos</span>
                  <input
                    type="number"
                    min={2}
                    max={6}
                    value={v.minPhotos}
                    onChange={(e) =>
                      patchDraft(raw.id, { minPhotos: Number(e.target.value) || 2 })
                    }
                    className="input-field py-1.5 text-xs tabular-nums"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold text-[#53615D]">Max Photos</span>
                  <input
                    type="number"
                    min={2}
                    max={20}
                    value={v.maxPhotos}
                    onChange={(e) =>
                      patchDraft(raw.id, { maxPhotos: Number(e.target.value) || 6 })
                    }
                    className="input-field py-1.5 text-xs tabular-nums"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold text-[#53615D]">Max Price (₹)</span>
                  <input
                    type="number"
                    min={1000}
                    step={50000}
                    value={v.maxPriceInr}
                    onChange={(e) =>
                      patchDraft(raw.id, { maxPriceInr: Number(e.target.value) || 100000 })
                    }
                    className="input-field py-1.5 text-xs tabular-nums"
                  />
                </label>
              </div>

              {/* Transaction Types */}
              <div className="flex flex-wrap items-center gap-3 text-xs pt-1">
                <span className="font-semibold text-[#53615D]">Allowed Transaction Types:</span>
                {ALL_TX_TYPES.map((tx) => {
                  const checked = v.transactionTypes.includes(tx);
                  return (
                    <label key={tx} className="inline-flex items-center gap-1.5 cursor-pointer font-medium">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          const next = e.target.checked
                            ? Array.from(new Set([...v.transactionTypes, tx]))
                            : v.transactionTypes.filter((t) => t !== tx);
                          if (next.length === 0) {
                            onToast("At least one transaction type must remain enabled");
                            return;
                          }
                          patchDraft(raw.id, { transactionTypes: next });
                        }}
                      />
                      {tx}
                    </label>
                  );
                })}
              </div>

              {/* Expandable Subcategories */}
              {isExpanded && (
                <div className="pt-3 border-t border-[#EFF2EB] space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wide text-[#667570]">
                    Subcategories ({vertCats.length})
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {vertCats.map((cat) => (
                      <div
                        key={cat.id}
                        className="rounded-lg border border-[#E3E7DF] bg-[#F7F8F4] px-3 py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={cat.isEnabled}
                            onChange={(e) =>
                              updateCategory(cat, { isEnabled: e.target.checked })
                            }
                            aria-label={`Enable ${cat.label}`}
                          />
                          <IconByKey iconKey={cat.iconKey} className="w-3.5 h-3.5 text-[#124B43] shrink-0" />
                          <span className="font-medium text-[#172522] truncate">
                            {cat.shortLabel}
                          </span>
                        </div>
                        <select
                          value={cat.rolloutStage}
                          onChange={(e) =>
                            updateCategory(cat, {
                              rolloutStage: e.target.value as RolloutStage,
                            })
                          }
                          aria-label={`${cat.label} rollout stage`}
                          className="rounded border border-[#CFD6CC] bg-white px-1.5 py-0.5 text-[11px]"
                        >
                          <option value="off">Off</option>
                          <option value="admin_only">Admin</option>
                          <option value="beta">Beta</option>
                          <option value="public">Public</option>
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Audit Log */}
      <div className="card-surface p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-heading font-bold text-[#172522]">
          <History className="w-4 h-4 text-[#124B43]" />
          Recent Configuration Changes ({auditLogs.length})
        </div>
        {auditLogs.length === 0 ? (
          <p className="text-xs text-[#667570]">
            No admin config changes recorded yet. Every toggle, limit, or stage update is logged here.
          </p>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="rounded-lg bg-[#F7F8F4] border border-[#E3E7DF] px-3 py-2 text-[11px] flex flex-wrap items-center justify-between gap-2"
              >
                <div className="space-y-0.5 min-w-0">
                  <div>
                    <span className="font-bold text-[#124B43]">{log.action}</span>{" "}
                    <span className="font-semibold text-[#172522]">
                      {log.entityType}
                    </span>{" "}
                    <code className="text-[#53615D]">{log.entityId}</code>
                  </div>
                  <div className="text-[#667570] font-mono truncate max-w-[680px]">
                    {JSON.stringify(log.afterJson)}
                  </div>
                </div>
                <span className="text-[#667570] shrink-0">{timeAgo(log.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
