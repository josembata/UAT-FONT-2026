import { useEffect, useState } from "react";
import { RiDeleteBin5Line } from "react-icons/ri";
import { ImStatsBars } from "react-icons/im";
import { FaArrowTrendUp, FaRegEye } from "react-icons/fa6";
import { HiOutlineChartBarSquare, HiOutlinePresentationChartLine } from "react-icons/hi2";
import useFunds from "../../../hooks/funds/useFunds";
import useInvestmentAllocations, {
  type AllocationBatchDetail,
  type AllocationBatchSummary,
  type AllocationPreviewRequest,
  type InvestmentAllocationStrategy,
} from "../../../hooks/investment_allocation/useInvestmentAllocations";
import useFundPortfolioPositions, { type FundPortfolioPosition } from "../../../hooks/transactions/useFundPortfolioPositions";
import { Badge, DataTable as SharedDataTable, type Column } from "../DataTable";

interface FormProps {
  params: { form: boolean; setForm: (arg: boolean) => void };
}

const strategies: Array<{ value: InvestmentAllocationStrategy; label: string }> = [
  { value: "EQUAL_WEIGHT", label: "Equal Weight" },
  { value: "MARKET_VALUE_PROPORTIONAL", label: "Market Value Proportional" },
  { value: "CUSTOM_TARGET", label: "Custom Target" },
];

function strategyLabel(strategy: InvestmentAllocationStrategy) {
  return strategies.find((item) => item.value === strategy)?.label || strategy.replaceAll("_", " ");
}

function allocationItemLabel(item: AllocationBatchDetail["items"][number]) {
  return item.instrumentCode ? `${item.instrumentCode} - ${item.positionName}` : item.positionName;
}

function allocationItemMeta(item: AllocationBatchDetail["items"][number]) {
  return [item.assetClass, item.issuerName].filter(Boolean).join(" | ");
}

function positionAllocationKey(position: FundPortfolioPosition) {
  return position.instrument?.instrumentCode?.trim() || position.positionName;
}

function positionAllocationLabel(position: FundPortfolioPosition) {
  return position.instrument?.instrumentCode ? `${position.instrument.instrumentCode} - ${position.positionName}` : position.positionName;
}

function positionAllocationMeta(position: FundPortfolioPosition) {
  return [position.instrument?.assetClass, position.instrument?.issuerName].filter(Boolean).join(" | ");
}

function parseCustomTargetInput(input: string) {
  const parsed: Record<string, string> = {};
  input.split(",").forEach((rawPair) => {
    const pair = rawPair.trim();
    if (!pair) return;
    const [rawKey, rawValue] = pair.split(/[:=]/, 2);
    if (!rawKey || !rawValue) return;
    parsed[rawKey.trim()] = rawValue.trim();
  });
  return parsed;
}

function serializeCustomTargetWeights(targetWeights: Record<string, string>) {
  return Object.entries(targetWeights)
    .map(([key, value]) => [key.trim(), value.trim()] as const)
    .filter(([key, value]) => key && value)
    .map(([key, value]) => `${key}=${value}`)
    .join(", ");
}

function sumTargetWeights(targetWeights: Record<string, string>) {
  return Object.values(targetWeights).reduce((sum, value) => sum + (Number(value) || 0), 0);
}

function formatSignedPercent(value: number) {
  const prefix = value > 0 ? "+" : "";
  return `${prefix}${value.toFixed(2)}%`;
}

function normalizePreviewWeights(weights: Record<string, number>) {
  const total = Object.values(weights).reduce((sum, value) => sum + (value > 0 ? value : 0), 0);
  if (total <= 0) {
    return Object.fromEntries(Object.keys(weights).map((key) => [key, 0]));
  }
  return Object.fromEntries(Object.entries(weights).map(([key, value]) => [key, (value > 0 ? value : 0) / total]));
}

function applyMaxWeightCapPreview(weights: Record<string, number>, maxPositionWeightPct?: number | null) {
  if (maxPositionWeightPct == null || maxPositionWeightPct <= 0 || maxPositionWeightPct >= 100) {
    return weights;
  }

  const cap = maxPositionWeightPct / 100;
  const keys = Object.keys(weights);
  if (cap * keys.length < 1) {
    return weights;
  }

  let adjusted = { ...weights };
  const original = { ...weights };

  for (let i = 0; i < 10; i += 1) {
    const cappedKeys = keys.filter((key) => adjusted[key] > cap);
    if (cappedKeys.length === 0) {
      break;
    }

    let cappedSum = 0;
    cappedKeys.forEach((key) => {
      adjusted[key] = cap;
      cappedSum += cap;
    });

    const uncappedKeys = keys.filter((key) => !cappedKeys.includes(key));
    if (uncappedKeys.length === 0) {
      break;
    }

    const remaining = 1 - cappedSum;
    const base = uncappedKeys.reduce((sum, key) => sum + original[key], 0);
    if (remaining <= 0 || base <= 0) {
      break;
    }

    uncappedKeys.forEach((key) => {
      adjusted[key] = (remaining * original[key]) / base;
    });
  }

  return normalizePreviewWeights(adjusted);
}

