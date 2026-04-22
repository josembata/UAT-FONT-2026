import { useEffect, useMemo, useState } from "react";
import Overlay from "../overlay";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import { FaPenToSquare, FaPlus } from "react-icons/fa6";
import { FaEye } from "react-icons/fa";
import { RiDeleteBin5Line } from "react-icons/ri";
import { ImStatsBars } from "react-icons/im";
import "../table.css";
import useFunds from "../../../hooks/funds/useFunds";
import useInvestmentInstruments, { type InvestmentInstrument } from "../../../hooks/transactions/useInvestmentInstruments";
import useFundPortfolioPositions, {
  type FundPortfolioPosition,
  type FundPortfolioPositionType,
  type SaveFundPortfolioPositionDTO,
} from "../../../hooks/transactions/useFundPortfolioPositions";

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
  const [form, setForm] = useState(false);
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
    setForm(true);
  };

  const handleOpenCreate = () => {
    setEditingPosition(null);
    setForm(true);
  };

  return (
    <div style={{ position: "relative" }}>
      <PortfolioTable
        params={{
          rows: positions,
          funds,
          loading,
          error,
          form,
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
        params={{ form, setForm }}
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
  const [sortField, setSortField] = useState<keyof FundPortfolioPosition | "marketValue">("valuationDate");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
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

  const sortedRows = useMemo(() => {
    return [...filteredRows].sort((left, right) => {
      const leftValue = sortField === "marketValue" ? Number(left.marketValue ?? Number(left.quantity) * Number(left.price)) : left[sortField];
      const rightValue = sortField === "marketValue" ? Number(right.marketValue ?? Number(right.quantity) * Number(right.price)) : right[sortField];
      if (typeof leftValue === "number" && typeof rightValue === "number") {
        return sortDirection === "asc" ? leftValue - rightValue : rightValue - leftValue;
      }
      return sortDirection === "asc"
        ? String(leftValue ?? "").localeCompare(String(rightValue ?? ""))
        : String(rightValue ?? "").localeCompare(String(leftValue ?? ""));
    });
  }, [filteredRows, sortField, sortDirection]);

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

  const SortIcon = ({ field }: { field: keyof FundPortfolioPosition | "marketValue" }) => {
    if (sortField !== field) return <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} />;
    return sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;
  };

  const runRefresh = async () => {
    await params.onRefresh(params.filterFundId, params.filterDate);
  };

  return (
    <div className="table-container">
      <div className="top-sub-container-left">
        <h2 className="heading">
          <span>Fund Portfolio</span>
          <span className="gradient-line"></span>
          <span className="data-stats">
            <ImStatsBars style={{ fontSize: "15px" }} />
            <span>{filteredRows.length} of {params.rows.length} Positions</span>
          </span>
        </h2>

        <div className="top-sub-container-right" style={{ gap: "10px", flexWrap: "wrap" }}>
          <button type="button" onClick={params.setForm} className="submit-btn"><FaPlus style={{ marginRight: "8px" }} />New Position</button>
          <button className="submit-btn" onClick={() => void runRefresh()} style={{ backgroundColor: "#64748b" }} disabled={params.loading}>{params.loading ? "Refreshing..." : "Refresh"}</button>
          <div className="table-search"><input type="text" placeholder="Search positions..." value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} /></div>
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
      <table className="table">
        <thead>
          <tr className="th-row">
            <th className="round-top-left-corner" onClick={() => toggleSort("valuationDate", sortField, sortDirection, setSortField, setSortDirection)}>Valuation Date <SortIcon field="valuationDate" /></th>
            <th onClick={() => toggleSort("fund", sortField, sortDirection, setSortField, setSortDirection)}>Fund <SortIcon field="fund" /></th>
            <th onClick={() => toggleSort("positionType", sortField, sortDirection, setSortField, setSortDirection)}>Type <SortIcon field="positionType" /></th>
            <th onClick={() => toggleSort("positionName", sortField, sortDirection, setSortField, setSortDirection)}>Position <SortIcon field="positionName" /></th>
            <th style={{ textAlign: "right" }} onClick={() => toggleSort("quantity", sortField, sortDirection, setSortField, setSortDirection)}>Quantity <SortIcon field="quantity" /></th>
            <th style={{ textAlign: "right" }} onClick={() => toggleSort("price", sortField, sortDirection, setSortField, setSortDirection)}>Price <SortIcon field="price" /></th>
            <th style={{ textAlign: "right" }} onClick={() => toggleSort("marketValue", sortField, sortDirection, setSortField, setSortDirection)}>Market Value <SortIcon field="marketValue" /></th>
            <th>Notes</th>
            <th className="round-top-right-corner">Actions</th>
          </tr>
        </thead>
        <tbody>
          {sortedRows.map((row) => (
            <tr key={row.id} className="td-row">
              <td>{row.valuationDate}</td>
              <td>{row.fund?.fundName || row.fund?.fundCode || `Fund ${row.fund?.id}`}</td>
              <td><span className={row.positionType === "ASSET" ? "is-active" : "is-deactive"}>{row.positionType}</span></td>
              <td>
                <div>{row.positionName}</div>
                {row.instrument?.instrumentCode && <div style={{ fontSize: "12px", color: "#64748b" }}>{row.instrument.instrumentCode} | {row.instrument.assetClass || "Manual"}</div>}
                {!row.instrument?.instrumentCode && isTradeCashPosition(row.positionName) && <div style={{ fontSize: "12px", color: "#64748b" }}>{describePortfolioCash(row.positionName).badge} | {describePortfolioCash(row.positionName).subtitle}</div>}
              </td>
              <td style={{ textAlign: "right" }}>{formatNumber(row.quantity, 4)}</td>
              <td style={{ textAlign: "right" }}>{formatCurrency(row.price, 4, row.fund?.baseCurrency?.currencyCode || "USD")}</td>
              <td style={{ textAlign: "right" }}><strong>{formatCurrency(getMarketValue(row), 2, row.fund?.baseCurrency?.currencyCode || "USD")}</strong></td>
              <td>{row.notes || "-"}</td>
              <td>
                <div className="actions-column">
                  <span className="action-button" title="View" onClick={() => void params.onView(row.id)} style={{ cursor: "pointer", color: "#0ea5e9" }}><FaEye /></span>
                  <span className="action-button" title="Edit" onClick={() => params.onEdit(row)} style={{ cursor: "pointer", color: "#2563eb" }}><FaPenToSquare /></span>
                  <span className="action-button" title="Delete" onClick={() => void params.onDelete(row.id)} style={{ cursor: "pointer", color: "#ef4444" }}><RiDeleteBin5Line /></span>
                </div>
              </td>
            </tr>
          ))}
          {sortedRows.length === 0 && <tr><td colSpan={9} className="no-results">{params.loading ? "Loading..." : "No portfolio positions found"}</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

function PositionDetailModal({ position, onClose }: { position: FundPortfolioPosition; onClose: () => void }) {
  const currencyCode = position.fund?.baseCurrency?.currencyCode || "USD";
  return (
    <section style={{ position: "fixed", top: 0, left: 0, width: "100vw", height: "100vh", backgroundColor: "rgba(0,0,0,0.5)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 1000 }}>
      <div style={{ backgroundColor: "white", borderRadius: "12px", width: "min(760px, 95vw)", maxHeight: "90vh", overflowY: "auto", padding: "24px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <div>
            <h3 style={{ margin: 0, color: "#0f172a" }}>Portfolio Position Details</h3>
            <p style={{ margin: "6px 0 0", color: "#64748b" }}>{position.fund?.fundName || position.fund?.fundCode || "-"} | {position.valuationDate}</p>
          </div>
          <button type="button" className="submit lColor1 cancel-button" onClick={onClose}>Close</button>
        </div>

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
    </section>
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

  return (
    <section style={params.form ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", width: "100vw", height: "100vh", backgroundColor: "rgba(0,0,0,0.5)", zIndex: 1 } : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }}>
      <form className="form" onSubmit={(event) => event.preventDefault()}>
        <h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>{editingPosition ? "Edit Portfolio Position" : "New Portfolio Position"}</h3>

        <div className="formRow"><label className="label">Fund *</label><select className="select dbColor" name="fundId" value={formData.fundId} onChange={handleChange}><option value="">Select Fund</option>{funds.map((fund) => <option key={fund.id} value={fund.id}>{fund.fundName || fund.fundCode}</option>)}</select></div>
        {errors.fundId && <span className="error">{errors.fundId}</span>}

        <div className="formRow"><label className="label">Position Type *</label><select className="select dbColor" name="positionType" value={formData.positionType} onChange={handleChange}><option value="ASSET">ASSET</option><option value="LIABILITY">LIABILITY</option></select></div>

        {formData.positionType === "ASSET" && (
          <>
            <div className="formRow"><label className="label">Instrument Master</label><select className="select dbColor" name="instrumentId" value={formData.instrumentId} onChange={handleChange}><option value="">Select Instrument (optional for legacy/manual rows)</option>{instruments.filter((instrument) => instrument.isActive).map((instrument) => <option key={instrument.id} value={instrument.id}>{instrument.instrumentCode} | {instrument.instrumentName} | {instrument.assetClass}</option>)}</select></div>
            <div style={{ width: "100%", display: "flex", color: "#64748b", fontSize: "12px", marginTop: "-4px", marginBottom: "8px" }}>
              Selecting an instrument auto-fills the position name from the master record.
            </div>
          </>
        )}

        <div className="formRow"><label className="label">Position Name *</label><input className="input dbColor" name="positionName" value={formData.positionName} onChange={handleChange} /></div>
        {errors.positionName && <span className="error">{errors.positionName}</span>}

        <div className="formRow"><label className="label">Valuation Date *</label><input type="date" className="input dbColor" name="valuationDate" value={formData.valuationDate} onChange={handleChange} /></div>
        {errors.valuationDate && <span className="error">{errors.valuationDate}</span>}

        <div className="formRow"><label className="label">Quantity *</label><input type="number" min="0" step="0.0001" className="input dbColor" name="quantity" value={formData.quantity} onChange={handleChange} /></div>
        {errors.quantity && <span className="error">{errors.quantity}</span>}

        <div className="formRow"><label className="label">Price *</label><input type="number" min="0" step="0.0001" className="input dbColor" name="price" value={formData.price} onChange={handleChange} /></div>
        {errors.price && <span className="error">{errors.price}</span>}

        <div className="formRow"><label className="label">Notes</label><textarea className="input dbColor" rows={3} name="notes" value={formData.notes} onChange={handleChange} /></div>

        {errors.submit && <span className="error">{errors.submit}</span>}

        <div className="formRowSubmit">
          <button type="button" className="submit pbColor lColor1" onClick={() => void handleSubmit()} disabled={isSubmitting}>{isSubmitting ? "Saving..." : editingPosition ? "Update Position" : "Save Position"}</button>
          <button type="button" className="submit lColor1 cancel-button" onClick={closeForm} disabled={isSubmitting}>Cancel</button>
        </div>
      </form>
      <div onClick={closeForm}><Overlay /></div>
    </section>
  );
}

function SummaryCard({ label, value, color }: { label: string; value: string; color: string }) {
  return <div style={{ backgroundColor: "#f8fafc", padding: "15px", borderRadius: "8px", border: "1px solid #e2e8f0" }}><div style={{ fontSize: "12px", color: "#64748b", marginBottom: "5px" }}>{label}</div><div style={{ fontSize: "20px", fontWeight: "bold", color }}>{value}</div></div>;
}

function toggleSort(field: keyof FundPortfolioPosition | "marketValue", currentField: keyof FundPortfolioPosition | "marketValue", currentDirection: "asc" | "desc", setField: (field: keyof FundPortfolioPosition | "marketValue") => void, setDirection: (direction: "asc" | "desc") => void) {
  if (currentField === field) setDirection(currentDirection === "asc" ? "desc" : "asc");
  else {
    setField(field);
    setDirection("asc");
  }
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

const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, transition: "all 0.3s ease-out" };