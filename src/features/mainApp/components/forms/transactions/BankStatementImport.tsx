import { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import { ImStatsBars } from "react-icons/im";
import "../table.css";
import useSubscriptions, { type CreateSubscriptionDTO } from "../../../hooks/transactions/useSubscriptions";
import useTransactionOptions, {
  type InvestorAccountOption,
  type PaymentMethodOption,
  type TransactionStatusOption,
} from "../../../hooks/transactions/useTransactionOptions";

interface ImportRow {
  rowNumber: number;
  transactionReference: string;
  accountNumber: string;
  fundHint: string;
  dealingDate: string;
  tradeDate: string;
  settlementDate: string;
  amountSubscribed: number;
  receivedAmount: number;
  paymentMethodLabel: string;
  remarks: string;
  matchedAccount: InvestorAccountOption | null;
  matchedStatus: TransactionStatusOption | null;
  matchedPaymentMethod: PaymentMethodOption | null;
  validationErrors: string[];
}

interface ImportSummary {
  successCount: number;
  failureCount: number;
  bankTransactionCreatedCount: number;
  autoMatchedCount: number;
  existingLinkedCount: number;
  skippedBankTransactionCount: number;
  messages: string[];
}

interface TransactionOptionsState {
  funds: Array<{ id: number; fundCode?: string; fundName?: string }>;
  investorAccounts: InvestorAccountOption[];
  transactionStatuses: TransactionStatusOption[];
  paymentMethods: PaymentMethodOption[];
}

export default function BankStatementImport() {
  const { createSubscription } = useSubscriptions();
  const { fetchOptions, loading: loadingOptions, error: optionsError } = useTransactionOptions();
  const [options, setOptions] = useState<TransactionOptionsState>({ funds: [], investorAccounts: [], transactionStatuses: [], paymentMethods: [] });
  const [selectedFileName, setSelectedFileName] = useState("");
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [defaults, setDefaults] = useState({ statusId: "", paymentMethodId: "" });
  const [parseError, setParseError] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [showOnlyValid, setShowOnlyValid] = useState(false);

  useEffect(() => {
    void fetchOptions().then((data) => {
      setOptions({
        funds: data.funds,
        investorAccounts: data.investorAccounts,
        transactionStatuses: data.transactionStatuses,
        paymentMethods: data.paymentMethods,
      });

      const submittedStatus = data.transactionStatuses.find((status) => [status.statusCode, status.statusName].some((value) => String(value || "").toUpperCase() === "SUBMITTED"));
      const pendingStatus = data.transactionStatuses.find((status) => [status.statusCode, status.statusName].some((value) => String(value || "").toUpperCase() === "PENDING"));
      const defaultStatus = submittedStatus || pendingStatus || data.transactionStatuses[0];
      const defaultMethod = data.paymentMethods[0];

      setDefaults({
        statusId: defaultStatus ? String(defaultStatus.id) : "",
        paymentMethodId: defaultMethod ? String(defaultMethod.id) : "",
      });
    }).catch(() => undefined);
  }, []);

  const validRows = useMemo(() => rows.filter((row) => row.validationErrors.length === 0), [rows]);

  const filteredRows = useMemo(() => {
    return rows.filter((row) => {
      const matchesSearch = [row.transactionReference, row.accountNumber, row.fundHint, row.remarks].join(" ").toLowerCase().includes(searchTerm.toLowerCase());
      const matchesValidity = !showOnlyValid || row.validationErrors.length === 0;
      return matchesSearch && matchesValidity;
    });
  }, [rows, searchTerm, showOnlyValid]);

  const totalAmount = validRows.reduce((sum, row) => sum + row.amountSubscribed, 0);

  const revalidateRows = (sourceRows: ImportRow[], nextDefaults = defaults) => {
    setRows(sourceRows.map((row) => validateImportRow(row, options, nextDefaults)));
  };

  const handleDefaultsChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const { name, value } = event.target;
    const nextDefaults = { ...defaults, [name]: value };
    setDefaults(nextDefaults);
    revalidateRows(rows, nextDefaults);
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setSelectedFileName(file.name);
    setParseError(null);
    setSummary(null);

    try {
      const parsedRows = await parseStatementFile(file, options, defaults);
      setRows(parsedRows);
    } catch (error) {
      setRows([]);
      setParseError(error instanceof Error ? error.message : "Failed to parse selected file");
    }
  };

  const handleImport = async () => {
    if (validRows.length === 0) {
      window.alert("No valid rows available for import.");
      return;
    }

    setIsImporting(true);
    const result: ImportSummary = {
      successCount: 0,
      failureCount: 0,
      bankTransactionCreatedCount: 0,
      autoMatchedCount: 0,
      existingLinkedCount: 0,
      skippedBankTransactionCount: 0,
      messages: [],
    };

    try {
      for (const row of validRows) {
        try {
          const subscription = await createSubscription(buildSubscriptionPayload(row, defaults));
          result.successCount += 1;
          switch (subscription.bankTransactionSyncAction) {
            case "CREATED":
              result.bankTransactionCreatedCount += 1;
              break;
            case "AUTO_MATCHED":
              result.autoMatchedCount += 1;
              break;
            case "UPDATED_EXISTING":
              result.existingLinkedCount += 1;
              break;
            case "SKIPPED":
              result.skippedBankTransactionCount += 1;
              break;
            default:
              break;
          }
        } catch (error) {
          result.failureCount += 1;
          result.messages.push(`Row ${row.rowNumber}: ${getErrorMessage(error)}`);
        }
      }
      setSummary(result);
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="inv-table-wrap" style={{ padding: 16 }}>
      <div className="inv-toolbar">
        <div className="inv-toolbar-left">
          <div className="inv-toolbar-title">Bank Statement Import</div>
          <div className="inv-toolbar-sub">Transactions Intake</div>
        </div>

        <div className="inv-toolbar-right inv-mobile-toolbar-actions" style={{ gap: "10px", flexWrap: "wrap" }}>
          <div className="inv-stats-pill">
            <ImStatsBars style={{ width: 13, height: 13 }} />
            <span>{filteredRows.length} of {rows.length} parsed rows</span>
          </div>
          <button type="button" className="submit-btn" onClick={() => void handleImport()} disabled={isImporting || validRows.length === 0}>{isImporting ? "Importing..." : `Import ${validRows.length} Valid Rows`}</button>
          <div className="table-search"><input type="text" placeholder="Search parsed rows..." value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} /></div>
        </div>
      </div>

      <div className="inv-mobile-stats-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px", marginBottom: "18px" }}>
        <div style={summaryCardStyle}><div style={summaryLabelStyle}>Selected File</div><div style={summaryValueStyle}>{selectedFileName || "No file selected"}</div><div style={summarySubtleStyle}>Upload XLSX, XLS, or CSV bank statement data.</div></div>
        <div style={summaryCardStyle}><div style={summaryLabelStyle}>Valid Rows</div><div style={summaryValueStyle}>{validRows.length}</div><div style={summarySubtleStyle}>Rows ready to create subscriptions and auto-link bank transactions.</div></div>
        <div style={summaryCardStyle}><div style={summaryLabelStyle}>Invalid Rows</div><div style={summaryValueStyle}>{rows.length - validRows.length}</div><div style={summarySubtleStyle}>Resolve data mismatches before import.</div></div>
        <div style={summaryCardStyle}><div style={summaryLabelStyle}>Import Amount</div><div style={summaryValueStyle}>{formatCurrency(totalAmount)}</div><div style={summarySubtleStyle}>Aggregate cash inflow that will feed subscription and reconciliation records.</div></div>
      </div>

      <div className="inv-mobile-detail-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px", marginBottom: "18px" }}>
        <div>
          <label className="label">Statement File</label>
          <input type="file" className="input dbColor" accept=".xlsx,.xls,.csv" onChange={handleFileChange} />
        </div>
        <div>
          <label className="label">Default Transaction Status</label>
          <select className="select dbColor" name="statusId" value={defaults.statusId} onChange={handleDefaultsChange}>
            <option value="">Select Status</option>
            {options.transactionStatuses.map((status) => <option key={status.id} value={status.id}>{status.statusName || status.statusCode || `Status ${status.id}`}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Default Payment Method</label>
          <select className="select dbColor" name="paymentMethodId" value={defaults.paymentMethodId} onChange={handleDefaultsChange}>
            <option value="">Select Method</option>
            {options.paymentMethods.map((method) => <option key={method.id} value={method.id}>{method.methodName || method.methodCode || `Method ${method.id}`}</option>)}
          </select>
        </div>
        <div className="inv-mobile-filter-note-wrap" style={{ display: "flex", alignItems: "end" }}>
          <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "#334155" }}>
            <input type="checkbox" checked={showOnlyValid} onChange={(event) => setShowOnlyValid(event.target.checked)} />
            Show only valid rows
          </label>
        </div>
      </div>

      {(parseError || optionsError) && <div style={{ color: "#ef4444", marginBottom: "10px" }}>{parseError || optionsError}</div>}
      {loadingOptions && <div style={{ marginBottom: "10px", color: "#64748b" }}>Loading transaction options...</div>}

      {summary && (
        <div style={{ marginBottom: "12px", padding: "12px 16px", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "8px", color: "#0f172a" }}>
          <strong>Import complete.</strong>{" "}
          {summary.successCount} subscriptions created, {summary.bankTransactionCreatedCount} bank transactions created, {summary.autoMatchedCount} auto-matched, {summary.existingLinkedCount} linked to existing source records, {summary.skippedBankTransactionCount} skipped bank-transaction sync, {summary.failureCount} failed.
          {summary.messages.length > 0 ? ` ${summary.messages.join(" ")}` : ""}
        </div>
      )}

      <table className="table">
        <thead>
          <tr className="th-row">
            <th className="round-top-left-corner">Row</th>
            <th>Reference</th>
            <th>Account</th>
            <th>Fund</th>
            <th>Dates</th>
            <th style={{ textAlign: "right" }}>Amount</th>
            <th>Status</th>
            <th>Payment Method</th>
            <th className="round-top-right-corner">Validation</th>
          </tr>
        </thead>
        <tbody>
          {filteredRows.map((row) => (
            <tr key={`${row.rowNumber}-${row.transactionReference}`} className="td-row">
              <td>{row.rowNumber}</td>
              <td>{row.transactionReference}</td>
              <td>
                <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                  <span>{row.accountNumber}</span>
                  <span style={{ fontSize: "11px", color: "#64748b" }}>{row.matchedAccount?.investor?.displayName || "No matched investor"}</span>
                </div>
              </td>
              <td>{row.matchedAccount?.fund?.fundName || row.matchedAccount?.fund?.fundCode || row.fundHint || "-"}</td>
              <td>
                <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                  <span>Deal: {row.dealingDate || "-"}</span>
                  <span style={{ fontSize: "11px", color: "#64748b" }}>Trade: {row.tradeDate || "-"}</span>
                </div>
              </td>
              <td style={{ textAlign: "right" }}><strong>{formatCurrency(row.amountSubscribed)}</strong></td>
              <td>{row.matchedStatus?.statusName || row.matchedStatus?.statusCode || "-"}</td>
              <td>{row.matchedPaymentMethod?.methodName || row.matchedPaymentMethod?.methodCode || "-"}</td>
              <td><span className={row.validationErrors.length === 0 ? "is-active" : "is-deactive"}>{row.validationErrors.length === 0 ? "Ready" : row.validationErrors.join("; ")}</span></td>
            </tr>
          ))}
          {filteredRows.length === 0 && <tr><td colSpan={9} className="no-results">No parsed rows available</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

async function parseStatementFile(file: File, options: TransactionOptionsState, defaults: { statusId: string; paymentMethodId: string }) {
  const data = await file.arrayBuffer();
  const workbook = XLSX.read(data, { type: "array" });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) throw new Error("The selected file does not contain any worksheet.");

  const worksheet = workbook.Sheets[sheetName];
  const records = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, { defval: "" });
  if (records.length === 0) throw new Error("The selected file does not contain any data rows.");

  return records.map((record, index) => validateImportRow(mapRecordToImportRow(record, index + 2), options, defaults));
}

