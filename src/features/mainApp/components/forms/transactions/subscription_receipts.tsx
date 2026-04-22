import { useEffect, useState } from "react";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import '../table.css';
import { ImStatsBars } from "react-icons/im";
import useSubscriptions from "../../../hooks/transactions/useSubscriptions";

interface ReceiptRow {
  id: number;
  receiptNumber: string;
  subscriptionReference: string;
  receiptDate: string;
  amountReceived: number;
  payerName: string | null;
  fundName: string | null;
  bankReference: string | null;
  currencyCode?: string | null;
}

interface DataProps {
  params: {
    rows: ReceiptRow[];
    loading: boolean;
    onDownloadReceipt: (id: number) => Promise<void>;
  };
}

export default function SubscriptionReceiptsForm() {
  const { subscriptions, loading, fetchSubscriptions, downloadSubscriptionReceiptPdf } = useSubscriptions();

  useEffect(() => {
    void fetchSubscriptions();
  }, []);

  const receiptRows: ReceiptRow[] = subscriptions.map((s) => ({
    id: s.id,
    receiptNumber: `SUB-RCP-${s.id}`,
    subscriptionReference: s.transactionReference || "-",
    receiptDate: s.tradeDate || s.dealingDate || s.submittedAt || "",
    amountReceived: Number(s.receivedAmount ?? s.amountSubscribed ?? 0),
    payerName: s.investorAccount?.investor?.displayName || null,
    fundName: s.fund?.fundName || s.fund?.fundCode || null,
    bankReference: s.transactionReference || null,
    currencyCode: s.fund?.baseCurrency?.currencyCode || null,
  }));

  return (
    <div style={{ position: 'relative' }}>
      <Data params={{ rows: receiptRows, loading, onDownloadReceipt: downloadSubscriptionReceiptPdf }} />
    </div>
  );
}

function Data({ params }: DataProps) {
  const [sortField, setSortField] = useState<keyof ReceiptRow>("receiptDate");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [searchTerm, setSearchTerm] = useState("");

  const handleSortClick = (field: keyof ReceiptRow) => {
    if (sortField === field) setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    else { setSortField(field); setSortDirection("asc"); }
  };

  const SortIcon = ({ field }: { field: keyof ReceiptRow }) => {
    if (sortField !== field) return <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} />;
    return sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;
  };

  const filteredData = params.rows.filter(row =>
    Object.values(row).some(value => value?.toString().toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const sortedData = [...filteredData].sort((a, b) => {
    const aValue = a[sortField];
    const bValue = b[sortField];
    if (typeof aValue === "string" && typeof bValue === "string") return sortDirection === "asc" ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
    if (typeof aValue === "number" && typeof bValue === "number") return sortDirection === "asc" ? aValue - bValue : bValue - aValue;
    return 0;
  });

  const totalCount = params.rows.length;
  const visibleCount = filteredData.length;
  const totalReceived = filteredData.reduce((sum, r) => sum + r.amountReceived, 0);

  const formatCurrency = (amount: number, currencyCode?: string | null) => new Intl.NumberFormat('en-US', { style: 'currency', currency: currencyCode || 'USD', minimumFractionDigits: 2 }).format(amount);
  const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

  return (
    <div className="table-container">
      <div className="top-sub-container-left">
        <h2 className="heading">
          <span>Subscription Receipts</span>
          <span className="gradient-line"></span>
          <span className="data-stats"><ImStatsBars style={{ fontSize: '15px' }} /><span>{visibleCount} of {totalCount} Receipts</span></span>
        </h2>
        <div className="top-sub-container-right">
          <div className="table-search"><input type="text" placeholder="Search receipts..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div>
        </div>
      </div>

      <div style={{ backgroundColor: '#f0fdf4', padding: '12px 15px', borderRadius: '8px', marginBottom: '15px', border: '1px solid #bbf7d0' }}>
        <span style={{ fontWeight: 600, color: '#166534' }}>Total Received: {formatCurrency(totalReceived)}</span>
      </div>

      <table className="table">
        <thead>
          <tr className="th-row">
            <th className="round-top-left-corner" onClick={() => handleSortClick("receiptNumber")}>Receipt # <SortIcon field="receiptNumber" /></th>
            <th onClick={() => handleSortClick("subscriptionReference")}>Subscription <SortIcon field="subscriptionReference" /></th>
            <th onClick={() => handleSortClick("receiptDate")}>Receipt Date <SortIcon field="receiptDate" /></th>
            <th onClick={() => handleSortClick("amountReceived")}>Amount <SortIcon field="amountReceived" /></th>
            <th onClick={() => handleSortClick("payerName")}>Payer <SortIcon field="payerName" /></th>
            <th>Fund</th>
            <th>Bank Ref</th>
            <th className="round-top-right-corner">Actions</th>
          </tr>
        </thead>
        <tbody>
          {sortedData.map((row) => (
            <tr key={row.id} className="td-row">
              <td><strong>{row.receiptNumber}</strong></td>
              <td>{row.subscriptionReference}</td>
              <td>{row.receiptDate ? formatDate(row.receiptDate) : "-"}</td>
              <td style={{ color: '#10b981', fontWeight: 600 }}>{formatCurrency(row.amountReceived, row.currencyCode)}</td>
              <td>{row.payerName || "-"}</td>
              <td>{row.fundName || "-"}</td>
              <td><code style={{ fontSize: '11px' }}>{row.bankReference || "-"}</code></td>
              <td>
                <div className="actions-column">
                  <button
                    type="button"
                    className="submit pbColor lColor1"
                    style={{ padding: "3px 8px", width: "auto", fontSize: "11px" }}
                    onClick={() => void params.onDownloadReceipt(row.id)}
                  >
                    Download PDF
                  </button>
                </div>
              </td>
            </tr>
          ))}
          {sortedData.length === 0 && <tr><td colSpan={8} className="no-results">{params.loading ? "Loading..." : "No results found"}</td></tr>}
        </tbody>
      </table>
    </div>
  );
}