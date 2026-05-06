import { useEffect, useMemo, useState } from "react";
import { ImStatsBars } from "react-icons/im";
import { FaArrowRotateRight, FaRegEye, FaRegTrashCan } from "react-icons/fa6";
import useManualJournals, { type ManualJournalEntry } from "../../../hooks/account_journal/useManualJournals";
import useAccountingAccounts from "../../../hooks/account_journal/useAccountingAccounts";
import useFunds from "../../../hooks/funds/useFunds";
import { CreateButton } from "../shared/CreateButton";
import { Badge, DataTable, type Column } from "../DataTable";
import { FormField as F } from "../shared/FormField";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }

export default function ManualJournalEntryForm() {
  const { journals, loading, error, fetchJournals, fetchJournalById, createManualJournal, postJournal, deleteJournal } = useManualJournals();
  const { accounts, fetchAccounts } = useAccountingAccounts();
  const { funds, fetchFunds } = useFunds();
  const formRoute = useRouteDrivenForm();
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selectedJournal, setSelectedJournal] = useState<ManualJournalEntry | null>(null);

  useEffect(() => {
    fetchJournals();
    fetchAccounts();
    fetchFunds();
  }, []);

  return (
    <div style={{ position: "relative" }}>
      <Data rows={journals} loading={loading} error={error} setForm={formRoute.setOpen} onPost={postJournal} onDelete={deleteJournal} onView={async (id) => {
        const details = await fetchJournalById(id);
        setSelectedJournal(details);
        setDetailsOpen(true);
      }} />
      <Form params={{ form: formRoute.isOpen, setForm: formRoute.setOpen }} accounts={accounts} funds={funds} onCreate={createManualJournal} />
      <JournalDetailsModal open={detailsOpen} journal={selectedJournal} onClose={() => { setDetailsOpen(false); setSelectedJournal(null); }} />
    </div>
  );
}

