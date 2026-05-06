import { useEffect, useMemo, useState } from "react";
import { FaPlus } from "react-icons/fa6";
import { FaEye } from "react-icons/fa";
import { ImStatsBars } from "react-icons/im";
import useFunds from "../../../hooks/funds/useFunds";
import useInvestmentInstruments, { type InvestmentInstrument } from "../../../hooks/transactions/useInvestmentInstruments";
import useFundPortfolioPositions, {
  type FundPortfolioPosition,
  type FundPortfolioPositionType,
  type SaveFundPortfolioPositionDTO,
} from "../../../hooks/transactions/useFundPortfolioPositions";
import { DataTable, Badge, type Column } from "../DataTable";
import { FormField as F } from "../shared/FormField";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

interface FormProps {
  params: { form: boolean; setForm: (arg: boolean) => void };
}

interface PositionFormState {
  id?: number;
  fundId: string;
  instrumentId: string;
  positionType: FundPortfolioPositionType;
  positionName: string;
  valuationDate: string;
  quantity: string;
  price: string;
  notes: string;
}

const defaultFormState: PositionFormState = {
  fundId: "",
  instrumentId: "",
  positionType: "ASSET",
  positionName: "",
  valuationDate: new Date().toISOString().slice(0, 10),
  quantity: "",
  price: "",
  notes: "",
};

export default function FundPortfolio() {
  const { funds, fetchFunds } = useFunds();
  const { instruments, fetchInstruments } = useInvestmentInstruments();
  const { positions, loading, error, fetchPositions, getPosition, savePosition, deletePosition } = useFundPortfolioPositions();
  const formRoute = useRouteDrivenForm();
  const [filterFundId, setFilterFundId] = useState("all");
  const [filterDate, setFilterDate] = useState("");
  const [editingPosition, setEditingPosition] = useState<FundPortfolioPosition | null>(null);
  const [selectedPosition, setSelectedPosition] = useState<FundPortfolioPosition | null>(null);

  const refreshPositions = async (fundId = filterFundId, asOfDate = filterDate) => {
    await fetchPositions({
      fundId: fundId !== "all" ? Number(fundId) : undefined,
      asOfDate: asOfDate || undefined,
    });
  };

  useEffect(() => {
    void Promise.allSettled([fetchFunds(), fetchInstruments(), refreshPositions("all", "")]);
  }, []);

  useEffect(() => {
    if (!formRoute.editId) return;
    const matchedPosition = positions.find((item) => String(item.id) === formRoute.editId);
    if (matchedPosition) setEditingPosition(matchedPosition);
  }, [formRoute.editId, positions]);

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete this portfolio position?")) return;
    await deletePosition(id);
    await refreshPositions();
  };

  const handleSave = async (payload: SaveFundPortfolioPositionDTO) => {
    const saved = await savePosition(payload);
    await refreshPositions(payload.fund?.id ? String(payload.fund.id) : filterFundId, payload.valuationDate || filterDate);
    setEditingPosition(null);
    return saved;
  };

  const handleEdit = (position: FundPortfolioPosition) => {
    setEditingPosition(position);
    formRoute.openEdit(position.id);
  };

  const handleOpenCreate = () => {
    setEditingPosition(null);
    formRoute.openCreate();
  };

  return (
    <div style={{ position: "relative" }}>
      <PortfolioTable
        params={{
          rows: positions,
          funds,
          loading,
          error,
          form: formRoute.isOpen,
          setForm: handleOpenCreate,
          filterFundId,
          setFilterFundId,
          filterDate,
          setFilterDate,
          onRefresh: refreshPositions,
          onDelete: handleDelete,
          onEdit: handleEdit,
          onView: async (id: number) => {
            const detail = await getPosition(id);
            setSelectedPosition(detail);
          },
        }}
      />
      <PortfolioForm
        params={{ form: formRoute.isOpen, setForm: (isOpen) => { formRoute.setOpen(isOpen); if (!isOpen) setEditingPosition(null); } }}
        funds={funds}
        instruments={instruments}
        onSave={handleSave}
        editingPosition={editingPosition}
        clearEditing={() => setEditingPosition(null)}
      />
      {selectedPosition && <PositionDetailModal position={selectedPosition} onClose={() => setSelectedPosition(null)} />}
    </div>
  );
}