function mapRecordToImportRow(record: Record<string, unknown>, rowNumber: number): ImportRow {
  const transactionReference = stringValue(record, ["transaction reference", "transaction_reference", "reference", "ref", "txn ref", "txn reference"]);
  const accountNumber = stringValue(record, ["account number", "account_number", "account", "investor account", "account no", "accountno"]);
  const fundHint = stringValue(record, ["fund", "fund code", "fund name", "product"]);
  const rawDate = stringValue(record, ["dealing date", "deal date", "date", "transaction date", "value date"]);
  const rawTradeDate = stringValue(record, ["trade date", "trade_date"]);
  const rawSettlementDate = stringValue(record, ["settlement date", "settlement_date"]);
  const remarks = stringValue(record, ["remarks", "remark", "description", "memo", "narration"]);
  const paymentMethodLabel = stringValue(record, ["payment method", "payment_method", "payment"]);

  return {
    rowNumber,
    transactionReference: transactionReference || `BS-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}-${rowNumber}`,
    accountNumber,
    fundHint,
    dealingDate: normalizeDateValue(rawDate),
    tradeDate: normalizeDateValue(rawTradeDate || rawDate),
    settlementDate: normalizeDateValue(rawSettlementDate),
    amountSubscribed: numericValue(record, ["amount subscribed", "amount_subscribed", "amount", "subscription amount", "credit"]),
    receivedAmount: numericValue(record, ["received amount", "received_amount", "received", "cash received"]),
    paymentMethodLabel,
    remarks,
    matchedAccount: null,
    matchedStatus: null,
    matchedPaymentMethod: null,
    validationErrors: [],
  };
}

