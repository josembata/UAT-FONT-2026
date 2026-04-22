import { useEffect, useMemo, useState } from "react";
import Overlay from "../overlay";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import "../table.css";
import { ImStatsBars } from "react-icons/im";
import useManualJournals, { type ManualJournalEntry } from "../../../hooks/account_journal/useManualJournals";
import useAccountingAccounts from "../../../hooks/account_journal/useAccountingAccounts";
import useFunds from "../../../hooks/funds/useFunds";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }

export default function ManualJournalEntryForm() {
  const { journals, loading, error, fetchJournals, fetchJournalById, createManualJournal, postJournal, deleteJournal } = useManualJournals();
  const { accounts, fetchAccounts } = useAccountingAccounts();
  const { funds, fetchFunds } = useFunds();
  const [form, setForm] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selectedJournal, setSelectedJournal] = useState<ManualJournalEntry | null>(null);

  useEffect(() => {
    fetchJournals();
    fetchAccounts();
    fetchFunds();
  }, []);

  return (
    <div style={{ position: "relative" }}>
      <Data rows={journals} loading={loading} error={error} setForm={setForm} form={form} onPost={postJournal} onDelete={deleteJournal} onView={async (id) => {
        const details = await fetchJournalById(id);
        setSelectedJournal(details);
        setDetailsOpen(true);
      }} />
      <Form params={{ form, setForm }} accounts={accounts} funds={funds} onCreate={createManualJournal} />
      <JournalDetailsModal open={detailsOpen} journal={selectedJournal} onClose={() => { setDetailsOpen(false); setSelectedJournal(null); }} />
    </div>
  );
}