function PortfolioTable({
  params,
}: {
  params: {
    rows: FundPortfolioPosition[];
    funds: Array<{ id: number; fundName: string; fundCode: string; baseCurrency?: { currencyCode?: string } | null }>;
    loading: boolean;
    error: string | null;
    form: boolean;
    setForm: () => void;
    filterFundId: string;
    setFilterFundId: (value: string) => void;
    filterDate: string;
    setFilterDate: (value: string) => void;
    onRefresh: (fundId?: string, asOfDate?: string) => Promise<void>;
    onDelete: (id: number) => Promise<void>;
    onEdit: (position: FundPortfolioPosition) => void;
    onView: (id: number) => Promise<void>;
  };
}) {
  const [searchTerm, setSearchTerm] = useState("");

  const filteredRows = useMemo(() => {
    return params.rows.filter((row) => {
      const matchesFund = params.filterFundId === "all" || String(row.fund?.id) === params.filterFundId;
      const matchesDate = !params.filterDate || row.valuationDate <= params.filterDate;
      const haystack = [row.positionName, row.positionType, row.fund?.fundName || "", row.fund?.fundCode || "", row.notes || ""].join(" ").toLowerCase();
      const instrumentMatches = [row.instrument?.instrumentCode || "", row.instrument?.instrumentName || "", row.instrument?.assetClass || "", row.instrument?.issuerName || ""].join(" ").toLowerCase();
      const matchesSearch = haystack.includes(searchTerm.toLowerCase());
      return matchesFund && matchesDate && (matchesSearch || instrumentMatches.includes(searchTerm.toLowerCase()));
    });
  }, [params.rows, params.filterFundId, params.filterDate, searchTerm]);


  const totalAssets = filteredRows.filter((row) => row.positionType === "ASSET").reduce((sum, row) => sum + getMarketValue(row), 0);
  const totalLiabilities = filteredRows.filter((row) => row.positionType === "LIABILITY").reduce((sum, row) => sum + getMarketValue(row), 0);
  const netAssetValue = totalAssets - totalLiabilities;
  const settledCashTotal = filteredRows
    .filter((row) => normalizePositionName(row.positionName) === "CASH - TRADE SETTLEMENT")
    .reduce((sum, row) => sum + signedMarketValue(row), 0);
  const unsettledCashInTotal = filteredRows
    .filter((row) => normalizePositionName(row.positionName) === "CASH - UNSETTLED TRADE RECEIVABLE")
    .reduce((sum, row) => sum + getMarketValue(row), 0);
  const unsettledCashOutTotal = filteredRows
    .filter((row) => normalizePositionName(row.positionName) === "CASH - UNSETTLED TRADE PAYABLE")
    .reduce((sum, row) => sum + getMarketValue(row), 0);
  const currencyCode = params.filterFundId !== "all"
    ? params.funds.find((fund) => String(fund.id) === params.filterFundId)?.baseCurrency?.currencyCode || "USD"
    : "USD";
  const isMixedCurrencySummary = params.filterFundId === "all";

  const formatSummaryAmount = (value: number) => {
    if (isMixedCurrencySummary) {
      return `${formatNumber(value, 2)} (Mixed Currency)`;
    }
    return formatCurrency(value, 2, currencyCode);
  };

  const runRefresh = async () => {
    await params.onRefresh(params.filterFundId, params.filterDate);
  };

  const portfolioColumns: Column<FundPortfolioPosition>[] = [
    {
      key: "valuationDate",
      label: "Valuation Date",
      sortable: true,
      width: "120px",
      render: (v) => <span style={{ fontFamily: "monospace", fontSize: 13 }}>{v}</span>,
    },
    {
      key: "fund",
      label: "Fund",
      sortable: true,
      render: (v: any) => v?.fundName || v?.fundCode || `Fund ${v?.id}`,
    },
    {
      key: "positionType",
      label: "Type",
      sortable: true,
      width: "100px",
      render: (v) => {
        const variant = v === "ASSET" ? "success" : "danger";
        return <Badge variant={variant}>{v}</Badge>;
      },
    },
    {
      key: "positionName",
      label: "Position",
      sortable: true,
      render: (v, row) => (
        <div>
          <div style={{ fontWeight: 500, color: "var(--inv-ink-900)" }}>{v}</div>
          {row.instrument?.instrumentCode && (
            <div style={{ fontSize: 11, color: "var(--inv-ink-400)", marginTop: 2 }}>
              {row.instrument.instrumentCode} | {row.instrument.assetClass || "Manual"}
            </div>
          )}
          {!row.instrument?.instrumentCode && isTradeCashPosition(v) && (
            <div style={{ fontSize: 11, color: "var(--inv-ink-400)", marginTop: 2 }}>
              {describePortfolioCash(v).badge} | {describePortfolioCash(v).subtitle}
            </div>
          )}
        </div>
      ),
    },
    {
      key: "quantity",
      label: "Quantity",
      sortable: true,
      render: (v) => <span style={{ fontFamily: "monospace", textAlign: "right", display: "block" }}>{formatNumber(v, 4)}</span>,
    },
    {
      key: "price",
      label: "Price",
      sortable: true,
      render: (v, row) => {
        const currencyCode = row.fund?.baseCurrency?.currencyCode || "USD";
        return <span style={{ fontFamily: "monospace", textAlign: "right", display: "block" }}>{formatCurrency(v, 4, currencyCode)}</span>;
      },
    },
    {
      key: "marketValue",
      label: "Market Value",
      sortable: true,
      render: (_v, row) => {
        const currencyCode = row.fund?.baseCurrency?.currencyCode || "USD";
        const marketValue = getMarketValue(row);
        return <strong style={{ fontFamily: "monospace", textAlign: "right", display: "block" }}>{formatCurrency(marketValue, 2, currencyCode)}</strong>;
      },
    },
    {
      key: "notes",
      label: "Notes",
      render: (_v, row) => row.notes || "-",
    },
  ];

  return (
    <div className="table-container inv-route-form-hidden">
      <div className="inv-toolbar">
        <div className="inv-toolbar-left">
          <div className="inv-toolbar-title">Fund Portfolio</div>
          <div className="inv-toolbar-sub">Position management and valuation tracking</div>
        </div>
        <div className="inv-toolbar-right">
          <div className="inv-stats-pill">
            <ImStatsBars style={{ width: 13, height: 13 }} />
            <span>{filteredRows.length} / {params.rows.length}</span>
          </div>
          <div className="inv-search-wrap">
            <input
              className="inv-search"
              placeholder="Search positions…"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>
          <button className="inv-btn-create" onClick={params.setForm}>
            <span className="inv-btn-create-icon">+</span>
            New Position
          </button>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "15px", marginBottom: "20px", padding: "0 5px" }}>
        <SummaryCard label="Total Assets" value={formatSummaryAmount(totalAssets)} color="#16a34a" />
        <SummaryCard label="Total Liabilities" value={formatSummaryAmount(totalLiabilities)} color="#dc2626" />
        <SummaryCard label="Net Position" value={formatSummaryAmount(netAssetValue)} color={netAssetValue >= 0 ? "#2563eb" : "#dc2626"} />
        <SummaryCard label="Positions" value={String(filteredRows.length)} color="#7c3aed" />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "15px", marginBottom: "20px", padding: "0 5px" }}>
        <SummaryCard label="Settled Cash" value={formatSummaryAmount(settledCashTotal)} color={settledCashTotal >= 0 ? "#0f766e" : "#b91c1c"} />
        <SummaryCard label="Unsettled Cash In" value={formatSummaryAmount(unsettledCashInTotal)} color="#0284c7" />
        <SummaryCard label="Unsettled Cash Out" value={formatSummaryAmount(unsettledCashOutTotal)} color="#ea580c" />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px", marginBottom: "18px" }}>
        <div>
          <label className="label">Fund</label>
          <select className="select dbColor" value={params.filterFundId} onChange={(event) => params.setFilterFundId(event.target.value)}>
            <option value="all">All Funds</option>
            {params.funds.map((fund) => <option key={fund.id} value={fund.id}>{fund.fundName || fund.fundCode}</option>)}
          </select>
        </div>
        <div>
          <label className="label">As Of Date</label>
          <input type="date" className="input dbColor" value={params.filterDate} onChange={(event) => params.setFilterDate(event.target.value)} />
        </div>
        <div style={{ display: "flex", alignItems: "end" }}>
          <button type="button" className="submit pbColor lColor1" onClick={() => void runRefresh()} disabled={params.loading}>Apply Filters</button>
        </div>
      </div>
      <DataTable
        data={filteredRows}
        columns={portfolioColumns}
        rowKey="id"
        loading={params.loading}
        onView={(row) => void params.onView(row.id)}
        onEdit={params.onEdit}
        onDelete={(row) => void params.onDelete(row.id)}
        emptyMessage="No portfolio positions found"
      />
    </div>
  );
}