function validateImportRow(row: ImportRow, options: TransactionOptionsState, defaults: { statusId: string; paymentMethodId: string }): ImportRow {
  const matchedAccount = options.investorAccounts.find((account) => normalizeToken(account.accountNumber) === normalizeToken(row.accountNumber)) || null;
  const matchedStatus = resolveStatus(row, options.transactionStatuses, defaults.statusId);
  const matchedPaymentMethod = resolvePaymentMethod(row, options.paymentMethods, defaults.paymentMethodId);

  const validationErrors: string[] = [];
  if (!row.accountNumber) validationErrors.push("Missing account number");
  if (!matchedAccount) validationErrors.push("Account not found");
  if (row.fundHint && matchedAccount?.fund && !matchesToken(row.fundHint, matchedAccount.fund.fundCode, matchedAccount.fund.fundName)) validationErrors.push("Fund does not match account");
  if (!row.dealingDate) validationErrors.push("Missing dealing date");
  if (!row.tradeDate) validationErrors.push("Missing trade date");
  if (!(row.amountSubscribed > 0)) validationErrors.push("Amount must be greater than zero");
  if (!matchedStatus) validationErrors.push("Status not resolved");

  return {
    ...row,
    matchedAccount,
    matchedStatus,
    matchedPaymentMethod,
    validationErrors,
  };
}

