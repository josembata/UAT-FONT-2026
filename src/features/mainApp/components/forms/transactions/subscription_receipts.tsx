import { useEffect, useState } from "react";
import { ImStatsBars } from "react-icons/im";
import useSubscriptions from "../../../hooks/transactions/useSubscriptions";
import { Badge, DataTable, SearchInput, StatsPill, TableContainer, type Column } from "../shared/DataTable";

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
  const [searchTerm, setSearchTerm] = useState("");

  const filteredData = params.rows.filter(row =>
    Object.values(row).some(value => value?.toString().toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const totalCount = params.rows.length;
  const visibleCount = filteredData.length;
  const totalReceived = filteredData.reduce((sum, r) => sum + r.amountReceived, 0);

  const formatCurrency = (amount: number, currencyCode?: string | null) => new Intl.NumberFormat('en-US', { style: 'currency', currency: currencyCode || 'USD', minimumFractionDigits: 2 }).format(amount);
  const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  const columns: Column<ReceiptRow>[] = [
    { key: "receiptNumber", label: "Receipt #", sortable: true, render: (value) => <strong>{value}</strong> },
    { key: "subscriptionReference", label: "Subscription", sortable: true },
    { key: "receiptDate", label: "Receipt Date", sortable: true, render: (value) => value ? formatDate(String(value)) : "-" },
    { key: "amountReceived", label: "Amount", sortable: true, align: "right", render: (value, row) => <span style={{ color: '#10b981', fontWeight: 700 }}>{formatCurrency(Number(value || 0), row.currencyCode)}</span> },
    { key: "payerName", label: "Payer", sortable: true, render: (value) => value || "-" },
    { key: "fundName", label: "Fund", sortable: true, render: (value) => value || "-" },
    { key: "bankReference", label: "Bank Ref", render: (value) => value ? <Badge variant="info">{String(value)}</Badge> : "-" },
    {
      key: "actions",
      label: "Actions",
      align: "center",
      render: (_, row) => (
        <button type="button" className="inv-icon-btn inv-icon-btn-secondary" title="Download Receipt" onClick={() => void params.onDownloadReceipt(row.id)}>
          PDF
        </button>
      ),
    },
  ];

  return (
    <div className="inv-table-wrap">
      <TableContainer
        title="Subscription Receipts"
        subtitle="Downloaded receipt register for completed subscription cash acknowledgements."
        stats={<StatsPill><ImStatsBars style={{ fontSize: '15px' }} /><span>{visibleCount} of {totalCount} Receipts</span></StatsPill>}
        actions={<SearchInput value={searchTerm} onChange={setSearchTerm} placeholder="Search receipts..." />}
      >
        <div style={{ backgroundColor: '#f0fdf4', padding: '12px 15px', borderRadius: '8px', marginBottom: '15px', border: '1px solid #bbf7d0' }}>
          <span style={{ fontWeight: 600, color: '#166534' }}>Total Received: {formatCurrency(totalReceived)}</span>
        </div>
        <DataTable
          data={filteredData}
          columns={columns}
          rowKey="id"
          loading={params.loading}
          emptyMessage="No results found"
        />
      </TableContainer>
    </div>
  );
}