function PositionDetailModal({ position, onClose }: { position: FundPortfolioPosition; onClose: () => void }) {
  const currencyCode = position.fund?.baseCurrency?.currencyCode || "USD";
  return (
    <div className="inv-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="inv-modal" onClick={(e) => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div className="inv-modal-icon"><FaEye /></div>
            <div>
              <div className="inv-modal-title">Portfolio Position Details</div>
              <div className="inv-modal-subtitle">{position.fund?.fundName || position.fund?.fundCode || "-"} | {position.valuationDate}</div>
            </div>
          </div>
          <button className="inv-modal-close" type="button" onClick={onClose}>×</button>
        </div>

        <div className="inv-modal-body">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }}>
          <DetailCard label="Position Type" value={position.positionType} />
          <DetailCard label="Position Name" value={position.positionName} />
          <DetailCard label="Cash Category" value={isTradeCashPosition(position.positionName) ? describePortfolioCash(position.positionName).badge : "Standard Position"} />
          <DetailCard label="Instrument Code" value={position.instrument?.instrumentCode || "-"} />
          <DetailCard label="Asset Class" value={position.instrument?.assetClass || "-"} />
          <DetailCard label="Issuer" value={position.instrument?.issuerName || "-"} />
          <DetailCard label="Maturity Date" value={position.instrument?.maturityDate || "-"} />
          <DetailCard label="Quantity" value={formatNumber(position.quantity, 4)} />
          <DetailCard label="Price" value={formatCurrency(position.price, 4, currencyCode)} />
          <DetailCard label="Market Value" value={formatCurrency(getMarketValue(position), 2, currencyCode)} />
          <DetailCard label="Created At" value={formatDateTime(position.createdAt)} />
          <DetailCard label="Notes" value={position.notes?.trim() ? position.notes : "-"} />
        </div>
        </div>
        <div className="inv-modal-footer">
          <button type="button" className="inv-btn-cancel" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

