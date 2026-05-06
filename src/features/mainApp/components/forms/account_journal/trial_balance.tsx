import { useEffect, useMemo, useState } from "react";
import { FaFileCsv, FaFilePdf, FaPrint } from "react-icons/fa";
import { ImStatsBars } from "react-icons/im";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import useTrialBalanceReport from "../../../hooks/account_journal/useTrialBalanceReport";
import useFunds from "../../../hooks/funds/useFunds";
import { DataTable, type Column } from "../DataTable";

export default function TrialBalance() {
  const { rows, loading, error, fetchTrialBalance } = useTrialBalanceReport();
  const { funds, fetchFunds } = useFunds();
  const [fromDate, setFromDate] = useState<string>("");
  const [toDate, setToDate] = useState<string>("");
  const [fundId, setFundId] = useState<string>("");
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => { fetchFunds(); }, []);

  const handleRun = async () => {
    if (fromDate && toDate && fromDate > toDate) {
      setValidationError("From Date cannot be later than To Date");
      return;
    }

    setValidationError(null);
    await fetchTrialBalance({
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
      fundId: fundId ? Number(fundId) : undefined,
    });
  };

  const handleReset = () => {
    setFromDate("");
    setToDate("");
    setFundId("");
    setValidationError(null);
  };

  return <TrialBalanceTable rows={rows} loading={loading} error={error} validationError={validationError} fromDate={fromDate} toDate={toDate} fundId={fundId} setFromDate={setFromDate} setToDate={setToDate} setFundId={setFundId} onRun={handleRun} onReset={handleReset} funds={funds} />;
}

