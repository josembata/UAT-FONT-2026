import { useEffect, useState } from "react";
import Overlay from "../overlay";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import "../table.css";
import { RiDeleteBin5Line } from "react-icons/ri";
import { ImStatsBars } from "react-icons/im";
import { FaCalculator, FaEye } from "react-icons/fa";
import useFunds from "../../../hooks/funds/useFunds";
import useInvestmentAllocations, {
  type AllocationBatchDetail,
  type AllocationBatchSummary,
  type AllocationPreviewRequest,
  type InvestmentAllocationStrategy,
} from "../../../hooks/investment_allocation/useInvestmentAllocations";
import useFundPortfolioPositions, { type FundPortfolioPosition } from "../../../hooks/transactions/useFundPortfolioPositions";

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
      <DataTable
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

function DataTable({ batches, funds, loading, error, form, setForm, filterStatus, setFilterStatus, onDelete, onApply, onRefresh, onView }: { batches: AllocationBatchSummary[]; funds: Array<{ id: number; fundName?: string; fundCode?: string; baseCurrency?: { currencyCode?: string } | null }>; loading: boolean; error: string | null; form: boolean; setForm: (arg: boolean) => void; filterStatus: string; setFilterStatus: (val: string) => void; onDelete: (id: number) => Promise<void>; onApply: (id: number) => Promise<void>; onRefresh: () => Promise<AllocationBatchSummary[]>; onView: (batch: AllocationBatchSummary) => Promise<void> }) {
  const [sortField, setSortField] = useState<keyof AllocationBatchSummary>("allocationDate");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [searchTerm, setSearchTerm] = useState("");

  const SortIcon = ({ field }: { field: keyof AllocationBatchSummary }) => sortField !== field ? <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} /> : sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;

  const filtered = batches.filter((row) => {
    const matchesSearch = [row.fundName || "", row.strategy || "", row.status || ""].join(" ").toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterStatus === "all" || row.status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  const sorted = [...filtered].sort((a, b) => {
    const av = a[sortField];
    const bv = b[sortField];
    if (typeof av === "number" && typeof bv === "number") {
      return sortDirection === "asc" ? av - bv : bv - av;
    }
    return sortDirection === "asc" ? String(av ?? "").localeCompare(String(bv ?? "")) : String(bv ?? "").localeCompare(String(av ?? ""));
  });

  const resolveCurrencyCode = (fundId: number | null) => funds.find((fund) => fund.id === fundId)?.baseCurrency?.currencyCode || "USD";
  const formatCurrency = (amount: number, currencyCode?: string) => {
    try {
      return new Intl.NumberFormat("en-US", { style: "currency", currency: currencyCode || "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount || 0);
    } catch {
      return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount || 0);
    }
  };

  return (
    <div className="table-container">
      <div className="top-sub-container-left">
        <h2 className="heading"><span>Allocation Batches</span><span className="gradient-line"></span><span className="data-stats"><ImStatsBars style={{ fontSize: "15px" }} /><span>{filtered.length} of {batches.length} Batches</span></span></h2>
        <div className="top-sub-container-right">
          <Button params={{ form, setForm }} />
          <button className="submit-btn" onClick={() => void onRefresh()} style={{ marginLeft: "10px", backgroundColor: "#64748b" }} disabled={loading}>{loading ? "Refreshing..." : "Refresh"}</button>
          <div className="table-search"><input type="text" placeholder="Search batches..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div>
        </div>
      </div>

      <div style={{ display: "flex", gap: "10px", marginBottom: "15px", padding: "0 5px", flexWrap: "wrap" }}>
        <button onClick={() => setFilterStatus("all")} className={filterStatus === "all" ? "submit pbColor lColor1" : "submit"} style={{ padding: "6px 15px", fontSize: "13px" }}>All</button>
        <button onClick={() => setFilterStatus("PREVIEWED")} className={filterStatus === "PREVIEWED" ? "submit pbColor lColor1" : "submit"} style={{ padding: "6px 15px", fontSize: "13px" }}>Previewed</button>
        <button onClick={() => setFilterStatus("APPLIED")} className={filterStatus === "APPLIED" ? "submit pbColor lColor1" : "submit"} style={{ padding: "6px 15px", fontSize: "13px" }}>Applied</button>
      </div>

      {error && <div style={{ color: "#ef4444", marginBottom: "10px" }}>{error}</div>}

      <table className="table">
        <thead>
          <tr className="th-row">
            <th className="round-top-left-corner" onClick={() => { setSortField("fundName"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Fund <SortIcon field="fundName" /></th>
            <th onClick={() => { setSortField("allocationDate"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Date <SortIcon field="allocationDate" /></th>
            <th onClick={() => { setSortField("strategy"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Strategy <SortIcon field="strategy" /></th>
            <th onClick={() => { setSortField("status"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Status <SortIcon field="status" /></th>
            <th onClick={() => { setSortField("totalAmount"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Total <SortIcon field="totalAmount" /></th>
            <th onClick={() => { setSortField("amountAllocated"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Allocated <SortIcon field="amountAllocated" /></th>
            <th>Unallocated</th>
            <th onClick={() => { setSortField("createdAt"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Created <SortIcon field="createdAt" /></th>
            <th onClick={() => { setSortField("appliedAt"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Applied <SortIcon field="appliedAt" /></th>
            <th className="round-top-right-corner">Actions</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => (
            <tr key={row.id} className="td-row">
              <td><strong>{row.fundName || "-"}</strong></td>
              <td>{row.allocationDate}</td>
              <td>{strategyLabel(row.strategy)}</td>
              <td><span className={row.status === "APPLIED" ? "is-active" : "is-deactive"}>{row.status}</span></td>
              <td>{formatCurrency(row.totalAmount, resolveCurrencyCode(row.fundId))}</td>
              <td>{formatCurrency(row.amountAllocated, resolveCurrencyCode(row.fundId))}</td>
              <td>{formatCurrency(row.amountUnallocated, resolveCurrencyCode(row.fundId))}</td>
              <td>{formatDateTime(row.createdAt)}</td>
              <td>{formatDateTime(row.appliedAt)}</td>
              <td>
                <div className="actions-column" style={{ gap: "6px" }}>
                  <span className="action-button" title="View Details" onClick={() => void onView(row)} style={{ cursor: "pointer", color: "#3b82f6" }}><FaEye /></span>
                  {row.status === "PREVIEWED" && <button type="button" className="submit pbColor lColor1" style={{ padding: "3px 8px", width: "auto", fontSize: "11px" }} onClick={() => void onApply(row.id)}>Apply</button>}
                  <span className="action-button" title="Delete" onClick={() => void onDelete(row.id)} style={{ cursor: "pointer", color: "#ef4444" }}><RiDeleteBin5Line /></span>
                </div>
              </td>
            </tr>
          ))}
          {sorted.length === 0 && <tr><td colSpan={10} className="no-results">{loading ? "Loading..." : "No allocation batches found"}</td></tr>}
        </tbody>
      </table>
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

  return (
    <section style={params.form ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" } : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }}>
      <form className="form" onSubmit={(e) => e.preventDefault()} style={{ maxHeight: "90vh", overflowY: "auto" }}>
        <h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}><FaCalculator style={{ marginRight: "8px" }} />Create Allocation Batch</h3>

        <div className="formRow"><label className="label">Fund *</label><select className="select dbColor" name="fundId" value={formData.fundId} onChange={handleChange} disabled={isSubmitting}><option value="">Select Fund</option>{funds.map((fund) => <option key={fund.id} value={fund.id}>{fund.fundName || fund.fundCode || `Fund ${fund.id}`}</option>)}</select></div>
        {errors.fundId && <span className="error">{errors.fundId}</span>}

        <div className="formRow"><label className="label">Allocation Date *</label><input type="date" className="input dbColor" name="allocationDate" value={formData.allocationDate} onChange={handleChange} disabled={isSubmitting} /></div>
        {errors.allocationDate && <span className="error">{errors.allocationDate}</span>}

        <div className="formRow"><label className="label">Strategy *</label><select className="select dbColor" name="strategy" value={formData.strategy} onChange={handleChange} disabled={isSubmitting}>{strategies.map((strategy) => <option key={strategy.value} value={strategy.value}>{strategy.label}</option>)}</select></div>

        <div className="formRow"><label className="label">Total Amount *</label><input type="number" className="input dbColor" name="totalAmount" value={formData.totalAmount} onChange={handleChange} min="0" step="0.01" disabled={isSubmitting} /></div>
        {errors.totalAmount && <span className="error">{errors.totalAmount}</span>}

        <div className="formRow"><label className="label">Cash Reserve</label><input type="number" className="input dbColor" name="cashReserveAmount" value={formData.cashReserveAmount} onChange={handleChange} min="0" step="0.01" disabled={isSubmitting} /></div>

        <div className="formRow"><label className="label">Max Position Weight %</label><input type="number" className="input dbColor" name="maxPositionWeightPct" value={formData.maxPositionWeightPct} onChange={handleChange} min="0" max="100" step="0.01" disabled={isSubmitting} /></div>
        {errors.maxPositionWeightPct && <span className="error">{errors.maxPositionWeightPct}</span>}

        {formData.fundId && formData.allocationDate && (
          <div style={{ marginTop: "10px", marginBottom: "14px", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "12px", backgroundColor: "#f8fafc" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", marginBottom: "10px", flexWrap: "wrap" }}>
              <div>
                <strong style={{ color: "#0f172a" }}>Allocation universe</strong>
                <div style={{ fontSize: "12px", color: "#64748b" }}>Latest asset positions for the selected fund and date. Enter target percentages directly for custom allocations.</div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", justifyContent: "flex-end" }}>
                <span style={{ fontSize: "12px", color: "#475569" }}>{positionsLoading ? "Loading positions..." : `${allocationCandidates.length} asset positions`}</span>
                <button type="button" className="submit" style={{ width: "auto", padding: "6px 10px", fontSize: "12px" }} onClick={setEqualTargetWeights} disabled={isSubmitting || allocationCandidates.length === 0}>Equal Split</button>
                <button type="button" className="submit" style={{ width: "auto", padding: "6px 10px", fontSize: "12px", backgroundColor: "#e2e8f0", color: "#0f172a" }} onClick={clearTargetWeights} disabled={isSubmitting || Object.keys(targetWeights).length === 0}>Clear</button>
              </div>
            </div>

            {formData.strategy === "CUSTOM_TARGET" && (
              <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap", marginBottom: "10px", fontSize: "12px", color: "#475569" }}>
                <span>Total assigned: <strong style={{ color: isTotalOverAllocated ? "#dc2626" : isTotalUnderAllocated ? "#d97706" : "#16a34a" }}>{totalAssignedWeight.toFixed(2)}%</strong></span>
                <span>Remaining: <strong style={{ color: 100 - totalAssignedWeight < 0 ? "#dc2626" : "#475569" }}>{formatSignedPercent(100 - totalAssignedWeight)}</strong></span>
              </div>
            )}

            {formData.strategy === "CUSTOM_TARGET" && isTotalOverAllocated && <div style={{ fontSize: "12px", color: "#dc2626", marginBottom: "10px" }}>Assigned weights exceed 100%. Reduce one or more targets before preview.</div>}
            {formData.strategy === "CUSTOM_TARGET" && !isTotalOverAllocated && isTotalUnderAllocated && <div style={{ fontSize: "12px", color: "#d97706", marginBottom: "10px" }}>Assigned weights are below 100%. Preview will normalize entered targets across selected positions.</div>}
            {formData.strategy === "CUSTOM_TARGET" && hasMaxWeightBreach && maxAllowedWeight != null && <div style={{ fontSize: "12px", color: "#dc2626", marginBottom: "10px" }}>One or more targets exceed the configured max position weight of {maxAllowedWeight.toFixed(2)}%.</div>}
            {formData.strategy === "CUSTOM_TARGET" && allocatableAmount > 0 && <div style={{ fontSize: "12px", color: "#475569", marginBottom: "10px" }}>Projected allocations below are based on an investable amount of <strong>{allocatableAmount.toFixed(2)}</strong> after cash reserve.</div>}

            <div style={{ display: "grid", gap: "8px" }}>
              {allocationCandidates.map((position) => {
                const key = positionAllocationKey(position);
                const effectiveWeight = normalizedPreviewWeights[key] || 0;
                const projectedAllocation = allocatableAmount > 0 ? Number((allocatableAmount * effectiveWeight).toFixed(2)) : 0;
                const projectedUnits = position.price > 0 ? projectedAllocation / position.price : 0;
                const currentMarketValue = position.marketValue != null ? position.marketValue : position.quantity * position.price;
                const projectedMarketValue = currentMarketValue + projectedAllocation;
                return (
                <div
                  key={position.id}
                  style={{ width: "100%", textAlign: "left", padding: "10px 12px", border: rowValidation[key]?.invalid || rowValidation[key]?.exceedsMax ? "1px solid #fca5a5" : "1px solid #cbd5e1", backgroundColor: rowValidation[key]?.invalid || rowValidation[key]?.exceedsMax ? "#fef2f2" : "#fff", color: "#0f172a", borderRadius: "8px" }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
                    <span>{positionAllocationLabel(position)}</span>
                    <span style={{ color: "#2563eb", fontSize: "12px" }}>{key}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap", fontSize: "12px", color: "#64748b", marginTop: "4px" }}>
                    <span>{positionAllocationMeta(position) || "Manual position"}</span>
                    <span>MV {currentMarketValue.toFixed(2)}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap", alignItems: "center", marginTop: "8px" }}>
                    <span style={{ fontSize: "12px", color: "#64748b" }}>Target weight %</span>
                    <input
                      type="number"
                      className="input dbColor"
                      min="0"
                      step="0.01"
                      value={targetWeights[key] || ""}
                      onChange={(event) => updateTargetWeight(position, event.target.value)}
                      disabled={isSubmitting || formData.strategy !== "CUSTOM_TARGET"}
                      style={{ width: "140px", margin: 0, borderColor: rowValidation[key]?.invalid || rowValidation[key]?.exceedsMax ? "#dc2626" : undefined }}
                    />
                  </div>
                  {formData.strategy === "CUSTOM_TARGET" && (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "8px", marginTop: "8px", fontSize: "12px" }}>
                      <div><span style={{ color: "#64748b" }}>Effective Weight</span><div style={{ color: "#0f172a" }}>{(effectiveWeight * 100).toFixed(2)}%</div></div>
                      <div><span style={{ color: "#64748b" }}>Projected Allocate</span><div style={{ color: "#0f172a" }}>{projectedAllocation.toFixed(2)}</div></div>
                      <div><span style={{ color: "#64748b" }}>Projected Units</span><div style={{ color: "#0f172a" }}>{projectedUnits.toFixed(4)}</div></div>
                      <div><span style={{ color: "#64748b" }}>Projected MV</span><div style={{ color: "#0f172a" }}>{projectedMarketValue.toFixed(2)}</div></div>
                    </div>
                  )}
                  {(rowValidation[key]?.invalid || rowValidation[key]?.exceedsMax) && (
                    <div style={{ fontSize: "12px", color: "#dc2626", marginTop: "6px" }}>
                      {rowValidation[key]?.invalid && "Enter a valid non-negative percentage."}
                      {!rowValidation[key]?.invalid && rowValidation[key]?.exceedsMax && maxAllowedWeight != null && `Target exceeds max position weight of ${maxAllowedWeight.toFixed(2)}%.`}
                    </div>
                  )}
                </div>
              );})}
              {!positionsLoading && allocationCandidates.length === 0 && <div style={{ fontSize: "12px", color: "#64748b" }}>No asset positions found for the selected fund and allocation date.</div>}
            </div>
          </div>
        )}

        {formData.strategy === "CUSTOM_TARGET" && <span style={{ fontSize: "12px", color: "#64748b", marginTop: "-8px", display: "block" }}>The grid serializes automatically to the existing backend custom target format using instrument code when available.</span>}
        {errors.customWeightsInput && <span className="error">{errors.customWeightsInput}</span>}

        <div className="formRow"><label className="label">Notes</label><textarea className="input dbColor" name="notes" value={formData.notes} onChange={handleChange} rows={3} disabled={isSubmitting} /></div>

        {errors.submit && <span className="error">{errors.submit}</span>}

        <div className="formRowSubmit" style={{ gap: "10px" }}>
          <button type="button" className="submit pbColor lColor1" onClick={handlePreview} disabled={isSubmitting || (formData.strategy === "CUSTOM_TARGET" && (hasInvalidTargetValue || hasMaxWeightBreach || isTotalOverAllocated))}>{isSubmitting ? "Previewing..." : "Generate Preview"}</button>
          <button type="button" className="submit lColor1 cancel-button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
        </div>
      </form>
      <div onClick={() => params.setForm(false)}><Overlay /></div>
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

  const handleApply = async () => {
    setIsApplying(true);
    try {
      await onApply(batch.id);
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <section style={{ position: "fixed", top: 0, left: 0, width: "100vw", height: "100vh", backgroundColor: "rgba(0,0,0,0.5)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 1000 }}>
      <div style={{ backgroundColor: "white", borderRadius: "12px", width: "min(1100px, 95vw)", maxHeight: "90vh", overflowY: "auto", padding: "24px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <div>
            <h3 style={{ margin: 0, color: "#0f172a" }}>Allocation Preview</h3>
            <p style={{ margin: "6px 0 0", color: "#64748b" }}>{batch.fundName || "-"} | {batch.allocationDate} | {strategyLabel(batch.strategy)}</p>
          </div>
          <button type="button" className="submit lColor1 cancel-button" onClick={onClose}>Close</button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px", marginBottom: "20px" }}>
          <div><strong>Total Amount</strong><div>{formatCurrency(batch.totalAmount, currencyCode)}</div></div>
          <div><strong>Cash Reserve</strong><div>{formatCurrency(batch.cashReserveAmount, currencyCode)}</div></div>
          <div><strong>Allocated</strong><div>{formatCurrency(batch.amountAllocated, currencyCode)}</div></div>
          <div><strong>Unallocated</strong><div>{formatCurrency(batch.amountUnallocated, currencyCode)}</div></div>
          <div><strong>Current Portfolio MV</strong><div>{formatCurrency(currentTotalMarketValue, currencyCode)}</div></div>
          <div><strong>Projected Portfolio MV</strong><div>{formatCurrency(projectedTotalMarketValue, currencyCode)}</div></div>
          <div><strong>Top Weight Before</strong><div>{formatPercent(topCurrentWeight)}</div></div>
          <div><strong>Top Weight After</strong><div>{formatPercent(topProjectedWeight)}</div></div>
          <div><strong>Status</strong><div>{batch.status}</div></div>
          <div><strong>Max Weight</strong><div>{batch.maxPositionWeightPct != null ? formatPercent(batch.maxPositionWeightPct) : "-"}</div></div>
          <div><strong>Created At</strong><div>{batch.createdAt || "-"}</div></div>
          <div><strong>Applied At</strong><div>{batch.appliedAt || "-"}</div></div>
        </div>

        {batch.notes && <div style={{ marginBottom: "16px" }}><strong>Notes</strong><div>{batch.notes}</div></div>}
        {batch.customWeightsInput && <div style={{ marginBottom: "16px" }}><strong>Custom Weights</strong><div>{batch.customWeightsInput}</div></div>}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px", marginBottom: "20px" }}>
          <div style={{ border: "1px solid #e2e8f0", borderRadius: "10px", padding: "14px", backgroundColor: "#f8fafc" }}>
            <div style={{ fontWeight: 700, color: "#0f172a", marginBottom: "10px" }}>Before Allocation</div>
            <div style={{ display: "grid", gap: "8px", fontSize: "13px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}><span style={{ color: "#64748b" }}>Portfolio MV</span><strong>{formatCurrency(currentTotalMarketValue, currencyCode)}</strong></div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}><span style={{ color: "#64748b" }}>Largest Position</span><strong>{formatPercent(topCurrentWeight)}</strong></div>
            </div>
          </div>
          <div style={{ border: "1px solid #dbeafe", borderRadius: "10px", padding: "14px", backgroundColor: "#eff6ff" }}>
            <div style={{ fontWeight: 700, color: "#0f172a", marginBottom: "10px" }}>After Allocation</div>
            <div style={{ display: "grid", gap: "8px", fontSize: "13px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}><span style={{ color: "#64748b" }}>Portfolio MV</span><strong>{formatCurrency(projectedTotalMarketValue, currencyCode)}</strong></div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}><span style={{ color: "#64748b" }}>Largest Position</span><strong>{formatPercent(topProjectedWeight)}</strong></div>
            </div>
          </div>
        </div>

        <div style={{ marginBottom: "20px" }}>
          <h4 style={{ margin: "0 0 10px", color: "#0f172a" }}>Concentration Changes</h4>
          <div style={{ display: "grid", gap: "8px" }}>
            {topImpactRows.map((row) => (
              <div key={row.key} style={{ border: "1px solid #e2e8f0", borderRadius: "10px", padding: "12px", backgroundColor: "#fff" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
                  <div>
                    <div style={{ color: "#0f172a", fontWeight: 600 }}>{row.label}</div>
                    {row.meta && <div style={{ color: "#64748b", fontSize: "12px" }}>{row.meta}</div>}
                  </div>
                  <div style={{ color: row.deltaWeight >= 0 ? "#2563eb" : "#dc2626", fontWeight: 600 }}>{formatSignedPercent(row.deltaWeight)}</div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "8px", marginTop: "8px", fontSize: "12px" }}>
                  <div><span style={{ color: "#64748b" }}>Before Weight</span><div>{formatPercent(row.currentWeight)}</div></div>
                  <div><span style={{ color: "#64748b" }}>After Weight</span><div>{formatPercent(row.projectedWeight)}</div></div>
                  <div><span style={{ color: "#64748b" }}>Before MV</span><div>{formatCurrency(row.currentMarketValue, currencyCode)}</div></div>
                  <div><span style={{ color: "#64748b" }}>After MV</span><div>{formatCurrency(row.projectedMarketValue, currencyCode)}</div></div>
                </div>
              </div>
            ))}
            {topImpactRows.length === 0 && <div style={{ color: "#64748b", fontSize: "13px" }}>No allocation impact rows available.</div>}
          </div>
        </div>

        <table className="table">
          <thead>
            <tr className="th-row">
              <th className="round-top-left-corner">#</th>
              <th>Position</th>
              <th>Instrument</th>
              <th>Type</th>
              <th>Target Weight</th>
              <th>Allocated Amount</th>
              <th>Price</th>
              <th>Units</th>
              <th>Current MV</th>
              <th className="round-top-right-corner">Projected MV</th>
            </tr>
          </thead>
          <tbody>
            {batch.items.map((item) => (
              <tr key={`${item.id}-${item.sortOrder}`} className="td-row">
                <td>{item.sortOrder}</td>
                <td>
                  <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                    <span>{allocationItemLabel(item)}</span>
                    {allocationItemMeta(item) && <small style={{ color: "#64748b" }}>{allocationItemMeta(item)}</small>}
                  </div>
                </td>
                <td>{item.assetClass || item.instrumentCode || "-"}</td>
                <td>{item.positionType}</td>
                <td>{formatPercent(item.targetWeightPct)}</td>
                <td>{formatCurrency(item.allocatedAmount, currencyCode)}</td>
                <td>{formatCurrency(item.priceUsed, currencyCode)}</td>
                <td>{Number(item.unitsAllocated || 0).toFixed(4)}</td>
                <td>{formatCurrency(item.currentMarketValue, currencyCode)}</td>
                <td>{formatCurrency(item.projectedMarketValue, currencyCode)}</td>
              </tr>
            ))}
            {batch.items.length === 0 && <tr><td colSpan={10} className="no-results">No preview items found</td></tr>}
          </tbody>
        </table>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px", marginTop: "20px" }}>
          {batch.status === "PREVIEWED" && <button type="button" className="submit pbColor lColor1" onClick={() => void handleApply()} disabled={isApplying}>{isApplying ? "Applying..." : "Apply Allocation"}</button>}
        </div>
      </div>
    </section>
  );
}

function Button({ params }: FormProps) {
  return <button type="button" onClick={() => params.setForm(!params.form)} className="submit-btn">New Batch</button>;
}

const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, transition: "all 0.3s ease-out" };