function DetailCard({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ backgroundColor: "#f8fafc", padding: "14px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
      <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "6px" }}>{label}</div>
      <div style={{ fontSize: "16px", fontWeight: 700, color: "#0f172a" }}>{value}</div>
    </div>
  );
}

function PortfolioForm({
  params,
  funds,
  instruments,
  onSave,
  editingPosition,
  clearEditing,
}: FormProps & {
  funds: Array<{ id: number; fundName: string; fundCode: string; baseCurrency?: { currencyCode?: string } | null }>;
  instruments: InvestmentInstrument[];
  onSave: (data: SaveFundPortfolioPositionDTO) => Promise<FundPortfolioPosition>;
  editingPosition: FundPortfolioPosition | null;
  clearEditing: () => void;
}) {
  const [formData, setFormData] = useState<PositionFormState>(defaultFormState);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editingPosition) {
      setFormData({
        id: editingPosition.id,
        fundId: String(editingPosition.fund?.id ?? ""),
        instrumentId: editingPosition.instrument?.id == null ? "" : String(editingPosition.instrument.id),
        positionType: editingPosition.positionType,
        positionName: editingPosition.positionName,
        valuationDate: editingPosition.valuationDate,
        quantity: String(editingPosition.quantity ?? ""),
        price: String(editingPosition.price ?? ""),
        notes: editingPosition.notes || "",
      });
      return;
    }
    setFormData(defaultFormState);
  }, [editingPosition, params.form]);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;
    setFormData((prev) => {
      const next = { ...prev, [name]: value };
      if (name === "instrumentId") {
        const selectedInstrument = instruments.find((instrument) => String(instrument.id) === value);
        if (selectedInstrument) {
          next.positionName = selectedInstrument.instrumentName;
        }
      }
      if (name === "positionType" && value === "LIABILITY") {
        next.instrumentId = "";
      }
      return next;
    });
  };

  const closeForm = () => {
    params.setForm(false);
    clearEditing();
    setErrors({});
  };

  const handleSubmit = async () => {
    const validationErrors: Record<string, string> = {};
    if (!formData.fundId) validationErrors.fundId = "Fund is required";
    if (formData.positionType === "ASSET" && !formData.instrumentId && !formData.positionName.trim()) validationErrors.positionName = "Position name or instrument is required";
    if (!formData.positionName.trim()) validationErrors.positionName = "Position name is required";
    if (!formData.valuationDate) validationErrors.valuationDate = "Valuation date is required";
    if (!formData.quantity || Number(formData.quantity) <= 0) validationErrors.quantity = "Quantity must be greater than zero";
    if (!formData.price || Number(formData.price) < 0) validationErrors.price = "Price is required";

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      await onSave({
        id: formData.id,
        fund: { id: Number(formData.fundId) },
        instrument: formData.instrumentId ? { id: Number(formData.instrumentId) } : undefined,
        positionType: formData.positionType,
        positionName: formData.positionName.trim(),
        valuationDate: formData.valuationDate,
        quantity: Number(formData.quantity),
        price: Number(formData.price),
        notes: formData.notes.trim() || undefined,
      });
      setFormData(defaultFormState);
      setErrors({});
      closeForm();
    } catch {
      setErrors({ submit: "Failed to save portfolio position" });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!params.form) return null;

  return (
    <div className="inv-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) closeForm(); }}>
      <div className="inv-modal" onClick={(e) => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div className="inv-modal-icon"><FaPlus /></div>
            <div>
              <div className="inv-modal-title">{editingPosition ? "Edit Portfolio Position" : "New Portfolio Position"}</div>
              <div className="inv-modal-subtitle">{editingPosition ? `Updating ${editingPosition.positionName}` : "Capture a priced position for fund valuation and control"}</div>
            </div>
          </div>
          <button className="inv-modal-close" type="button" onClick={closeForm}>×</button>
        </div>

        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title"><span className="inv-form-section-title-text">Position Details</span><div className="inv-form-section-line" /></div>
            <div className="inv-form-grid">
              <F label="Fund" req error={errors.fundId}><select className={`inv-select${errors.fundId ? " inv-input-error" : ""}`} name="fundId" value={formData.fundId} onChange={handleChange}><option value="">Select fund...</option>{funds.map((fund) => <option key={fund.id} value={fund.id}>{fund.fundName || fund.fundCode}</option>)}</select></F>
              <F label="Position Type" req><select className="inv-select" name="positionType" value={formData.positionType} onChange={handleChange}><option value="ASSET">ASSET</option><option value="LIABILITY">LIABILITY</option></select></F>
              {formData.positionType === "ASSET" && <div className="inv-form-col-span-2"><F label="Instrument Master"><select className="inv-select" name="instrumentId" value={formData.instrumentId} onChange={handleChange}><option value="">Select instrument (optional for legacy/manual rows)</option>{instruments.filter((instrument) => instrument.isActive).map((instrument) => <option key={instrument.id} value={instrument.id}>{instrument.instrumentCode} | {instrument.instrumentName} | {instrument.assetClass}</option>)}</select></F></div>}
              <div className="inv-form-col-span-2"><F label="Position Name" req error={errors.positionName}><input className={`inv-input${errors.positionName ? " inv-input-error" : ""}`} name="positionName" value={formData.positionName} onChange={handleChange} /></F></div>
              <F label="Valuation Date" req error={errors.valuationDate}><input type="date" className={`inv-input${errors.valuationDate ? " inv-input-error" : ""}`} name="valuationDate" value={formData.valuationDate} onChange={handleChange} /></F>
              <F label="Quantity" req error={errors.quantity}><input type="number" min="0" step="0.0001" className={`inv-input${errors.quantity ? " inv-input-error" : ""}`} name="quantity" value={formData.quantity} onChange={handleChange} /></F>
              <F label="Price" req error={errors.price}><input type="number" min="0" step="0.0001" className={`inv-input${errors.price ? " inv-input-error" : ""}`} name="price" value={formData.price} onChange={handleChange} /></F>
              <div className="inv-form-col-span-2"><F label="Notes"><textarea className="inv-textarea" rows={3} name="notes" value={formData.notes} onChange={handleChange} /></F></div>
            </div>
          </div>

          {errors.submit && <div className="inv-submit-error">{errors.submit}</div>}
        </div>

        <div className="inv-modal-footer">
          <button type="button" className="inv-btn-cancel" onClick={closeForm} disabled={isSubmitting}>Cancel</button>
          <button type="button" className="inv-btn-submit" onClick={() => void handleSubmit()} disabled={isSubmitting}>
            <span className="inv-btn-submit-accent">✓</span>
            {isSubmitting ? "Saving..." : editingPosition ? "Update Position" : "Save Position"}
          </button>
        </div>
      </div>
    </div>
  );
}