function Data({ rows, loading, error, setForm, onPost, onDelete, onView }: { rows: ManualJournalEntry[]; loading: boolean; error: string | null; setForm: (arg: boolean) => void; onPost: (id: number) => Promise<void>; onDelete: (id: number) => Promise<void>; onView: (id: number) => Promise<void> }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");

  const filtered = rows.filter((r) => {
    const matchesSearch = [r.journalReference, r.description || "", r.fund?.fundName || ""].join(" ").toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === "all" || r.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const currencyCodes = useMemo(() => Array.from(new Set(filtered.map((row) => row.fund?.baseCurrency?.currencyCode).filter(Boolean))), [filtered]);
  const hasSingleCurrency = currencyCodes.length === 1;
  const singleCurrencyCode = currencyCodes[0] || "USD";
  const totalDebit = filtered.reduce((sum, row) => sum + Number(row.totalDebit || 0), 0);
  const totalCredit = filtered.reduce((sum, row) => sum + Number(row.totalCredit || 0), 0);
  const formatNumber = (n: number) => new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n || 0);
  const formatAmount = (n: number, currencyCode?: string | null) => {
    const resolvedCurrency = currencyCode || "USD";
    try {
      return new Intl.NumberFormat("en-US", { style: "currency", currency: resolvedCurrency, minimumFractionDigits: 2 }).format(n || 0);
    } catch {
      return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 }).format(n || 0);
    }
  };
  const totalDebitDisplay = hasSingleCurrency ? formatAmount(totalDebit, singleCurrencyCode) : `${formatNumber(totalDebit)} (mixed currencies)`;
  const totalCreditDisplay = hasSingleCurrency ? formatAmount(totalCredit, singleCurrencyCode) : `${formatNumber(totalCredit)} (mixed currencies)`;
  const columns: Column<ManualJournalEntry>[] = [
    { key: "journalReference", label: "Reference", sortable: true, render: (value) => <strong>{String(value || "-")}</strong> },
    { key: "journalDate", label: "Date", sortable: true },
    { key: "fund", label: "Fund", render: (value) => (value as ManualJournalEntry["fund"])?.fundName || "-" },
    { key: "description", label: "Description", render: (value) => String(value || "-") },
    { key: "totalDebit", label: "Total Debit", sortable: true, align: "right", render: (value, row) => formatAmount(Number(value || 0), row.fund?.baseCurrency?.currencyCode) },
    { key: "totalCredit", label: "Total Credit", sortable: true, align: "right", render: (value, row) => formatAmount(Number(value || 0), row.fund?.baseCurrency?.currencyCode) },
    { key: "status", label: "Status", sortable: true, render: (value) => <Badge variant={String(value || "").toUpperCase() === "POSTED" ? "success" : "warning"}>{String(value || "-")}</Badge> },
    {
      key: "actions",
      label: "Actions",
      render: (_, row) => (
        <div className="inv-action-rail">
          <button type="button" className="inv-action-btn inv-action-btn-primary" title="View details" onClick={() => void onView(row.id)}><FaRegEye /><span>View</span></button>
          {row.status === "DRAFT" && <button type="button" className="inv-action-btn inv-action-btn-success" title="Post journal" onClick={() => void onPost(row.id)}><FaArrowRotateRight /><span>Post</span></button>}
          {row.status === "DRAFT" && <button type="button" className="inv-action-btn inv-action-btn-danger" title="Delete journal" onClick={() => void onDelete(row.id)}><FaRegTrashCan /><span>Delete</span></button>}
        </div>
      ),
      align: "center",
    },
  ];

  return (
    <div className="inv-table-wrap inv-route-form-hidden">
      <div className="inv-toolbar">
        <div className="inv-toolbar-left">
          <div className="inv-toolbar-title">Manual Journal Entries</div>
          <div className="inv-toolbar-sub">Account Journal</div>
        </div>
        <div className="inv-toolbar-right">
          <div className="inv-stats-pill">
            <ImStatsBars style={{ width: 13, height: 13 }} />
            <span>{filtered.length} / {rows.length}</span>
          </div>
          <div className="inv-search-wrap">
            <input type="text" className="inv-search" placeholder="Search journals..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </div>
          <CreateButton onClick={() => setForm(true)}>New Journal</CreateButton>
        </div>
      </div>

      <div className="inv-mobile-filter-row" style={{ display: "flex", gap: "10px", padding: "0 16px 16px", flexWrap: "wrap" }}>
        <button onClick={() => setFilterStatus("all")} className="inv-action-btn inv-action-btn-primary">All</button>
        <button onClick={() => setFilterStatus("DRAFT")} className="inv-action-btn inv-action-btn-secondary">Draft</button>
        <button onClick={() => setFilterStatus("POSTED")} className="inv-action-btn inv-action-btn-success">Posted</button>
      </div>

      <div className="inv-mobile-stats-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "15px", marginBottom: "20px", padding: "0 5px" }}>
        <SummaryCard label={hasSingleCurrency ? `Total Debit (${singleCurrencyCode})` : "Total Debit"} value={totalDebitDisplay} color="#2563eb" />
        <SummaryCard label={hasSingleCurrency ? `Total Credit (${singleCurrencyCode})` : "Total Credit"} value={totalCreditDisplay} color="#7c3aed" />
      </div>

      {error && <div style={{ color: "#ef4444", marginBottom: "10px" }}>{error}</div>}

      <DataTable
        data={filtered}
        columns={columns}
        rowKey="id"
        serialNumberStart={1}
        loading={loading}
        emptyMessage="No results found"
      />
    </div>
  );
}

function SummaryCard({ label, value, color }: { label: string; value: string; color: string }) {
  return <div style={{ backgroundColor: "#f8fafc", padding: "15px", borderRadius: "8px", border: "1px solid #e2e8f0" }}><div style={{ fontSize: "12px", color: "#64748b", marginBottom: "5px" }}>{label}</div><div style={{ fontSize: "20px", fontWeight: "bold", color }}>{value}</div></div>;
}

function DetailCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="inv-stats-pill" style={{ justifyContent: "space-between", alignItems: "flex-start", padding: "10px 12px" }}>
      <span style={{ color: "var(--inv-ink-500)", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em" }}>{label}</span>
      <strong style={{ color: "var(--inv-ink-900)", fontSize: 13, textAlign: "right" }}>{value}</strong>
    </div>
  );
}

function JournalDetailsModal({ open, journal, onClose }: { open: boolean; journal: ManualJournalEntry | null; onClose: () => void }) {
  const formatAmount = (n: number, currencyCode?: string | null) => {
    const resolvedCurrency = currencyCode || "USD";
    try {
      return new Intl.NumberFormat("en-US", { style: "currency", currency: resolvedCurrency, minimumFractionDigits: 2 }).format(n || 0);
    } catch {
      return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 }).format(n || 0);
    }
  };

  if (!open) return null;

  return (
    <section className="inv-modal-backdrop" style={{ zIndex: 1250 }} onClick={onClose}>
      <div className="inv-modal" style={{ maxWidth: 1080 }} onClick={(e) => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div>
              <h3 className="inv-modal-title">Journal Details</h3>
              <p className="inv-modal-subtitle">Inspect the balancing lines, source, and posting state.</p>
            </div>
          </div>
          <button type="button" className="inv-modal-close" onClick={onClose} aria-label="Close">x</button>
        </div>
        <div className="inv-modal-body" style={{ maxHeight: "70vh", overflowY: "auto" }}>
        {journal ? (
          <>
            <div className="inv-mobile-detail-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px", marginBottom: "16px" }}>
              <DetailCard label="Reference" value={journal.journalReference} />
              <DetailCard label="Date" value={journal.journalDate} />
              <DetailCard label="Status" value={journal.status} />
              <DetailCard label="Fund" value={journal.fund?.fundName || "-"} />
              <DetailCard label="Source" value={`${journal.sourceType}${journal.sourceReference ? ` (${journal.sourceReference})` : ""}`} />
              <DetailCard label="Posted At" value={journal.postedAt || "-"} />
            </div>

            <div className="inv-form-section">
              <div className="inv-form-section-title">
                <span className="inv-form-section-title-text">Description</span>
                <div className="inv-form-section-line" />
              </div>
              <div className="inv-static-note">{journal.description || "-"}</div>
            </div>

            <div className="inv-form-section">
              <div className="inv-form-section-title">
                <span className="inv-form-section-title-text">Journal Lines</span>
                <div className="inv-form-section-line" />
              </div>
              <DataTable
                data={journal.lines || []}
                columns={[
                  { key: "lineNo", label: "Line", sortable: true, width: "72px" },
                  { key: "account", label: "Account Code", render: (value) => (value as ManualJournalEntry["lines"][number]["account"])?.accountCode || "-" },
                  { key: "account", label: "Account Name", render: (value) => (value as ManualJournalEntry["lines"][number]["account"])?.accountName || "-" },
                  { key: "lineDescription", label: "Description", render: (value) => String(value || "-") },
                  { key: "debitAmount", label: "Debit", align: "right", render: (value) => formatAmount(Number(value || 0), journal.fund?.baseCurrency?.currencyCode) },
                  { key: "creditAmount", label: "Credit", align: "right", render: (value) => formatAmount(Number(value || 0), journal.fund?.baseCurrency?.currencyCode) },
                ] as Column<NonNullable<ManualJournalEntry["lines"]>[number]>[]}
                rowKey="id"
                loading={false}
                emptyMessage="No journal lines found"
              />
              <div className="inv-mobile-compact-grid" style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12, marginTop: 14 }}>
                <div className="inv-stats-pill" style={{ justifyContent: "space-between" }}><span>Total Debit</span><strong>{formatAmount(Number(journal.totalDebit || 0), journal.fund?.baseCurrency?.currencyCode)}</strong></div>
                <div className="inv-stats-pill" style={{ justifyContent: "space-between" }}><span>Total Credit</span><strong>{formatAmount(Number(journal.totalCredit || 0), journal.fund?.baseCurrency?.currencyCode)}</strong></div>
              </div>
            </div>
          </>
        ) : (
          <div className="no-results">Loading journal details...</div>
        )}
        </div>
        <div className="inv-modal-footer">
          <button className="inv-btn-cancel" type="button" onClick={onClose}>Close</button>
        </div>
      </div>
    </section>
  );
}