function formatDateTime(value?: string | null) {
  if (!value) return "-";
  return new Date(value).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AllocationBatchesForm() {
  const { funds, fetchFunds } = useFunds();
  const { batches, loading, error, fetchBatches, getBatch, previewBatch, applyBatch, deleteBatch } = useInvestmentAllocations();
  const [form, setForm] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [selectedBatch, setSelectedBatch] = useState<AllocationBatchDetail | null>(null);

  useEffect(() => {
    fetchBatches();
    fetchFunds();
  }, []);

  const handleDelete = async (id: number) => {
    if (window.confirm("Delete this allocation batch?")) {
      await deleteBatch(id);
      if (selectedBatch?.id === id) {
        setSelectedBatch(null);
      }
    }
  };

  const handleView = async (batch: AllocationBatchSummary) => {
    const detail = await getBatch(batch.id);
    setSelectedBatch(detail);
  };

  const handleApply = async (id: number) => {
    const detail = await applyBatch(id);
    setSelectedBatch(detail);
  };

  return (
    <div style={{ position: "relative" }}>
      <AllocationBatchesTable
        batches={batches}
        funds={funds}
        loading={loading}
        error={error}
        form={form}
        setForm={setForm}
        filterStatus={filterStatus}
        setFilterStatus={setFilterStatus}
        onDelete={handleDelete}
        onApply={handleApply}
        onRefresh={fetchBatches}
        onView={handleView}
      />
      <CreateForm params={{ form, setForm }} funds={funds} onPreview={previewBatch} onOpenPreview={setSelectedBatch} />
      {selectedBatch && <PreviewModal batch={selectedBatch} funds={funds} onApply={handleApply} onClose={() => setSelectedBatch(null)} />}
    </div>
  );
}

function AllocationBatchesTable({ batches, funds, loading, error, form, setForm, filterStatus, setFilterStatus, onDelete, onApply, onRefresh, onView }: { batches: AllocationBatchSummary[]; funds: Array<{ id: number; fundName?: string; fundCode?: string; baseCurrency?: { currencyCode?: string } | null }>; loading: boolean; error: string | null; form: boolean; setForm: (arg: boolean) => void; filterStatus: string; setFilterStatus: (val: string) => void; onDelete: (id: number) => Promise<void>; onApply: (id: number) => Promise<void>; onRefresh: () => Promise<AllocationBatchSummary[]>; onView: (batch: AllocationBatchSummary) => Promise<void> }) {
  const [searchTerm, setSearchTerm] = useState("");

  const filtered = batches.filter((row) => {
    const matchesSearch = [row.fundName || "", row.strategy || "", row.status || ""].join(" ").toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterStatus === "all" || row.status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  const resolveCurrencyCode = (fundId: number | null) => funds.find((fund) => fund.id === fundId)?.baseCurrency?.currencyCode || "USD";
  const formatCurrency = (amount: number, currencyCode?: string) => {
    try {
      return new Intl.NumberFormat("en-US", { style: "currency", currency: currencyCode || "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount || 0);
    } catch {
      return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount || 0);
    }
  };

  const columns: Column<AllocationBatchSummary>[] = [
    { key: "fundName", label: "Fund", sortable: true, render: (value) => <strong>{String(value || "-")}</strong> },
    { key: "allocationDate", label: "Date", sortable: true },
    { key: "strategy", label: "Strategy", sortable: true, render: (value) => strategyLabel(value as InvestmentAllocationStrategy) },
    { key: "status", label: "Status", sortable: true, render: (value) => <Badge variant={String(value) === "APPLIED" ? "success" : "warning"}>{String(value || "-")}</Badge> },
    { key: "totalAmount", label: "Total", sortable: true, align: "right", render: (value, row) => formatCurrency(Number(value || 0), resolveCurrencyCode(row.fundId)) },
    { key: "amountAllocated", label: "Allocated", sortable: true, align: "right", render: (value, row) => formatCurrency(Number(value || 0), resolveCurrencyCode(row.fundId)) },
    { key: "amountUnallocated", label: "Unallocated", sortable: true, align: "right", render: (value, row) => formatCurrency(Number(value || 0), resolveCurrencyCode(row.fundId)) },
    { key: "createdAt", label: "Created", sortable: true, render: (value) => formatDateTime(String(value || "")) },
    { key: "appliedAt", label: "Applied", sortable: true, render: (value) => formatDateTime(String(value || "")) },
    {
      key: "actions",
      label: "Actions",
      align: "center",
      render: (_, row) => (
        <div className="inv-action-rail">
          <button type="button" className="inv-action-btn inv-action-btn-primary" title="View Details" onClick={() => void onView(row)}><FaRegEye /><span>View</span></button>
          {row.status === "PREVIEWED" && <button type="button" className="inv-action-btn inv-action-btn-success" title="Apply Allocation" onClick={() => void onApply(row.id)}><FaArrowTrendUp /><span>Apply</span></button>}
          <button type="button" className="inv-action-btn inv-action-btn-danger" title="Delete" onClick={() => void onDelete(row.id)}><RiDeleteBin5Line /><span>Delete</span></button>
        </div>
      ),
    },
  ];

  return (
    <div className="inv-table-wrap">
      <div className="inv-toolbar">
        <div className="inv-toolbar-left">
          <div className="inv-toolbar-title">Allocation Batches</div>
          <div className="inv-toolbar-sub">Investment Allocation</div>
        </div>
        <div className="inv-toolbar-right">
          <div className="inv-stats-pill">
            <ImStatsBars style={{ width: 13, height: 13 }} />
            <span>{filtered.length} / {batches.length}</span>
          </div>
          <div className="inv-search-wrap">
            <input className="inv-search" type="text" placeholder="Search allocation batches..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </div>
          <button type="button" className="inv-action-btn inv-action-btn-neutral" onClick={() => void onRefresh()} disabled={loading}>
            <span>{loading ? "Refreshing..." : "Refresh"}</span>
          </button>
          <Button params={{ form, setForm }} />
        </div>
      </div>

      <div style={{ display: "flex", gap: "10px", padding: "0 16px 16px", flexWrap: "wrap" }}>
        <button onClick={() => setFilterStatus("all")} className="inv-action-btn inv-action-btn-primary">All</button>
        <button onClick={() => setFilterStatus("PREVIEWED")} className="inv-action-btn inv-action-btn-secondary">Previewed</button>
        <button onClick={() => setFilterStatus("APPLIED")} className="inv-action-btn inv-action-btn-success">Applied</button>
      </div>

      {error && <div style={{ color: "#ef4444", margin: "0 16px 10px" }}>{error}</div>}

      <SharedDataTable
        data={filtered}
        columns={columns}
        rowKey="id"
        loading={loading}
        serialNumberStart={1}
        emptyMessage="No allocation batches found"
      />
    </div>
  );
}

function CreateForm({ params, funds, onPreview, onOpenPreview }: FormProps & { funds: Array<{ id: number; fundName?: string; fundCode?: string }>; onPreview: (data: AllocationPreviewRequest) => Promise<AllocationBatchDetail>; onOpenPreview: (batch: AllocationBatchDetail) => void }) {
  const { positions, loading: positionsLoading, fetchPositions } = useFundPortfolioPositions();
  const [formData, setFormData] = useState({
    fundId: "",
    allocationDate: "",
    strategy: "EQUAL_WEIGHT" as InvestmentAllocationStrategy,
    totalAmount: "",
    cashReserveAmount: "0",
    maxPositionWeightPct: "",
    customWeightsInput: "",
    notes: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [targetWeights, setTargetWeights] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!params.form || !formData.fundId || !formData.allocationDate) {
      return;
    }
    void fetchPositions({
      fundId: Number(formData.fundId),
      asOfDate: formData.allocationDate,
    });
  }, [params.form, formData.fundId, formData.allocationDate]);

  const allocationCandidates = positions.filter((position) => position.positionType === "ASSET");

  useEffect(() => {
    if (!params.form) {
      setTargetWeights({});
      return;
    }
    const parsed = parseCustomTargetInput(formData.customWeightsInput);
    const nextWeights: Record<string, string> = {};
    allocationCandidates.forEach((position) => {
      const key = positionAllocationKey(position);
      if (parsed[key]) {
        nextWeights[key] = parsed[key];
      }
    });
    setTargetWeights(nextWeights);
  }, [params.form, formData.fundId, formData.allocationDate, positions]);

  const totalAssignedWeight = sumTargetWeights(targetWeights);
  const maxAllowedWeight = formData.maxPositionWeightPct ? Number(formData.maxPositionWeightPct) : null;
  const totalAmountValue = Number(formData.totalAmount || 0);
  const cashReserveValue = Number(formData.cashReserveAmount || 0);
  const allocatableAmount = Math.max(0, totalAmountValue - cashReserveValue);
  const rowValidation = allocationCandidates.reduce<Record<string, { invalid: boolean; exceedsMax: boolean }>>((acc, position) => {
    const key = positionAllocationKey(position);
    const rawValue = targetWeights[key];
    if (rawValue == null || rawValue.trim() === "") {
      acc[key] = { invalid: false, exceedsMax: false };
      return acc;
    }
    const numericValue = Number(rawValue);
    acc[key] = {
      invalid: Number.isNaN(numericValue) || numericValue < 0,
      exceedsMax: maxAllowedWeight != null && !Number.isNaN(numericValue) && numericValue > maxAllowedWeight,
    };
    return acc;
  }, {});
  const hasInvalidTargetValue = Object.values(rowValidation).some((state) => state.invalid);
  const hasMaxWeightBreach = Object.values(rowValidation).some((state) => state.exceedsMax);
  const isTotalOverAllocated = totalAssignedWeight > 100.0001;
  const isTotalUnderAllocated = totalAssignedWeight > 0 && totalAssignedWeight < 99.9999;
  const previewInputWeights = allocationCandidates.reduce<Record<string, number>>((acc, position) => {
    const key = positionAllocationKey(position);
    const value = Number(targetWeights[key] || 0);
    acc[key] = Number.isNaN(value) || value < 0 ? 0 : value;
    return acc;
  }, {});
  const normalizedPreviewWeights = applyMaxWeightCapPreview(normalizePreviewWeights(previewInputWeights), maxAllowedWeight);

  const updateTargetWeight = (position: FundPortfolioPosition, value: string) => {
    const key = positionAllocationKey(position);
    setFormData((current) => ({ ...current, strategy: "CUSTOM_TARGET" }));
    setTargetWeights((current) => {
      const next = { ...current };
      if (!value.trim()) {
        delete next[key];
      } else {
        next[key] = value;
      }
      return next;
    });
  };

  const setEqualTargetWeights = () => {
    if (allocationCandidates.length === 0) return;
    const equalWeight = (100 / allocationCandidates.length).toFixed(2);
    const nextWeights: Record<string, string> = {};
    allocationCandidates.forEach((position) => {
      nextWeights[positionAllocationKey(position)] = equalWeight;
    });
    setFormData((current) => ({ ...current, strategy: "CUSTOM_TARGET" }));
    setTargetWeights(nextWeights);
  };

  const clearTargetWeights = () => {
    setTargetWeights({});
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handlePreview = async () => {
    const validationErrors: Record<string, string> = {};
    const serializedTargetWeights = serializeCustomTargetWeights(targetWeights);
    if (!formData.fundId) validationErrors.fundId = "Fund is required";
    if (!formData.allocationDate) validationErrors.allocationDate = "Allocation date is required";
    if (!formData.totalAmount || Number(formData.totalAmount) <= 0) validationErrors.totalAmount = "Valid total amount required";
    if (formData.maxPositionWeightPct && (Number(formData.maxPositionWeightPct) < 0 || Number(formData.maxPositionWeightPct) > 100)) validationErrors.maxPositionWeightPct = "Must be between 0 and 100";
    if (formData.strategy === "CUSTOM_TARGET" && !serializedTargetWeights) validationErrors.customWeightsInput = "At least one custom target weight is required";
    if (formData.strategy === "CUSTOM_TARGET" && hasInvalidTargetValue) validationErrors.customWeightsInput = "Target weights must be valid non-negative numbers";
    if (formData.strategy === "CUSTOM_TARGET" && isTotalOverAllocated) validationErrors.customWeightsInput = "Total assigned weight cannot exceed 100%";
    if (formData.strategy === "CUSTOM_TARGET" && hasMaxWeightBreach) validationErrors.maxPositionWeightPct = "One or more target weights exceed the max position weight";

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      const detail = await onPreview({
        fundId: Number(formData.fundId),
        allocationDate: formData.allocationDate,
        totalAmount: Number(formData.totalAmount),
        cashReserveAmount: Number(formData.cashReserveAmount || 0),
        strategy: formData.strategy,
        maxPositionWeightPct: formData.maxPositionWeightPct ? Number(formData.maxPositionWeightPct) : undefined,
        customWeightsInput: formData.strategy === "CUSTOM_TARGET" ? serializedTargetWeights : undefined,
        notes: formData.notes || undefined,
      });
      onOpenPreview(detail);
      setErrors({});
      params.setForm(false);
    } catch {
      setErrors({ submit: "Failed to preview allocation batch" });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!params.form) return null;

  return (
    <section className="inv-modal-backdrop" style={{ zIndex: 1200 }} onClick={(e) => { if (e.target === e.currentTarget) params.setForm(false); }}>
      <div className="inv-modal" style={{ maxWidth: 1080 }} onClick={(e) => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div>
              <div className="inv-modal-title">New Allocation Batch</div>
              <div className="inv-modal-subtitle">Build a preview-ready allocation plan for a selected fund and trade date.</div>
            </div>
          </div>
          <button className="inv-modal-close" onClick={() => params.setForm(false)}>×</button>
        </div>

        <form onSubmit={(e) => e.preventDefault()}>
          <div className="inv-modal-body">
            <div className="inv-form-section">
              <div className="inv-form-section-title">
                <span className="inv-form-section-title-text">Batch Setup</span>
                <div className="inv-form-section-line" />
              </div>
              <div className="inv-form-grid">
                <div className="inv-field">
                  <label className="inv-label inv-label-req">Fund</label>
                  <select className={`inv-select${errors.fundId ? " inv-input-error" : ""}`} name="fundId" value={formData.fundId} onChange={handleChange} disabled={isSubmitting}>
                    <option value="">Select Fund</option>
                    {funds.map((fund) => <option key={fund.id} value={fund.id}>{fund.fundName || fund.fundCode || `Fund ${fund.id}`}</option>)}
                  </select>
                  {errors.fundId && <span className="inv-error-msg">{errors.fundId}</span>}
                </div>
                <div className="inv-field">
                  <label className="inv-label inv-label-req">Allocation Date</label>
                  <input type="date" className={`inv-input${errors.allocationDate ? " inv-input-error" : ""}`} name="allocationDate" value={formData.allocationDate} onChange={handleChange} disabled={isSubmitting} />
                  {errors.allocationDate && <span className="inv-error-msg">{errors.allocationDate}</span>}
                </div>
                <div className="inv-field">
                  <label className="inv-label inv-label-req">Strategy</label>
                  <select className="inv-select" name="strategy" value={formData.strategy} onChange={handleChange} disabled={isSubmitting}>
                    {strategies.map((strategy) => <option key={strategy.value} value={strategy.value}>{strategy.label}</option>)}
                  </select>
                </div>
                <div className="inv-field">
                  <label className="inv-label inv-label-req">Total Amount</label>
                  <input type="number" className={`inv-input${errors.totalAmount ? " inv-input-error" : ""}`} name="totalAmount" value={formData.totalAmount} onChange={handleChange} min="0" step="0.01" disabled={isSubmitting} />
                  {errors.totalAmount && <span className="inv-error-msg">{errors.totalAmount}</span>}
                </div>
                <div className="inv-field">
                  <label className="inv-label">Cash Reserve</label>
                  <input type="number" className="inv-input" name="cashReserveAmount" value={formData.cashReserveAmount} onChange={handleChange} min="0" step="0.01" disabled={isSubmitting} />
                </div>
                <div className="inv-field">
                  <label className="inv-label">Max Position Weight %</label>
                  <input type="number" className={`inv-input${errors.maxPositionWeightPct ? " inv-input-error" : ""}`} name="maxPositionWeightPct" value={formData.maxPositionWeightPct} onChange={handleChange} min="0" max="100" step="0.01" disabled={isSubmitting} />
                  {errors.maxPositionWeightPct && <span className="inv-error-msg">{errors.maxPositionWeightPct}</span>}
                </div>
              </div>
            </div>

            {formData.fundId && formData.allocationDate && (
              <div className="inv-form-section">
                <div className="inv-form-section-title">
                  <span className="inv-form-section-title-text">Allocation Universe</span>
                  <div className="inv-form-section-line" />
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", marginBottom: "12px", flexWrap: "wrap" }}>
                  <div className="inv-static-note" style={{ margin: 0, padding: 0, background: "transparent", border: 0 }}>
                    Latest asset positions for the selected fund and date. Enter target percentages directly for custom allocations.
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", justifyContent: "flex-end" }}>
                    <span style={{ fontSize: "12px", color: "var(--inv-ink-500)" }}>{positionsLoading ? "Loading positions..." : `${allocationCandidates.length} asset positions`}</span>
                    <button type="button" className="inv-action-btn inv-action-btn-primary" onClick={setEqualTargetWeights} disabled={isSubmitting || allocationCandidates.length === 0}>Equal Split</button>
                    <button type="button" className="inv-action-btn inv-action-btn-secondary" onClick={clearTargetWeights} disabled={isSubmitting || Object.keys(targetWeights).length === 0}>Clear</button>
                  </div>
                </div>

                {formData.strategy === "CUSTOM_TARGET" && (
                  <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap", marginBottom: "10px", fontSize: "12px", color: "var(--inv-ink-500)" }}>
                    <span>Total assigned: <strong style={{ color: isTotalOverAllocated ? "#dc2626" : isTotalUnderAllocated ? "#d97706" : "#16a34a" }}>{totalAssignedWeight.toFixed(2)}%</strong></span>
                    <span>Remaining: <strong style={{ color: 100 - totalAssignedWeight < 0 ? "#dc2626" : "var(--inv-ink-700)" }}>{formatSignedPercent(100 - totalAssignedWeight)}</strong></span>
                  </div>
                )}

                {formData.strategy === "CUSTOM_TARGET" && isTotalOverAllocated && <div className="inv-submit-error" style={{ marginBottom: "10px" }}>Assigned weights exceed 100%. Reduce one or more targets before preview.</div>}
                {formData.strategy === "CUSTOM_TARGET" && !isTotalOverAllocated && isTotalUnderAllocated && <div className="inv-static-note" style={{ marginBottom: "10px" }}>Assigned weights are below 100%. Preview will normalize entered targets across selected positions.</div>}
                {formData.strategy === "CUSTOM_TARGET" && hasMaxWeightBreach && maxAllowedWeight != null && <div className="inv-submit-error" style={{ marginBottom: "10px" }}>One or more targets exceed the configured max position weight of {maxAllowedWeight.toFixed(2)}%.</div>}
                {formData.strategy === "CUSTOM_TARGET" && allocatableAmount > 0 && <div className="inv-static-note" style={{ marginBottom: "10px" }}>Projected allocations below are based on an investable amount of <strong>{allocatableAmount.toFixed(2)}</strong> after cash reserve.</div>}

                <div style={{ display: "grid", gap: "10px" }}>
                  {allocationCandidates.map((position) => {
                    const key = positionAllocationKey(position);
                    const effectiveWeight = normalizedPreviewWeights[key] || 0;
                    const projectedAllocation = allocatableAmount > 0 ? Number((allocatableAmount * effectiveWeight).toFixed(2)) : 0;
                    const projectedUnits = position.price > 0 ? projectedAllocation / position.price : 0;
                    const currentMarketValue = position.marketValue != null ? position.marketValue : position.quantity * position.price;
                    const projectedMarketValue = currentMarketValue + projectedAllocation;
                    const hasRowError = rowValidation[key]?.invalid || rowValidation[key]?.exceedsMax;

                    return (
                      <div key={position.id} style={{ width: "100%", textAlign: "left", padding: "12px 14px", border: hasRowError ? "1px solid #fca5a5" : "1px solid var(--inv-border)", backgroundColor: hasRowError ? "#fef2f2" : "var(--inv-surface-raised)", color: "var(--inv-ink-900)", borderRadius: "var(--inv-r-lg)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
                          <span style={{ fontWeight: 700 }}>{positionAllocationLabel(position)}</span>
                          <span style={{ color: "var(--inv-teal-500)", fontSize: "12px" }}>{key}</span>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap", fontSize: "12px", color: "var(--inv-ink-500)", marginTop: "4px" }}>
                          <span>{positionAllocationMeta(position) || "Manual position"}</span>
                          <span>MV {currentMarketValue.toFixed(2)}</span>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap", alignItems: "center", marginTop: "10px" }}>
                          <span style={{ fontSize: "12px", color: "var(--inv-ink-500)" }}>Target weight %</span>
                          <input
                            type="number"
                            className={`inv-input${hasRowError ? " inv-input-error" : ""}`}
                            min="0"
                            step="0.01"
                            value={targetWeights[key] || ""}
                            onChange={(event) => updateTargetWeight(position, event.target.value)}
                            disabled={isSubmitting || formData.strategy !== "CUSTOM_TARGET"}
                            style={{ width: "140px", margin: 0 }}
                          />
                        </div>
                        {formData.strategy === "CUSTOM_TARGET" && (
                          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "8px", marginTop: "10px", fontSize: "12px" }}>
                            <div><span style={{ color: "var(--inv-ink-500)" }}>Effective Weight</span><div>{(effectiveWeight * 100).toFixed(2)}%</div></div>
                            <div><span style={{ color: "var(--inv-ink-500)" }}>Projected Allocate</span><div>{projectedAllocation.toFixed(2)}</div></div>
                            <div><span style={{ color: "var(--inv-ink-500)" }}>Projected Units</span><div>{projectedUnits.toFixed(4)}</div></div>
                            <div><span style={{ color: "var(--inv-ink-500)" }}>Projected MV</span><div>{projectedMarketValue.toFixed(2)}</div></div>
                          </div>
                        )}
                        {hasRowError && (
                          <div className="inv-error-msg" style={{ marginTop: "8px" }}>
                            {rowValidation[key]?.invalid && "Enter a valid non-negative percentage."}
                            {!rowValidation[key]?.invalid && rowValidation[key]?.exceedsMax && maxAllowedWeight != null && `Target exceeds max position weight of ${maxAllowedWeight.toFixed(2)}%.`}
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {!positionsLoading && allocationCandidates.length === 0 && <div className="inv-static-note">No asset positions found for the selected fund and allocation date.</div>}
                </div>
              </div>
            )}

            <div className="inv-form-section">
              <div className="inv-form-section-title">
                <span className="inv-form-section-title-text">Notes</span>
                <div className="inv-form-section-line" />
              </div>
              {formData.strategy === "CUSTOM_TARGET" && <div className="inv-static-note" style={{ marginBottom: "10px" }}>The grid serializes automatically to the existing backend custom target format using instrument code when available.</div>}
              {errors.customWeightsInput && <div className="inv-submit-error" style={{ marginBottom: "10px" }}>{errors.customWeightsInput}</div>}
              <div className="inv-field">
                <label className="inv-label">Notes</label>
                <textarea className="inv-textarea" name="notes" value={formData.notes} onChange={handleChange} rows={3} disabled={isSubmitting} />
              </div>
            </div>

            {errors.submit && <div className="inv-submit-error">{errors.submit}</div>}
          </div>

          <div className="inv-modal-footer">
            <button type="button" className="inv-btn-cancel" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
            <button type="button" className="inv-btn-submit" onClick={handlePreview} disabled={isSubmitting || (formData.strategy === "CUSTOM_TARGET" && (hasInvalidTargetValue || hasMaxWeightBreach || isTotalOverAllocated))}>
              <span className="inv-btn-submit-accent">+</span>
              {isSubmitting ? "Previewing..." : "Generate Preview"}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}

function PreviewModal({ batch, funds, onApply, onClose }: { batch: AllocationBatchDetail; funds: Array<{ id: number; baseCurrency?: { currencyCode?: string } | null }>; onApply: (id: number) => Promise<void>; onClose: () => void }) {
  const [isApplying, setIsApplying] = useState(false);
  const formatCurrency = (amount: number, currencyCode = "USD") => {
    try {
      return new Intl.NumberFormat("en-US", { style: "currency", currency: currencyCode, minimumFractionDigits: 2 }).format(amount || 0);
    } catch {
      return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 }).format(amount || 0);
    }
  };
  const formatPercent = (value: number) => `${Number(value || 0).toFixed(2)}%`;
  const currencyCode = funds.find((fund) => fund.id === batch.fundId)?.baseCurrency?.currencyCode || "USD";
  const currentTotalMarketValue = batch.items.reduce((sum, item) => sum + Number(item.currentMarketValue || 0), 0);
  const projectedTotalMarketValue = batch.items.reduce((sum, item) => sum + Number(item.projectedMarketValue || 0), 0);
  const allocationImpactRows = [...batch.items]
    .map((item) => {
      const currentWeight = currentTotalMarketValue > 0 ? (Number(item.currentMarketValue || 0) / currentTotalMarketValue) * 100 : 0;
      const projectedWeight = projectedTotalMarketValue > 0 ? (Number(item.projectedMarketValue || 0) / projectedTotalMarketValue) * 100 : 0;
      return {
        key: `${item.id}-${item.sortOrder}`,
        label: allocationItemLabel(item),
        meta: allocationItemMeta(item),
        currentWeight,
        projectedWeight,
        deltaWeight: projectedWeight - currentWeight,
        currentMarketValue: Number(item.currentMarketValue || 0),
        projectedMarketValue: Number(item.projectedMarketValue || 0),
      };
    })
    .sort((left, right) => Math.abs(right.deltaWeight) - Math.abs(left.deltaWeight));
  const topImpactRows = allocationImpactRows.slice(0, 5);
  const topCurrentWeight = allocationImpactRows.reduce((max, row) => Math.max(max, row.currentWeight), 0);
  const topProjectedWeight = allocationImpactRows.reduce((max, row) => Math.max(max, row.projectedWeight), 0);

  const impactColumns: Column<(typeof topImpactRows)[number]>[] = [
    {
      key: "label",
      label: "Position",
      sortable: true,
      render: (_value, row) => (
        <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
          <strong>{row.label}</strong>
          {row.meta ? <span style={{ fontSize: 12, color: "var(--inv-ink-500)" }}>{row.meta}</span> : null}
        </div>
      ),
    },
    {
      key: "currentWeight",
      label: "Before Weight",
      sortable: true,
      align: "right",
      render: (value) => formatPercent(Number(value || 0)),
    },
    {
      key: "projectedWeight",
      label: "After Weight",
      sortable: true,
      align: "right",
      render: (value) => formatPercent(Number(value || 0)),
    },
    {
      key: "deltaWeight",
      label: "Delta",
      sortable: true,
      align: "center",
      render: (value) => {
        const numericValue = Number(value || 0);
        return (
          <span className={`inv-impact-delta ${numericValue >= 0 ? "inv-impact-delta-positive" : "inv-impact-delta-negative"}`}>
            {formatSignedPercent(numericValue)}
          </span>
        );
      },
    },
    {
      key: "projectedMarketValue",
      label: "Projected MV",
      sortable: true,
      align: "right",
      render: (value) => formatCurrency(Number(value || 0), currencyCode),
    },
  ];

  const itemColumns: Column<AllocationBatchDetail["items"][number]>[] = [
    {
      key: "positionName",
      label: "Position",
      sortable: true,
      render: (_value, row) => (
        <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
          <strong>{allocationItemLabel(row)}</strong>
          {allocationItemMeta(row) ? <span style={{ fontSize: 12, color: "var(--inv-ink-500)" }}>{allocationItemMeta(row)}</span> : null}
        </div>
      ),
    },
    { key: "positionType", label: "Type", sortable: true },
    {
      key: "targetWeightPct",
      label: "Target Weight",
      sortable: true,
      align: "right",
      render: (value) => formatPercent(Number(value || 0)),
    },
    {
      key: "allocatedAmount",
      label: "Allocated Amount",
      sortable: true,
      align: "right",
      render: (value) => formatCurrency(Number(value || 0), currencyCode),
    },
    {
      key: "priceUsed",
      label: "Price",
      sortable: true,
      align: "right",
      render: (value) => formatCurrency(Number(value || 0), currencyCode),
    },
    {
      key: "unitsAllocated",
      label: "Units",
      sortable: true,
      align: "right",
      render: (value) => Number(value || 0).toFixed(4),
    },
    {
      key: "currentMarketValue",
      label: "Current MV",
      sortable: true,
      align: "right",
      render: (value) => formatCurrency(Number(value || 0), currencyCode),
    },
    {
      key: "projectedMarketValue",
      label: "Projected MV",
      sortable: true,
      align: "right",
      render: (value) => formatCurrency(Number(value || 0), currencyCode),
    },
  ];

  const handleApply = async () => {
    setIsApplying(true);
    try {
      await onApply(batch.id);
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <section className="inv-modal-backdrop" style={{ zIndex: 1200 }} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="inv-modal" style={{ maxWidth: 1180 }} onClick={(event) => event.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div className="inv-modal-icon">
              <HiOutlinePresentationChartLine />
            </div>
            <div>
              <div className="inv-modal-title">Allocation Preview</div>
              <div className="inv-modal-subtitle">{batch.fundName || "-"} | {batch.allocationDate} | {strategyLabel(batch.strategy)}</div>
            </div>
          </div>
          <button className="inv-modal-close" onClick={onClose}>×</button>
        </div>

        <div className="inv-modal-body">
          <div className="inv-summary-grid">
            <div className="inv-summary-card">
              <span className="inv-summary-label">Status</span>
              <span className="inv-summary-value"><Badge variant={batch.status === "APPLIED" ? "success" : "warning"}>{batch.status}</Badge></span>
              <span className="inv-summary-meta">Execution state of this batch</span>
            </div>
            <div className="inv-summary-card">
              <span className="inv-summary-label">Total Amount</span>
              <span className="inv-summary-value">{formatCurrency(batch.totalAmount, currencyCode)}</span>
              <span className="inv-summary-meta">Gross amount submitted for allocation</span>
            </div>
            <div className="inv-summary-card">
              <span className="inv-summary-label">Allocated</span>
              <span className="inv-summary-value">{formatCurrency(batch.amountAllocated, currencyCode)}</span>
              <span className="inv-summary-meta">Capital routed into eligible positions</span>
            </div>
            <div className="inv-summary-card">
              <span className="inv-summary-label">Unallocated</span>
              <span className="inv-summary-value">{formatCurrency(batch.amountUnallocated, currencyCode)}</span>
              <span className="inv-summary-meta">Residual amount left after constraints</span>
            </div>
            <div className="inv-summary-card">
              <span className="inv-summary-label">Top Weight Before</span>
              <span className="inv-summary-value">{formatPercent(topCurrentWeight)}</span>
              <span className="inv-summary-meta">Largest concentration in current book</span>
            </div>
            <div className="inv-summary-card">
              <span className="inv-summary-label">Top Weight After</span>
              <span className="inv-summary-value">{formatPercent(topProjectedWeight)}</span>
              <span className="inv-summary-meta">Largest concentration after rebalance</span>
            </div>
          </div>

          <div className="inv-meta-stack">
            {batch.notes ? (
              <div className="inv-static-note">
                <strong>Notes:</strong> {batch.notes}
              </div>
            ) : null}
            {batch.customWeightsInput ? (
              <div className="inv-static-note inv-code-note">
                <strong>Custom weights:</strong> {batch.customWeightsInput}
              </div>
            ) : null}
          </div>

          <div className="inv-dual-panel-grid">
            <div className="inv-surface-panel">
              <h4 className="inv-surface-panel-title">Before Allocation</h4>
              <div className="inv-surface-panel-grid">
                <div className="inv-surface-panel-grid-row">
                  <span>Portfolio Market Value</span>
                  <strong>{formatCurrency(currentTotalMarketValue, currencyCode)}</strong>
                </div>
                <div className="inv-surface-panel-grid-row">
                  <span>Largest Position</span>
                  <strong>{formatPercent(topCurrentWeight)}</strong>
                </div>
                <div className="inv-surface-panel-grid-row">
                  <span>Snapshot Time</span>
                  <strong>{batch.createdAt || "-"}</strong>
                </div>
              </div>
            </div>

            <div className="inv-surface-panel inv-surface-panel-accent">
              <h4 className="inv-surface-panel-title">After Allocation</h4>
              <div className="inv-surface-panel-grid">
                <div className="inv-surface-panel-grid-row">
                  <span>Portfolio Market Value</span>
                  <strong>{formatCurrency(projectedTotalMarketValue, currencyCode)}</strong>
                </div>
                <div className="inv-surface-panel-grid-row">
                  <span>Largest Position</span>
                  <strong>{formatPercent(topProjectedWeight)}</strong>
                </div>
                <div className="inv-surface-panel-grid-row">
                  <span>Max Position Constraint</span>
                  <strong>{batch.maxPositionWeightPct != null ? formatPercent(batch.maxPositionWeightPct) : "-"}</strong>
                </div>
              </div>
            </div>
          </div>

          <div className="inv-form-section">
            <div className="inv-form-section-title">
              <span className="inv-form-section-title-text">Concentration Changes</span>
              <div className="inv-form-section-line" />
            </div>
            {topImpactRows.length > 0 ? (
              <SharedDataTable
                data={topImpactRows}
                columns={impactColumns}
                rowKey="key"
                emptyMessage="No allocation impact rows available"
              />
            ) : (
              <div className="inv-static-note">No allocation impact rows available.</div>
            )}
          </div>

          <div className="inv-form-section">
            <div className="inv-form-section-title">
              <span className="inv-form-section-title-text">Allocation Breakdown</span>
              <div className="inv-form-section-line" />
            </div>
            <div className="inv-static-note" style={{ marginBottom: "12px" }}>
              Previewed trade sizing, projected market values, and target weights for each selected position.
            </div>
            <SharedDataTable
              data={batch.items}
              columns={itemColumns}
              rowKey="id"
              emptyMessage="No preview items found"
            />
          </div>
        </div>

        <div className="inv-modal-footer">
          <button type="button" className="inv-btn-cancel" onClick={onClose}>Close</button>
          {batch.status === "PREVIEWED" ? (
            <button type="button" className="inv-btn-submit" onClick={() => void handleApply()} disabled={isApplying}>
              <span className="inv-btn-submit-accent">
                <HiOutlineChartBarSquare style={{ width: 10, height: 10 }} />
              </span>
              {isApplying ? "Applying..." : "Apply Allocation"}
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function Button({ params }: FormProps) {
  return <button type="button" onClick={() => params.setForm(!params.form)} className="inv-btn-create"><span className="inv-btn-create-icon">+</span>New Batch</button>;
}