function TrialBalanceTable({ rows, loading, error, validationError, fromDate, toDate, fundId, setFromDate, setToDate, setFundId, onRun, onReset, funds }: { rows: Array<{ accountCode: string; accountName: string; accountType: string; totalDebit: number; totalCredit: number; netBalance: number }>; loading: boolean; error: string | null; validationError: string | null; fromDate: string; toDate: string; fundId: string; setFromDate: (v: string) => void; setToDate: (v: string) => void; setFundId: (v: string) => void; onRun: () => Promise<void>; onReset: () => void; funds: Array<{ id: number; fundName?: string; fundCode?: string; baseCurrency?: { currencyCode?: string } | null }> }) {
  const [searchTerm, setSearchTerm] = useState("");

  const filtered = useMemo(() => rows.filter((r) => [r.accountCode, r.accountName, r.accountType].join(" ").toLowerCase().includes(searchTerm.toLowerCase())), [rows, searchTerm]);

  const totals = useMemo(() => ({ debit: filtered.reduce((s, r) => s + Number(r.totalDebit || 0), 0), credit: filtered.reduce((s, r) => s + Number(r.totalCredit || 0), 0) }), [filtered]);
  const selectedFund = fundId ? funds.find((fund) => String(fund.id) === String(fundId)) : null;
  const selectedCurrencyCode = selectedFund?.baseCurrency?.currencyCode || "USD";
  const formatPlainNumber = (n: number) => new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(n || 0));
  const fmt = (n: number, currencyCode = selectedCurrencyCode) => {
    const value = Number(n || 0);
    try {
      return new Intl.NumberFormat("en-US", { style: "currency", currency: currencyCode, minimumFractionDigits: 2 }).format(value);
    } catch {
      return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 }).format(value);
    }
  };
  const formatExportAmount = (n: number) => fundId ? fmt(n) : `${formatPlainNumber(n)} (mixed currencies)`;
  const selectedFundName = selectedFund?.fundName || selectedFund?.fundCode || "All Funds";
  const totalDebitDisplay = formatExportAmount(totals.debit);
  const totalCreditDisplay = formatExportAmount(totals.credit);
  const netBalanceDisplay = formatExportAmount(totals.debit - totals.credit);
  const columns: Column<{ accountCode: string; accountName: string; accountType: string; totalDebit: number; totalCredit: number; netBalance: number }>[] = [
    { key: "accountCode", label: "Code", sortable: true, render: (value) => <strong>{String(value || "-")}</strong> },
    { key: "accountName", label: "Account Name", sortable: true },
    { key: "accountType", label: "Type", sortable: true },
    { key: "totalDebit", label: "Debit", sortable: true, align: "right", render: (value) => fundId ? fmt(Number(value || 0)) : formatPlainNumber(Number(value || 0)) },
    { key: "totalCredit", label: "Credit", sortable: true, align: "right", render: (value) => fundId ? fmt(Number(value || 0)) : formatPlainNumber(Number(value || 0)) },
    { key: "netBalance", label: "Net Balance", sortable: true, align: "right", render: (value) => fundId ? fmt(Number(value || 0)) : formatPlainNumber(Number(value || 0)) },
  ];

  const exportRows = filtered.map((row) => ({
    "Account Code": row.accountCode,
    "Account Name": row.accountName,
    Type: row.accountType,
    Debit: formatExportAmount(Number(row.totalDebit || 0)),
    Credit: formatExportAmount(Number(row.totalCredit || 0)),
    "Net Balance": formatExportAmount(Number(row.netBalance || 0)),
  }));

  const buildReportTitle = () => {
    const dateText = [fromDate || "Start", toDate || "End"].join(" to ");
    return `Trial Balance - ${selectedFundName} (${dateText})`;
  };

  const handleCsvExport = () => {
    if (exportRows.length === 0) {
      return;
    }

    const worksheet = XLSX.utils.json_to_sheet(exportRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Trial Balance");
    XLSX.writeFile(workbook, `trial-balance-${new Date().toISOString().slice(0, 10)}.csv`, { bookType: "csv" });
  };

  const handlePdfExport = () => {
    if (exportRows.length === 0) {
      return;
    }

    const doc = new jsPDF({ orientation: "landscape" });
    doc.setFontSize(14);
    doc.text(buildReportTitle(), 14, 14);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 21);

    autoTable(doc, {
      startY: 28,
      head: [["Account Code", "Account Name", "Type", "Debit", "Credit", "Net Balance"]],
      body: exportRows.map((row) => [
        row["Account Code"],
        row["Account Name"],
        row.Type,
        row.Debit,
        row.Credit,
        row["Net Balance"],
      ]),
      foot: [["", "", "Totals", totalDebitDisplay, totalCreditDisplay, netBalanceDisplay]],
      styles: { fontSize: 9 },
      headStyles: { fillColor: [30, 41, 59] },
    });

    doc.save(`trial-balance-${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  const handlePrint = () => {
    if (exportRows.length === 0) {
      return;
    }

    const reportWindow = window.open("", "_blank", "width=1200,height=800");
    if (!reportWindow) {
      return;
    }

    const rowsHtml = exportRows
      .map(
        (row) => `<tr>
          <td>${row["Account Code"]}</td>
          <td>${row["Account Name"]}</td>
          <td>${row.Type}</td>
          <td style="text-align:right;">${row.Debit}</td>
          <td style="text-align:right;">${row.Credit}</td>
          <td style="text-align:right;">${row["Net Balance"]}</td>
        </tr>`
      )
      .join("");

    reportWindow.document.write(`
      <html>
        <head>
          <title>${buildReportTitle()}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 24px; color: #0f172a; }
            h1 { margin: 0 0 6px; font-size: 24px; }
            p { margin: 0 0 16px; color: #475569; }
            table { width: 100%; border-collapse: collapse; margin-top: 16px; }
            th, td { border: 1px solid #cbd5e1; padding: 8px 10px; font-size: 12px; }
            th { background: #e2e8f0; text-align: left; }
            tfoot td { font-weight: 700; }
          </style>
        </head>
        <body>
          <h1>${buildReportTitle()}</h1>
          <p>Generated ${new Date().toLocaleString()}</p>
          <table>
            <thead>
              <tr>
                <th>Account Code</th>
                <th>Account Name</th>
                <th>Type</th>
                <th>Debit</th>
                <th>Credit</th>
                <th>Net Balance</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
            <tfoot>
              <tr>
                <td colspan="3">Totals</td>
                <td style="text-align:right;">${totalDebitDisplay}</td>
                <td style="text-align:right;">${totalCreditDisplay}</td>
                <td style="text-align:right;">${netBalanceDisplay}</td>
              </tr>
            </tfoot>
          </table>
        </body>
      </html>
    `);
    reportWindow.document.close();
    reportWindow.focus();
    reportWindow.print();
  };

  return (
    <div className="inv-table-wrap">
      <div className="inv-toolbar">
        <div className="inv-toolbar-left">
          <div className="inv-toolbar-title">Trial Balance</div>
          <div className="inv-toolbar-sub">Account Journal Reporting</div>
        </div>
        <div className="inv-toolbar-right">
          <div className="inv-stats-pill">
            <ImStatsBars style={{ width: 13, height: 13 }} />
            <span>{filtered.length} Accounts</span>
          </div>
          <div className="inv-search-wrap">
            <input className="inv-search" type="text" placeholder="Search accounts..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </div>
        </div>
      </div>

      <div className="inv-mobile-filter-panel" style={{ backgroundColor: "#f8fafc", padding: "20px", borderRadius: "12px", margin: "16px", border: "1px solid #e2e8f0" }}>
        <div className="inv-mobile-detail-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "12px", marginBottom: "12px" }}>
          <div><label style={{ fontSize: "13px", fontWeight: 500, color: "#64748b", marginBottom: "6px", display: "block" }}>From Date</label><input type="date" className="input dbColor" value={fromDate} onChange={(e) => setFromDate(e.target.value)} style={{ width: "100%" }} /></div>
          <div><label style={{ fontSize: "13px", fontWeight: 500, color: "#64748b", marginBottom: "6px", display: "block" }}>To Date</label><input type="date" className="input dbColor" value={toDate} onChange={(e) => setToDate(e.target.value)} style={{ width: "100%" }} /></div>
          <div><label style={{ fontSize: "13px", fontWeight: 500, color: "#64748b", marginBottom: "6px", display: "block" }}>Fund</label><select className="select dbColor" value={fundId} onChange={(e) => setFundId(e.target.value)} style={{ width: "100%" }}><option value="">All Funds</option>{funds.map((f) => <option key={f.id} value={f.id}>{f.fundName || f.fundCode || `Fund ${f.id}`}</option>)}</select></div>
        </div>
        <div className="inv-mobile-report-actions" style={{ display: "flex", gap: "12px", justifyContent: "flex-end", flexWrap: "wrap" }}>
          <button className="inv-action-btn inv-action-btn-secondary" type="button" onClick={handleCsvExport} disabled={loading || exportRows.length === 0}><FaFileCsv /><span>CSV</span></button>
          <button className="inv-action-btn inv-action-btn-secondary" type="button" onClick={handlePdfExport} disabled={loading || exportRows.length === 0}><FaFilePdf /><span>PDF</span></button>
          <button className="inv-action-btn inv-action-btn-neutral" type="button" onClick={handlePrint} disabled={loading || exportRows.length === 0}><FaPrint /><span>Print</span></button>
          <button className="inv-action-btn inv-action-btn-primary" type="button" onClick={onReset} disabled={loading}><span>Reset</span></button>
          <button className="inv-btn-create" onClick={onRun} disabled={loading}><span className="inv-btn-create-icon">+</span>{loading ? "Running..." : "Run Report"}</button>
        </div>
      </div>

      <div className="inv-mobile-stats-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "15px", marginBottom: "20px", padding: "0 16px" }}>
        <SummaryCard label={fundId ? `Total Debit (${selectedCurrencyCode})` : "Total Debit"} value={totalDebitDisplay} color="#2563eb" />
        <SummaryCard label={fundId ? `Total Credit (${selectedCurrencyCode})` : "Total Credit"} value={totalCreditDisplay} color="#7c3aed" />
        <SummaryCard label={fundId ? `Net Balance (${selectedCurrencyCode})` : "Net Balance"} value={netBalanceDisplay} color={Math.abs(totals.debit - totals.credit) < 0.01 ? "#16a34a" : "#dc2626"} />
      </div>

      {validationError && <div style={{ color: "#ef4444", margin: "0 16px 10px" }}>{validationError}</div>}
      {error && <div style={{ color: "#ef4444", margin: "0 16px 10px" }}>{error}</div>}

      <DataTable data={filtered} columns={columns} rowKey="accountCode" loading={loading} emptyMessage="No results found" />
      <div className="inv-mobile-compact-grid inv-mobile-triple-grid" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 12, padding: "14px 16px 18px" }}>
        <div className="inv-stats-pill" style={{ justifyContent: "space-between" }}><span>Total Debit</span><strong>{totalDebitDisplay}</strong></div>
        <div className="inv-stats-pill" style={{ justifyContent: "space-between" }}><span>Total Credit</span><strong>{totalCreditDisplay}</strong></div>
        <div className="inv-stats-pill" style={{ justifyContent: "space-between" }}><span>Net Balance</span><strong>{netBalanceDisplay}</strong></div>
      </div>
    </div>
  );
}

function SummaryCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div style={{ backgroundColor: "#f8fafc", padding: "15px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
      <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "5px" }}>{label}</div>
      <div style={{ fontSize: "20px", fontWeight: "bold", color }}>{value}</div>
    </div>
  );
}