function Form({ params, accounts, funds, onCreate }: FormProps & { accounts: Array<{ accountCode?: string; accountName?: string }>; funds: Array<{ id: number; fundName?: string; fundCode?: string }>; onCreate: (data: { journalDate: string; fundId?: number; description?: string; lines: Array<{ accountCode: string; debit: number; credit: number; description?: string }> }) => Promise<unknown> }) {
  const [journalDate, setJournalDate] = useState("");
  const [fundId, setFundId] = useState("");
  const [description, setDescription] = useState("");
  const [lines, setLines] = useState<Array<{ accountCode: string; debit: string; credit: string; description: string }>>([{ accountCode: "", debit: "", credit: "", description: "" }, { accountCode: "", debit: "", credit: "", description: "" }]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const totals = useMemo(() => {
    const debit = lines.reduce((sum, l) => sum + Number(l.debit || 0), 0);
    const credit = lines.reduce((sum, l) => sum + Number(l.credit || 0), 0);
    return { debit, credit };
  }, [lines]);

  const addLine = () => setLines((prev) => [...prev, { accountCode: "", debit: "", credit: "", description: "" }]);
  const removeLine = (index: number) => setLines((prev) => prev.filter((_, i) => i !== index));
  const updateLine = (index: number, key: "accountCode" | "debit" | "credit" | "description", value: string) => setLines((prev) => prev.map((line, i) => i === index ? { ...line, [key]: value } : line));

  const handleSubmit = async () => {
    const v: Record<string, string> = {};
    if (!journalDate) v.journalDate = "Journal date required";

    const validLines = lines.filter((l) => l.accountCode.trim() && (Number(l.debit || 0) > 0 || Number(l.credit || 0) > 0));
    if (validLines.length < 2) v.lines = "At least two valid lines are required";
    if (Math.abs(totals.debit - totals.credit) > 0.009) v.balance = "Journal is not balanced";

    if (Object.keys(v).length > 0) {
      setErrors(v);
      return;
    }

    setIsSubmitting(true);
    try {
      await onCreate({
        journalDate,
        fundId: fundId ? Number(fundId) : undefined,
        description: description || undefined,
        lines: validLines.map((l) => ({ accountCode: l.accountCode.trim(), debit: Number(l.debit || 0), credit: Number(l.credit || 0), description: l.description || undefined })),
      });
      setJournalDate(""); setFundId(""); setDescription("");
      setLines([{ accountCode: "", debit: "", credit: "", description: "" }, { accountCode: "", debit: "", credit: "", description: "" }]);
      setErrors({});
      params.setForm(false);
    } catch {
      setErrors({ submit: "Failed to create journal" });
    } finally { setIsSubmitting(false); }
  };

  if (!params.form) return null;

  return (
    <section className="inv-modal-backdrop" style={{ zIndex: 1200 }} onClick={() => params.setForm(false)}>
      <div className="inv-modal" style={{ maxWidth: 1040 }} onClick={(e) => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div>
              <h3 className="inv-modal-title">Create Manual Journal</h3>
              <p className="inv-modal-subtitle">Capture a balanced journal entry with clean line-level accounting.</p>
            </div>
          </div>
          <button type="button" className="inv-modal-close" onClick={() => params.setForm(false)} aria-label="Close">x</button>
        </div>
        <form onSubmit={(e) => e.preventDefault()}>
          <div className="inv-modal-body">
            <div className="inv-form-section">
              <div className="inv-form-section-title"><span className="inv-form-section-title-text">Journal Header</span><div className="inv-form-section-line" /></div>
              <div className="inv-form-grid">
                <F label="Journal Date" req error={errors.journalDate}>
                  <input type="date" className={`inv-input${errors.journalDate ? " inv-input-error" : ""}`} value={journalDate} onChange={(e) => setJournalDate(e.target.value)} />
                </F>
                <F label="Fund">
                  <select className="inv-select" value={fundId} onChange={(e) => setFundId(e.target.value)}>
                    <option value="">No fund</option>
                    {funds.map((f) => <option key={f.id} value={f.id}>{f.fundName || f.fundCode || `Fund ${f.id}`}</option>)}
                  </select>
                </F>
                <div className="inv-form-col-span-2">
                  <F label="Description">
                    <input className="inv-input" value={description} onChange={(e) => setDescription(e.target.value)} />
                  </F>
                </div>
              </div>
            </div>
            <div className="inv-form-section">
              <div className="inv-form-section-title"><span className="inv-form-section-title-text">Journal Lines</span><div className="inv-form-section-line" /></div>
              <div className="inv-mobile-line-editor-list" style={{ display: "grid", gap: 10 }}>
                {lines.map((line, index) => (
                  <div key={index} className="inv-mobile-line-editor-row" style={{ display: "grid", gridTemplateColumns: "minmax(220px, 2fr) repeat(3, minmax(0, 1fr)) auto", gap: "8px", alignItems: "center" }}>
                    <select className="inv-select" value={line.accountCode} onChange={(e) => updateLine(index, "accountCode", e.target.value)}>
                      <option value="">Select account</option>
                      {accounts.map((a, idx) => <option key={`${a.accountCode || idx}-${idx}`} value={a.accountCode || ""}>{a.accountCode} - {a.accountName}</option>)}
                    </select>
                    <input className="inv-input" type="number" min="0" step="0.01" value={line.debit} onChange={(e) => updateLine(index, "debit", e.target.value)} placeholder="Debit" />
                    <input className="inv-input" type="number" min="0" step="0.01" value={line.credit} onChange={(e) => updateLine(index, "credit", e.target.value)} placeholder="Credit" />
                    <input className="inv-input" value={line.description} onChange={(e) => updateLine(index, "description", e.target.value)} placeholder="Line description" />
                    <button type="button" className="inv-action-btn inv-action-btn-danger inv-mobile-line-editor-remove" onClick={() => removeLine(index)} disabled={lines.length <= 2}>Remove</button>
                  </div>
                ))}
              </div>
              <div className="inv-mobile-line-editor-actions" style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
                <button type="button" className="inv-action-btn inv-action-btn-primary" onClick={addLine}>Add Line</button>
                <div className="inv-stats-pill inv-mobile-line-editor-balance" style={{ marginLeft: "auto" }}>Debit: {totals.debit.toFixed(2)} | Credit: {totals.credit.toFixed(2)} | {Math.abs(totals.debit - totals.credit) < 0.01 ? "Balanced" : "Not Balanced"}</div>
              </div>
              {errors.lines && <span className="inv-error-msg">{errors.lines}</span>}
              {errors.balance && <span className="inv-error-msg">{errors.balance}</span>}
              {errors.submit && <span className="inv-submit-error">{errors.submit}</span>}
            </div>
          </div>
          <div className="inv-modal-footer">
            <button className="inv-btn-cancel" type="button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
            <button className="inv-btn-submit" type="button" onClick={handleSubmit} disabled={isSubmitting}><span className="inv-btn-submit-accent"></span>{isSubmitting ? "Saving..." : "Save Journal"}</button>
          </div>
        </form>
      </div>
    </section>
  );
}