function Data({ rows, loading, error, setForm, form, onPost, onDelete, onView }: { rows: ManualJournalEntry[]; loading: boolean; error: string | null; setForm: (arg: boolean) => void; form: boolean; onPost: (id: number) => Promise<void>; onDelete: (id: number) => Promise<void>; onView: (id: number) => Promise<void> }) {
  const [sortField, setSortField] = useState<keyof ManualJournalEntry>("journalDate");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");

  const SortIcon = ({ field }: { field: keyof ManualJournalEntry }) => sortField !== field ? <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} /> : sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;

  const filtered = rows.filter((r) => {
    const matchesSearch = [r.journalReference, r.description || "", r.fund?.fundName || ""].join(" ").toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === "all" || r.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const sorted = [...filtered].sort((a, b) => {
    const av = String(a[sortField] ?? "");
    const bv = String(b[sortField] ?? "");
    return sortDirection === "asc" ? av.localeCompare(bv) : bv.localeCompare(av);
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

  return (
    <div className="table-container">
      <div className="top-sub-container-left">
        <h2 className="heading"><span>Manual Journal Entries</span><span className="gradient-line"></span><span className="data-stats"><ImStatsBars style={{ fontSize: "15px" }} /><span>{filtered.length} of {rows.length} Entries</span></span></h2>
        <div className="top-sub-container-right">
          <button type="button" onClick={() => setForm(!form)} className="submit-btn">New Journal</button>
          <div className="table-search"><input type="text" placeholder="Search journals..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div>
        </div>
      </div>

      <div style={{ display: "flex", gap: "10px", marginBottom: "15px", padding: "0 5px", flexWrap: "wrap" }}>
        <button onClick={() => setFilterStatus("all")} className={filterStatus === "all" ? "submit pbColor lColor1" : "submit"} style={{ padding: "6px 15px", fontSize: "13px" }}>All</button>
        <button onClick={() => setFilterStatus("DRAFT")} className={filterStatus === "DRAFT" ? "submit pbColor lColor1" : "submit"} style={{ padding: "6px 15px", fontSize: "13px" }}>Draft</button>
        <button onClick={() => setFilterStatus("POSTED")} className={filterStatus === "POSTED" ? "submit pbColor lColor1" : "submit"} style={{ padding: "6px 15px", fontSize: "13px" }}>Posted</button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "15px", marginBottom: "20px", padding: "0 5px" }}>
        <SummaryCard label={hasSingleCurrency ? `Total Debit (${singleCurrencyCode})` : "Total Debit"} value={totalDebitDisplay} color="#2563eb" />
        <SummaryCard label={hasSingleCurrency ? `Total Credit (${singleCurrencyCode})` : "Total Credit"} value={totalCreditDisplay} color="#7c3aed" />
      </div>

      {error && <div style={{ color: "#ef4444", marginBottom: "10px" }}>{error}</div>}

      <table className="table">
        <thead><tr className="th-row"><th className="round-top-left-corner" onClick={() => { setSortField("journalReference"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Reference <SortIcon field="journalReference" /></th><th onClick={() => { setSortField("journalDate"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Date <SortIcon field="journalDate" /></th><th>Fund</th><th>Description</th><th>Total Debit</th><th>Total Credit</th><th>Status</th><th className="round-top-right-corner">Actions</th></tr></thead>
        <tbody>
          {sorted.map((row) => (
            <tr key={row.id} className="td-row"><td><strong>{row.journalReference}</strong></td><td>{row.journalDate}</td><td>{row.fund?.fundName || "-"}</td><td>{row.description || "-"}</td><td>{formatAmount(row.totalDebit, row.fund?.baseCurrency?.currencyCode)}</td><td>{formatAmount(row.totalCredit, row.fund?.baseCurrency?.currencyCode)}</td><td>{row.status}</td><td><div className="actions-column" style={{ gap: "6px" }}><button type="button" className="submit" style={{ padding: "3px 8px", width: "auto", fontSize: "11px" }} onClick={() => onView(row.id)}>View</button>{row.status === "DRAFT" && <button type="button" className="submit pbColor lColor1" style={{ padding: "3px 8px", width: "auto", fontSize: "11px" }} onClick={() => onPost(row.id)}>Post</button>}{row.status === "DRAFT" && <button type="button" className="submit lColor1 cancel-button" style={{ padding: "3px 8px", width: "auto", fontSize: "11px" }} onClick={() => onDelete(row.id)}>Delete</button>}</div></td></tr>
          ))}
          {sorted.length === 0 && <tr><td colSpan={8} className="no-results">{loading ? "Loading..." : "No results found"}</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

function SummaryCard({ label, value, color }: { label: string; value: string; color: string }) {
  return <div style={{ backgroundColor: "#f8fafc", padding: "15px", borderRadius: "8px", border: "1px solid #e2e8f0" }}><div style={{ fontSize: "12px", color: "#64748b", marginBottom: "5px" }}>{label}</div><div style={{ fontSize: "20px", fontWeight: "bold", color }}>{value}</div></div>;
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

  return (
    <section style={open ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", position: "fixed", top: "0px", left: "0px", width: "100vw", height: "100vh", zIndex: 2, backgroundColor: "rgba(0,0,0,0.5)" } : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }}>
      <div className="form" style={{ maxHeight: "90vh", overflowY: "auto", width: "min(1000px, 96vw)" }}>
        <h3 style={{ marginBottom: "16px", textAlign: "center", color: "#333" }}>Journal Details</h3>
        {journal ? (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "12px", marginBottom: "16px" }}>
              <div><strong>Reference:</strong> {journal.journalReference}</div>
              <div><strong>Date:</strong> {journal.journalDate}</div>
              <div><strong>Status:</strong> {journal.status}</div>
              <div><strong>Fund:</strong> {journal.fund?.fundName || "-"}</div>
              <div><strong>Source:</strong> {journal.sourceType}{journal.sourceReference ? ` (${journal.sourceReference})` : ""}</div>
              <div><strong>Posted At:</strong> {journal.postedAt || "-"}</div>
            </div>

            <div style={{ marginBottom: "10px" }}><strong>Description:</strong> {journal.description || "-"}</div>

            <table className="table">
              <thead>
                <tr className="th-row">
                  <th className="round-top-left-corner">Line</th>
                  <th>Account Code</th>
                  <th>Account Name</th>
                  <th>Description</th>
                  <th style={{ textAlign: "right" }}>Debit</th>
                  <th className="round-top-right-corner" style={{ textAlign: "right" }}>Credit</th>
                </tr>
              </thead>
              <tbody>
                {journal.lines?.map((line) => (
                  <tr key={line.id} className="td-row">
                    <td>{line.lineNo}</td>
                    <td>{line.account?.accountCode || "-"}</td>
                    <td>{line.account?.accountName || "-"}</td>
                    <td>{line.lineDescription || "-"}</td>
                    <td style={{ textAlign: "right" }}>{formatAmount(Number(line.debitAmount || 0), journal.fund?.baseCurrency?.currencyCode)}</td>
                    <td style={{ textAlign: "right" }}>{formatAmount(Number(line.creditAmount || 0), journal.fund?.baseCurrency?.currencyCode)}</td>
                  </tr>
                ))}
                {(!journal.lines || journal.lines.length === 0) && <tr><td colSpan={6} className="no-results">No journal lines found</td></tr>}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={4} style={{ fontWeight: 700 }}>Totals</td>
                  <td style={{ textAlign: "right", fontWeight: 700 }}>{formatAmount(Number(journal.totalDebit || 0), journal.fund?.baseCurrency?.currencyCode)}</td>
                  <td style={{ textAlign: "right", fontWeight: 700 }}>{formatAmount(Number(journal.totalCredit || 0), journal.fund?.baseCurrency?.currencyCode)}</td>
                </tr>
              </tfoot>
            </table>
          </>
        ) : (
          <div className="no-results">Loading journal details...</div>
        )}
        <div className="formRowSubmit">
          <button className="submit lColor1 cancel-button" type="button" onClick={onClose}>Close</button>
        </div>
      </div>
      <div onClick={onClose}><Overlay /></div>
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

  return <section style={params.form ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", position: "fixed", top: "0px", left: "0px", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" } : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }}><form className="form" onSubmit={(e) => e.preventDefault()} style={{ maxHeight: "90vh", overflowY: "auto", width: "min(900px, 95vw)" }}><h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>Create Manual Journal</h3><div className="formRow"><label className="label">Journal Date *</label><input type="date" className="input dbColor" value={journalDate} onChange={(e) => setJournalDate(e.target.value)} /></div>{errors.journalDate && <span className="error">{errors.journalDate}</span>}<div className="formRow"><label className="label">Fund</label><select className="select dbColor" value={fundId} onChange={(e) => setFundId(e.target.value)}><option value="">No fund</option>{funds.map((f) => <option key={f.id} value={f.id}>{f.fundName || f.fundCode || `Fund ${f.id}`}</option>)}</select></div><div className="formRow"><label className="label">Description</label><input className="input dbColor" value={description} onChange={(e) => setDescription(e.target.value)} /></div><h4 style={{ margin: "20px 0 10px" }}>Journal Lines</h4><div style={{ display: "grid", gap: "8px" }}>{lines.map((line, index) => <div key={index} style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 2fr auto", gap: "8px", alignItems: "center" }}><select className="select dbColor" value={line.accountCode} onChange={(e) => updateLine(index, "accountCode", e.target.value)}><option value="">Select account</option>{accounts.map((a, idx) => <option key={`${a.accountCode || idx}-${idx}`} value={a.accountCode || ""}>{a.accountCode} - {a.accountName}</option>)}</select><input className="input dbColor" type="number" min="0" step="0.01" value={line.debit} onChange={(e) => updateLine(index, "debit", e.target.value)} placeholder="Debit" /><input className="input dbColor" type="number" min="0" step="0.01" value={line.credit} onChange={(e) => updateLine(index, "credit", e.target.value)} placeholder="Credit" /><input className="input dbColor" value={line.description} onChange={(e) => updateLine(index, "description", e.target.value)} placeholder="Line description" /><button type="button" className="submit lColor1 cancel-button" style={{ width: "auto", padding: "6px 10px" }} onClick={() => removeLine(index)} disabled={lines.length <= 2}>x</button></div>)}</div><div style={{ marginTop: "10px" }}><button type="button" className="submit" style={{ width: "auto", padding: "6px 12px" }} onClick={addLine}>Add Line</button></div><div style={{ marginTop: "12px", fontWeight: 600 }}>Total Debit: {totals.debit.toFixed(2)} | Total Credit: {totals.credit.toFixed(2)} | {Math.abs(totals.debit - totals.credit) < 0.01 ? "Balanced" : "Not Balanced"}</div>{errors.lines && <span className="error">{errors.lines}</span>}{errors.balance && <span className="error">{errors.balance}</span>}{errors.submit && <span className="error">{errors.submit}</span>}<div className="formRowSubmit"><button className="submit pbColor lColor1" type="button" onClick={handleSubmit} disabled={isSubmitting}>{isSubmitting ? "Saving..." : "Save Journal"}</button><button className="submit lColor1 cancel-button" type="button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button></div></form><div onClick={() => params.setForm(false)}><Overlay /></div></section>;
}

const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, transition: "all 0.3s ease-out" };