function resolveStatus(row: ImportRow, statuses: TransactionStatusOption[], defaultStatusId: string) {
  const statusFromRow = statuses.find((status) => matchesToken(row.remarks, status.statusCode, status.statusName));
  if (statusFromRow) return statusFromRow;
  return statuses.find((status) => String(status.id) === defaultStatusId) || null;
}

function resolvePaymentMethod(row: ImportRow, methods: PaymentMethodOption[], defaultPaymentMethodId: string) {
  const methodFromRow = methods.find((method) => matchesToken(row.paymentMethodLabel, method.methodCode, method.methodName));
  if (methodFromRow) return methodFromRow;
  return methods.find((method) => String(method.id) === defaultPaymentMethodId) || null;
}

function buildSubscriptionPayload(row: ImportRow, defaults: { statusId: string; paymentMethodId: string }): CreateSubscriptionDTO {
  if (!row.matchedAccount || !row.matchedStatus) {
    throw new Error(`Row ${row.rowNumber} is not valid for import.`);
  }

  return {
    transactionReference: row.transactionReference,
    investorAccount: { id: row.matchedAccount.id },
    fund: { id: Number(row.matchedAccount.fund?.id) },
    dealingDate: row.dealingDate,
    tradeDate: row.tradeDate,
    settlementDate: row.settlementDate || undefined,
    amountSubscribed: row.amountSubscribed,
    paymentMethod: row.matchedPaymentMethod ? { id: row.matchedPaymentMethod.id } : defaults.paymentMethodId ? { id: Number(defaults.paymentMethodId) } : undefined,
    receivedAmount: row.receivedAmount > 0 ? row.receivedAmount : row.amountSubscribed,
    remarks: row.remarks || `Imported from bank statement row ${row.rowNumber}`,
  };
}

function stringValue(record: Record<string, unknown>, aliases: string[]) {
  const entry = Object.entries(record).find(([key]) => aliases.includes(normalizeHeader(key)));
  return entry ? String(entry[1] ?? "").trim() : "";
}

function numericValue(record: Record<string, unknown>, aliases: string[]) {
  const raw = stringValue(record, aliases);
  const normalized = raw.replace(/,/g, "");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

function normalizeHeader(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, " ").replace(/\s+/g, " ").trim();
}

function normalizeToken(value: string | null | undefined) {
  return String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function matchesToken(input: string | null | undefined, ...candidates: Array<string | null | undefined>) {
  const normalizedInput = normalizeToken(input);
  if (!normalizedInput) return false;
  return candidates.some((candidate) => normalizeToken(candidate) === normalizedInput);
}

function normalizeDateValue(value: string) {
  if (!value) return "";
  const numericDate = Number(value);
  if (Number.isFinite(numericDate) && value.trim() !== "") {
    const converted = XLSX.SSF.parse_date_code(numericDate);
    if (converted) {
      return `${converted.y}-${String(converted.m).padStart(2, "0")}-${String(converted.d).padStart(2, "0")}`;
    }
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 10);
}

function formatCurrency(value: number | null | undefined) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value || 0));
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  return "Import failed";
}

const summaryCardStyle: React.CSSProperties = { backgroundColor: "#f8fafc", padding: "16px", borderRadius: "10px", border: "1px solid #e2e8f0" };
const summaryLabelStyle: React.CSSProperties = { fontSize: "12px", color: "#64748b", marginBottom: "6px" };
const summaryValueStyle: React.CSSProperties = { fontSize: "20px", fontWeight: 700, color: "#0f172a", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" };
const summarySubtleStyle: React.CSSProperties = { fontSize: "12px", color: "#64748b", marginTop: "6px" };