function SummaryCard({ label, value, color }: { label: string; value: string; color: string }) {
  return <div style={{ backgroundColor: "#f8fafc", padding: "15px", borderRadius: "8px", border: "1px solid #e2e8f0" }}><div style={{ fontSize: "12px", color: "#64748b", marginBottom: "5px" }}>{label}</div><div style={{ fontSize: "20px", fontWeight: "bold", color }}>{value}</div></div>;
}

function getMarketValue(position: FundPortfolioPosition) {
  return Number(position.marketValue ?? Number(position.quantity || 0) * Number(position.price || 0));
}

function signedMarketValue(position: FundPortfolioPosition) {
  const marketValue = getMarketValue(position);
  return position.positionType === "LIABILITY" ? marketValue * -1 : marketValue;
}

function formatCurrency(value: number | null | undefined, fractionDigits = 2, currencyCode = "USD") {
  const numericValue = Number(value || 0);
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: currencyCode, minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits }).format(numericValue);
  } catch {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits }).format(numericValue);
  }
}

function formatNumber(value: number | null | undefined, fractionDigits = 2) {
  return new Intl.NumberFormat("en-US", { minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits }).format(Number(value || 0));
}

function formatDateTime(value: string | null | undefined) {
  if (!value) return "-";
  return new Date(value).toLocaleString("en-US", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function isTradeCashPosition(positionName?: string | null) {
  const normalized = normalizePositionName(positionName);
  return normalized === "CASH - TRADE SETTLEMENT" || normalized === "CASH - UNSETTLED TRADE RECEIVABLE" || normalized === "CASH - UNSETTLED TRADE PAYABLE";
}

function describePortfolioCash(positionName?: string | null) {
  const normalized = normalizePositionName(positionName);
  if (normalized === "CASH - UNSETTLED TRADE RECEIVABLE") {
    return { badge: "Unsettled Cash In", subtitle: "Receivable from executed sell trades awaiting settlement" };
  }
  if (normalized === "CASH - UNSETTLED TRADE PAYABLE") {
    return { badge: "Unsettled Cash Out", subtitle: "Payable for executed buy trades awaiting settlement" };
  }
  if (normalized === "CASH - TRADE SETTLEMENT") {
    return { badge: "Settled Cash", subtitle: "Cash already moved through settlement" };
  }
  return { badge: "Standard Position", subtitle: "Regular portfolio line" };
}

function normalizePositionName(positionName?: string | null) {
  return (positionName || "").trim().toUpperCase();
}
