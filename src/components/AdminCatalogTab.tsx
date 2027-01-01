"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Database, GitMerge, Upload, XCircle } from "lucide-react";
import { timeAgo } from "@/lib/constants";

interface CatalogSubmissionItem {
  id: string;
  kind: string;
  categoryId: string;
  deviceTypeId: string;
  deviceTypeLabel: string;
  brandId: string | null;
  brandName: string;
  modelName: string;
  storage: string;
  ram: string;
  color: string;
  listingId: string | null;
  status: string;
  reviewNote: string;
  similarBrands: Array<{ id: string; name: string }>;
  createdAt: string;
}

interface CatalogStats {
  categories: number;
  deviceTypes: number;
  brands: number;
  models: number;
  variants: number;
  pendingSubmissions: number;
}

const SAMPLE_IMPORT_JSON = JSON.stringify(
  {
    models: [
      {
        categoryId: "phones",
        deviceType: "Smartphone",
        brand: "Lava",
        isRegional: true,
        model: "Blaze Curve 5G",
        defaultSpecs: {
          screenSize: '6.67" Curved AMOLED',
          simType: "Indian Unit (Dual/eSIM)",
        },
        variants: [
          {
            label: "128GB / 8GB RAM",
            storage: "128GB",
            ram: "8GB RAM",
            colors: ["Iron Glass", "Viridian Glass"],
          },
          {
            label: "256GB / 8GB RAM",
            storage: "256GB",
            ram: "8GB RAM",
            colors: ["Iron Glass", "Viridian Glass"],
          },
        ],
      },
    ],
  },
  null,
  2
);

export function AdminCatalogTab({
  onToast,
}: {
  onToast: (msg: string) => void;
}) {
  const [stats, setStats] = useState<CatalogStats | null>(null);
  const [submissions, setSubmissions] = useState<CatalogSubmissionItem[]>([]);
  const [allBrands, setAllBrands] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [mergeTargets, setMergeTargets] = useState<Record<string, string>>({});
  const [importText, setImportText] = useState("");
  const [importing, setImporting] = useState(false);
  const [importMsg, setImportMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/catalog/submissions", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setStats(data.stats || null);
        setSubmissions(data.submissions || []);
        setAllBrands(data.brands || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const act = async (
    item: CatalogSubmissionItem,
    decision: "APPROVED" | "MERGED" | "REJECTED"
  ) => {
    const existingBrandId =
      decision === "MERGED"
        ? mergeTargets[item.id] || item.similarBrands[0]?.id || ""
        : undefined;
    if (decision === "MERGED" && !existingBrandId) {
      onToast("Pick an existing brand to merge into first.");
      return;
    }

    const res = await fetch(`/api/admin/catalog/submissions/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        decision,
        existingBrandId,
        reviewNote:
          decision === "APPROVED"
            ? "Added to master catalog"
            : decision === "MERGED"
              ? "Merged into existing brand"
              : "Rejected duplicate or invalid entry",
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      onToast(data.error || "Action failed");
      return;
    }
    onToast(
      decision === "APPROVED"
        ? "Approved & added to master catalog"
        : decision === "MERGED"
          ? "Merged into canonical brand"
          : "Submission rejected"
    );
    loadCatalog();
  };

  const handleBulkImport = async () => {
    setImportMsg(null);
    let parsed: unknown;
    try {
      parsed = JSON.parse(importText);
    } catch {
      setImportMsg({ ok: false, text: "Invalid JSON syntax. Fix formatting and retry." });
      return;
    }

    setImporting(true);
    try {
      const res = await fetch("/api/admin/catalog/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed),
      });
      const data = await res.json();
      if (!res.ok) {
        setImportMsg({ ok: false, text: data.error || "Import failed." });
        return;
      }
      const s = data.summary;
      setImportMsg({
        ok: true,
        text: `Imported! Brands: ${s.brandsUpserted}, Models: ${s.modelsUpserted}, New variants: ${s.variantsCreated}.`,
      });
      setImportText("");
      onToast("Catalog bulk import complete");
      loadCatalog();
    } catch {
      setImportMsg({ ok: false, text: "Network error during bulk import." });
    } finally {
      setImporting(false);
    }
  };

  const pending = submissions.filter((s) => s.status === "PENDING");
  const resolved = submissions.filter((s) => s.status !== "PENDING");

  return (
    <div className="space-y-6">
      {/* Live Catalog KPIs */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5 text-center">
          {[
            { label: "Categories", val: stats.categories },
            { label: "Device Types", val: stats.deviceTypes },
            { label: "Brands", val: stats.brands },
            { label: "Models", val: stats.models },
            { label: "Variants", val: stats.variants },
            { label: "Pending", val: stats.pendingSubmissions, warn: stats.pendingSubmissions > 0 },
          ].map((k) => (
            <div
              key={k.label}
              className={`rounded-xl border p-3 ${
                k.warn
                  ? "border-amber-300 bg-amber-50 text-amber-900"
                  : "border-[#E3E7DF] bg-white text-[#172522]"
              }`}
            >
              <div className="text-xl font-extrabold tabular-nums">{k.val}</div>
              <div className="text-[11px] font-medium text-[#53615D]">{k.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Pending User-Submitted Brands / Models */}
      <section className="space-y-3">
        <h2 className="font-heading text-base font-bold text-[#172522]">
          Pending Brand &amp; Model Submissions ({pending.length})
        </h2>

        {loading ? (
          <div className="text-xs text-[#667570] py-6">Loading catalog queue...</div>
        ) : pending.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CFD6CC] py-10 text-center space-y-1 bg-white">
            <Database className="w-7 h-7 text-[#124B43] mx-auto" />
            <div className="text-sm font-bold text-[#172522]">No pending submissions</div>
            <p className="text-xs text-[#667570]">
              When sellers choose &ldquo;Other / not listed&rdquo; in <code>/sell</code>, entries appear here for review.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {pending.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-[#E3E7DF] bg-white p-4 space-y-3 text-xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold uppercase text-[10px]">
                        {item.kind.replace(/_/g, " ")}
                      </span>
                      <span className="font-bold text-sm text-[#172522]">
                        {item.brandName}
                        {item.modelName ? ` — ${item.modelName}` : ""}
                      </span>
                    </div>
                    <div className="text-[#53615D]">
                      {item.categoryId} → {item.deviceTypeLabel}
                      {item.storage ? ` · ${item.storage}` : ""}
                      {item.ram ? ` · ${item.ram}` : ""}
                      {item.color ? ` · ${item.color}` : ""} · {timeAgo(item.createdAt)}
                    </div>
                    {item.similarBrands.length > 0 && (
                      <div className="text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-md inline-block">
                        Possible existing match:{" "}
                        <strong>{item.similarBrands.map((b) => b.name).join(", ")}</strong>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => act(item, "APPROVED")}
                      className="brand-btn px-3 py-1.5 rounded-md font-bold flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Approve New
                    </button>
                    <button
                      type="button"
                      onClick={() => act(item, "REJECTED")}
                      className="px-3 py-1.5 rounded-md border border-rose-200 bg-rose-50 text-rose-700 font-bold flex items-center gap-1"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Reject
                    </button>
                  </div>
                </div>

                {/* Merge into existing brand to prevent duplicates */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#EFF2EB]">
                  <span className="text-[#53615D] font-medium">Prevent duplicate:</span>
                  <select
                    value={mergeTargets[item.id] || item.similarBrands[0]?.id || ""}
                    onChange={(e) =>
                      setMergeTargets((p) => ({ ...p, [item.id]: e.target.value }))
                    }
                    className="px-2.5 py-1.5 rounded-md border border-[#CFD6CC] bg-white text-xs"
                  >
                    <option value="">Select existing brand...</option>
                    {allBrands.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => act(item, "MERGED")}
                    className="px-3 py-1.5 rounded-md border border-[#124B43]/30 bg-[#E9F1EE] text-[#124B43] font-semibold flex items-center gap-1"
                  >
                    <GitMerge className="w-3.5 h-3.5" />
                    Merge into Brand
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Bulk Catalog Import (JSON) */}
      <section className="rounded-xl border border-[#E3E7DF] bg-white p-5 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-heading text-base font-bold text-[#172522] flex items-center gap-1.5">
              <Upload className="w-4 h-4 text-[#124B43]" />
              Bulk Catalog Import (JSON)
            </h2>
            <p className="text-[#53615D]">
              Add categories, brands, models, and variants without code changes. Idempotent &amp; duplicate-safe.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setImportText(SAMPLE_IMPORT_JSON)}
            className="px-3 py-1.5 rounded-md border border-[#CFD6CC] font-semibold text-[#124B43] hover:bg-[#E9F1EE]"
          >
            Load Sample JSON
          </button>
        </div>

        <textarea
          rows={8}
          value={importText}
          onChange={(e) => setImportText(e.target.value)}
          placeholder='{"models": [{ "categoryId": "phones", "deviceType": "Smartphone", "brand": "Lava", "model": "...", "variants": [...] }]}'
          className="w-full p-3 rounded-lg border border-[#CFD6CC] bg-[#F7F8F4] font-mono text-[11px] focus:outline-none focus:border-[#124B43]"
        />

        {importMsg && (
          <div
            className={`px-3 py-2 rounded-md font-medium ${
              importMsg.ok
                ? "bg-[#E9F1EE] text-[#124B43]"
                : "bg-rose-50 text-rose-700 border border-rose-200"
            }`}
          >
            {importMsg.text}
          </div>
        )}

        <button
          type="button"
          disabled={importing || !importText.trim()}
          onClick={handleBulkImport}
          className="brand-btn px-4 py-2 rounded-md font-bold"
        >
          {importing ? "Importing..." : "Run Bulk Import"}
        </button>
      </section>

      {resolved.length > 0 && (
        <section className="space-y-2 text-xs">
          <h3 className="font-semibold text-[#53615D]">Recent Decisions</h3>
          <div className="divide-y divide-[#EFF2EB] rounded-xl border border-[#E3E7DF] bg-white overflow-hidden">
            {resolved.slice(0, 10).map((r) => (
              <div
                key={r.id}
                className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2"
              >
                <span className="text-[#172522]">
                  <strong>{r.brandName}</strong>
                  {r.modelName ? ` ${r.modelName}` : ""} · {r.deviceTypeLabel}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#EFF2EB] text-[#4B5C57] font-semibold">
                  {r.status}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
