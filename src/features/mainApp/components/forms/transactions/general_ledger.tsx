import { useState } from "react";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import '../table.css';
import { ImStatsBars } from "react-icons/im";
import { FaBook, FaCheckCircle, FaClock, FaTimesCircle,} from "react-icons/fa";

// ================= TYPES =================
interface LedgerEntryRow {
  id: number;
  entry_date: string;
  transaction_type: string;
  transaction_reference: string;
  description: string;
  account_code: string;
  account_name: string;
  debit_amount: number;
  credit_amount: number;
  posted_by: string;
  posted_at: string;
  posting_status: "DRAFT" | "POSTED" | "REVERSED";
  fund_name: string;
}

interface AccountSummary {
  account_code: string;
  account_name: string;
  account_type: "ASSET" | "LIABILITY" | "EQUITY" | "INCOME" | "EXPENSE";
  opening_balance: number;
  total_debits: number;
  total_credits: number;
  closing_balance: number;
}

interface DataProps {
  params: {
    ledgerEntries: LedgerEntryRow[];
    accountSummaries: AccountSummary[];
    filterAccount: string;
    setFilterAccount: (val: string) => void;
    filterType: string;
    setFilterType: (val: string) => void;
    filterStatus: string;
    setFilterStatus: (val: string) => void;
  };
}

// Sample Chart of Accounts
const chartOfAccounts = [
  { code: "1001", name: "CRDB Bank Account", type: "ASSET" },
  { code: "1002", name: "NMB Bank Account", type: "ASSET" },
  { code: "1101", name: "Investment Portfolio - Sukuk", type: "ASSET" },
  { code: "1102", name: "Investment Portfolio - Equity", type: "ASSET" },
  { code: "2001", name: "Investor Equity - Subscriptions", type: "EQUITY" },
  { code: "2002", name: "Investor Equity - Redemptions", type: "EQUITY" },
  { code: "3001", name: "Management Fee Income", type: "INCOME" },
  { code: "3002", name: "Performance Fee Income", type: "INCOME" },
  { code: "3003", name: "Profit from Investments", type: "INCOME" },
  { code: "4001", name: "Trustee Fees", type: "EXPENSE" },
  { code: "4002", name: "Custody Fees", type: "EXPENSE" },
  { code: "4003", name: "Audit Fees", type: "EXPENSE" },
  { code: "4004", name: "Administrative Expenses", type: "EXPENSE" },
];

// Sample Ledger Entries
const sampleLedgerEntries: LedgerEntryRow[] = [
  // Subscription entries (Double-entry)
  { id: 1, entry_date: "2024-04-10", transaction_type: "SUBSCRIPTION", transaction_reference: "SUB-2024-001", description: "Subscription - John Doe", account_code: "1001", account_name: "CRDB Bank Account", debit_amount: 50000, credit_amount: 0, posted_by: "System", posted_at: "2024-04-10T10:00:00Z", posting_status: "POSTED", fund_name: "Alpha Growth Fund" },
  { id: 2, entry_date: "2024-04-10", transaction_type: "SUBSCRIPTION", transaction_reference: "SUB-2024-001", description: "Subscription - John Doe", account_code: "2001", account_name: "Investor Equity - Subscriptions", debit_amount: 0, credit_amount: 50000, posted_by: "System", posted_at: "2024-04-10T10:00:00Z", posting_status: "POSTED", fund_name: "Alpha Growth Fund" },
  
  { id: 3, entry_date: "2024-04-10", transaction_type: "SUBSCRIPTION", transaction_reference: "SUB-2024-002", description: "Subscription - ABC Ltd", account_code: "1002", account_name: "NMB Bank Account", debit_amount: 100000, credit_amount: 0, posted_by: "System", posted_at: "2024-04-10T10:15:00Z", posting_status: "POSTED", fund_name: "Alpha Growth Fund" },
  { id: 4, entry_date: "2024-04-10", transaction_type: "SUBSCRIPTION", transaction_reference: "SUB-2024-002", description: "Subscription - ABC Ltd", account_code: "2001", account_name: "Investor Equity - Subscriptions", debit_amount: 0, credit_amount: 100000, posted_by: "System", posted_at: "2024-04-10T10:15:00Z", posting_status: "POSTED", fund_name: "Alpha Growth Fund" },
  
  // Redemption entries
  { id: 5, entry_date: "2024-04-11", transaction_type: "REDEMPTION", transaction_reference: "RED-2024-001", description: "Redemption - John Doe", account_code: "2002", account_name: "Investor Equity - Redemptions", debit_amount: 31469, credit_amount: 0, posted_by: "System", posted_at: "2024-04-11T08:30:00Z", posting_status: "POSTED", fund_name: "Alpha Growth Fund" },
  { id: 6, entry_date: "2024-04-11", transaction_type: "REDEMPTION", transaction_reference: "RED-2024-001", description: "Redemption - John Doe", account_code: "1001", account_name: "CRDB Bank Account", debit_amount: 0, credit_amount: 31469, posted_by: "System", posted_at: "2024-04-11T08:30:00Z", posting_status: "POSTED", fund_name: "Alpha Growth Fund" },
  
  // Investment Purchase
  { id: 7, entry_date: "2024-04-12", transaction_type: "INVESTMENT", transaction_reference: "INV-2024-001", description: "Purchase - Sukuk Al Ijara 2024", account_code: "1101", account_name: "Investment Portfolio - Sukuk", debit_amount: 500000, credit_amount: 0, posted_by: "Abdillah Suleiman", posted_at: "2024-04-12T09:00:00Z", posting_status: "POSTED", fund_name: "Alpha Growth Fund" },
  { id: 8, entry_date: "2024-04-12", transaction_type: "INVESTMENT", transaction_reference: "INV-2024-001", description: "Purchase - Sukuk Al Ijara 2024", account_code: "1001", account_name: "CRDB Bank Account", debit_amount: 0, credit_amount: 500000, posted_by: "Abdillah Suleiman", posted_at: "2024-04-12T09:00:00Z", posting_status: "POSTED", fund_name: "Alpha Growth Fund" },
  
  // Income Received (Profit from Sukuk)
  { id: 9, entry_date: "2024-04-13", transaction_type: "INCOME", transaction_reference: "INC-2024-001", description: "Profit Distribution - Sukuk Al Ijara", account_code: "1001", account_name: "CRDB Bank Account", debit_amount: 12500, credit_amount: 0, posted_by: "System", posted_at: "2024-04-13T10:00:00Z", posting_status: "DRAFT", fund_name: "Alpha Growth Fund" },
  { id: 10, entry_date: "2024-04-13", transaction_type: "INCOME", transaction_reference: "INC-2024-001", description: "Profit Distribution - Sukuk Al Ijara", account_code: "3003", account_name: "Profit from Investments", debit_amount: 0, credit_amount: 12500, posted_by: "System", posted_at: "2024-04-13T10:00:00Z", posting_status: "DRAFT", fund_name: "Alpha Growth Fund" },
  
  // Expense - Trustee Fees
  { id: 11, entry_date: "2024-04-14", transaction_type: "EXPENSE", transaction_reference: "EXP-2024-001", description: "Trustee Fees - April 2024", account_code: "4001", account_name: "Trustee Fees", debit_amount: 2500, credit_amount: 0, posted_by: "Jane Doe", posted_at: "2024-04-14T11:00:00Z", posting_status: "POSTED", fund_name: "Alpha Growth Fund" },
  { id: 12, entry_date: "2024-04-14", transaction_type: "EXPENSE", transaction_reference: "EXP-2024-001", description: "Trustee Fees - April 2024", account_code: "1001", account_name: "CRDB Bank Account", debit_amount: 0, credit_amount: 2500, posted_by: "Jane Doe", posted_at: "2024-04-14T11:00:00Z", posting_status: "POSTED", fund_name: "Alpha Growth Fund" },
];

// Generate account summaries from ledger entries
const generateAccountSummaries = (entries: LedgerEntryRow[]): AccountSummary[] => {
  const summaries: AccountSummary[] = [];
  
  chartOfAccounts.forEach(account => {
    const accountEntries = entries.filter(e => e.account_code === account.code && e.posting_status === "POSTED");
    const totalDebits = accountEntries.reduce((sum, e) => sum + e.debit_amount, 0);
    const totalCredits = accountEntries.reduce((sum, e) => sum + e.credit_amount, 0);
    const openingBalance = 0; // Would come from previous period
    
    let closingBalance = openingBalance;
    if (account.type === "ASSET" || account.type === "EXPENSE") {
      closingBalance = openingBalance + totalDebits - totalCredits;
    } else {
      closingBalance = openingBalance + totalCredits - totalDebits;
    }
    
    if (totalDebits > 0 || totalCredits > 0) {
      summaries.push({
        account_code: account.code,
        account_name: account.name,
        account_type: account.type as any,
        opening_balance: openingBalance,
        total_debits: totalDebits,
        total_credits: totalCredits,
        closing_balance: closingBalance,
      });
    }
  });
  
  return summaries;
};

// ================= MAIN =================
export default function GeneralLedger() {
  const [filterAccount, setFilterAccount] = useState<string>("all");
  const [filterType, setFilterType] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [ledgerEntries] = useState<LedgerEntryRow[]>(sampleLedgerEntries);
  
  const accountSummaries = generateAccountSummaries(ledgerEntries);

  return (
    <div style={{ position: 'relative' }}>
      <Data 
        params={{ 
          ledgerEntries, 
          accountSummaries,
          filterAccount, 
          setFilterAccount,
          filterType,
          setFilterType,
          filterStatus,
          setFilterStatus
        }} 
      />
    </div>
  );
}

// ================= DATA TABLE =================
function Data({ params }: DataProps) {
  const [sortField, setSortField] = useState<keyof LedgerEntryRow>("entry_date");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [searchTerm, setSearchTerm] = useState("");
  const [viewMode, setViewMode] = useState<"ledger" | "trial_balance">("ledger");

  const handleSortClick = (field: keyof LedgerEntryRow) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const SortIcon = ({ field }: { field: keyof LedgerEntryRow }) => {
    if (sortField !== field)
      return <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} />;
    return sortDirection === "asc" ? (
      <FaArrowUpLong style={{ marginLeft: 5 }} />
    ) : (
      <FaArrowDownLong style={{ marginLeft: 5 }} />
    );
  };

  const filteredEntries = params.ledgerEntries.filter((row) => {
    const matchesSearch = 
      row.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      row.transaction_reference.toLowerCase().includes(searchTerm.toLowerCase()) ||
      row.account_name.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesAccount = params.filterAccount === "all" || row.account_code === params.filterAccount;
    const matchesType = params.filterType === "all" || row.transaction_type === params.filterType;
    const matchesStatus = params.filterStatus === "all" || row.posting_status === params.filterStatus;
    
    return matchesSearch && matchesAccount && matchesType && matchesStatus;
  });

  const sortedEntries = [...filteredEntries].sort((a, b) => {
    const aValue = a[sortField];
    const bValue = b[sortField];
    if (typeof aValue === "string" && typeof bValue === "string") {
      return sortDirection === "asc" ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
    }
    if (typeof aValue === "number" && typeof bValue === "number") {
      return sortDirection === "asc" ? aValue - bValue : bValue - aValue;
    }
    return 0;
  });

  const totalDebits = filteredEntries.reduce((sum, e) => sum + e.debit_amount, 0);
  const totalCredits = filteredEntries.reduce((sum, e) => sum + e.credit_amount, 0);
  const draftCount = params.ledgerEntries.filter(e => e.posting_status === "DRAFT").length;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric'
    });
  };

  const getStatusBadge = (status: string) => {
    switch(status) {
      case "POSTED": return <span className="is-active" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><FaCheckCircle /> Posted</span>;
      case "DRAFT": return <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#f59e0b' }}><FaClock /> Draft</span>;
      case "REVERSED": return <span className="is-deactive" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><FaTimesCircle /> Reversed</span>;
      default: return status;
    }
  };

  const getAccountTypeColor = (type: string) => {
    switch(type) {
      case "ASSET": return "#3b82f6";
      case "LIABILITY": return "#f59e0b";
      case "EQUITY": return "#10b981";
      case "INCOME": return "#8b5cf6";
      case "EXPENSE": return "#ef4444";
      default: return "#64748b";
    }
  };

  return (
    <div className="table-container">
      {/* Header */}
      <div className="top-sub-container-left">
        <h2 className="heading">
          <span>General Ledger</span>
          <span className="gradient-line"></span>
          <span className="data-stats">
            <ImStatsBars style={{ fontSize: '15px' }} />
            <span>{filteredEntries.length} Entries</span>
          </span>
        </h2>

        <div className="top-sub-container-right">
          <div style={{ display: 'flex', gap: '10px' }}>
            <button 
              className={viewMode === "ledger" ? "submit pbColor lColor1" : "submit"}
              onClick={() => setViewMode("ledger")}
              style={{ padding: '8px 16px' }}
            >
              <FaBook style={{ marginRight: '6px' }} />
              Ledger
            </button>
            <button 
              className={viewMode === "trial_balance" ? "submit pbColor lColor1" : "submit"}
              onClick={() => setViewMode("trial_balance")}
              style={{ padding: '8px 16px' }}
            >
              <ImStatsBars style={{ marginRight: '6px' }} />
              Trial Balance
            </button>
          </div>
          <div className="table-search">
            <input type="text" placeholder="Search ledger..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </div>
        </div>
      </div>

      {/* Draft Alert */}
      {draftCount > 0 && (
        <div style={{
          backgroundColor: '#fef3c7', padding: '12px 16px', borderRadius: '8px',
          marginBottom: '15px', border: '1px solid #fbbf24', display: 'flex', alignItems: 'center', gap: '10px'
        }}>
          <FaClock style={{ color: '#d97706', fontSize: '18px' }} />
          <span style={{ color: '#92400e', fontWeight: 500 }}>
            {draftCount} journal {draftCount === 1 ? 'entry' : 'entries'} in draft status - pending posting
          </span>
        </div>
      )}

      {/* Filters */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '15px', padding: '0 5px', flexWrap: 'wrap' }}>
        <select className="select dbColor" value={params.filterAccount} onChange={(e) => params.setFilterAccount(e.target.value)}
          style={{ padding: '6px 15px', fontSize: '13px', width: 'auto' }}>
          <option value="all">All Accounts</option>
          {chartOfAccounts.map(acc => <option key={acc.code} value={acc.code}>{acc.code} - {acc.name}</option>)}
        </select>

        <select className="select dbColor" value={params.filterType} onChange={(e) => params.setFilterType(e.target.value)}
          style={{ padding: '6px 15px', fontSize: '13px', width: 'auto' }}>
          <option value="all">All Types</option>
          <option value="SUBSCRIPTION">Subscriptions</option>
          <option value="REDEMPTION">Redemptions</option>
          <option value="INVESTMENT">Investments</option>
          <option value="INCOME">Income</option>
          <option value="EXPENSE">Expenses</option>
        </select>

        <select className="select dbColor" value={params.filterStatus} onChange={(e) => params.setFilterStatus(e.target.value)}
          style={{ padding: '6px 15px', fontSize: '13px', width: 'auto' }}>
          <option value="all">All Status</option>
          <option value="POSTED">Posted</option>
          <option value="DRAFT">Draft</option>
          <option value="REVERSED">Reversed</option>
        </select>
      </div>

      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '15px', marginBottom: '20px', padding: '0 5px' }}>
        <div style={{ backgroundColor: '#f8fafc', padding: '15px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '5px' }}>Total Debits</div>
          <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#3b82f6' }}>{formatCurrency(totalDebits)}</div>
        </div>
        <div style={{ backgroundColor: '#f8fafc', padding: '15px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '5px' }}>Total Credits</div>
          <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#10b981' }}>{formatCurrency(totalCredits)}</div>
        </div>
        <div style={{ backgroundColor: '#f8fafc', padding: '15px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '5px' }}>Difference</div>
          <div style={{ fontSize: '20px', fontWeight: 'bold', color: totalDebits === totalCredits ? '#10b981' : '#ef4444' }}>
            {formatCurrency(totalDebits - totalCredits)}
          </div>
        </div>
      </div>

      {/* Trial Balance View */}
      {viewMode === "trial_balance" && (
        <div>
          <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#333', marginBottom: '15px' }}>Trial Balance</h3>
          <table className="table">
            <thead>
              <tr className="th-row">
                <th className="round-top-left-corner">Account Code</th>
                <th>Account Name</th>
                <th>Type</th>
                <th>Debit</th>
                <th>Credit</th>
                <th className="round-top-right-corner">Balance</th>
              </tr>
            </thead>
            <tbody>
              {params.accountSummaries.map((account) => (
                <tr key={account.account_code} className="td-row">
                  <td><strong>{account.account_code}</strong></td>
                  <td>{account.account_name}</td>
                  <td><span style={{ color: getAccountTypeColor(account.account_type), fontWeight: 500 }}>{account.account_type}</span></td>
                  <td style={{ color: '#3b82f6' }}>{account.total_debits > 0 ? formatCurrency(account.total_debits) : '-'}</td>
                  <td style={{ color: '#10b981' }}>{account.total_credits > 0 ? formatCurrency(account.total_credits) : '-'}</td>
                  <td style={{ fontWeight: 600, color: account.closing_balance >= 0 ? '#10b981' : '#ef4444' }}>
                    {account.closing_balance >= 0 ? '' : '-'}{formatCurrency(Math.abs(account.closing_balance))}
                  </td>
                </tr>
              ))}
              <tr className="td-row" style={{ backgroundColor: '#f8fafc', fontWeight: 'bold' }}>
                <td colSpan={3} style={{ textAlign: 'right' }}>TOTAL:</td>
                <td style={{ color: '#3b82f6' }}>{formatCurrency(params.accountSummaries.reduce((sum, a) => sum + a.total_debits, 0))}</td>
                <td style={{ color: '#10b981' }}>{formatCurrency(params.accountSummaries.reduce((sum, a) => sum + a.total_credits, 0))}</td>
                <td></td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* Ledger View */}
      {viewMode === "ledger" && (
        <div>
          <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#333', marginBottom: '15px' }}>Journal Entries</h3>
          <table className="table">
            <thead>
              <tr className="th-row">
                <th onClick={() => handleSortClick("entry_date")} className="round-top-left-corner">Date <SortIcon field="entry_date" /></th>
                <th onClick={() => handleSortClick("transaction_type")}>Type <SortIcon field="transaction_type" /></th>
                <th onClick={() => handleSortClick("transaction_reference")}>Reference <SortIcon field="transaction_reference" /></th>
                <th onClick={() => handleSortClick("description")}>Description <SortIcon field="description" /></th>
                <th onClick={() => handleSortClick("account_name")}>Account <SortIcon field="account_name" /></th>
                <th onClick={() => handleSortClick("debit_amount")}>Debit <SortIcon field="debit_amount" /></th>
                <th onClick={() => handleSortClick("credit_amount")}>Credit <SortIcon field="credit_amount" /></th>
                <th onClick={() => handleSortClick("posting_status")}>Status <SortIcon field="posting_status" /></th>
                <th className="round-top-right-corner">Fund</th>
              </tr>
            </thead>
            <tbody>
              {sortedEntries.map((row) => (
                <tr key={row.id} className="td-row" style={{ backgroundColor: row.posting_status === "DRAFT" ? '#fefce8' : 'transparent' }}>
                  <td>{formatDate(row.entry_date)}</td>
                  <td>
                    <span style={{
                      display: 'inline-block', padding: '2px 8px', borderRadius: '4px',
                      backgroundColor: 
                        row.transaction_type === "SUBSCRIPTION" ? '#dbeafe' :
                        row.transaction_type === "REDEMPTION" ? '#fee2e2' :
                        row.transaction_type === "INVESTMENT" ? '#e0e7ff' :
                        row.transaction_type === "INCOME" ? '#d1fae5' :
                        '#fef3c7',
                      color:
                        row.transaction_type === "SUBSCRIPTION" ? '#1e40af' :
                        row.transaction_type === "REDEMPTION" ? '#991b1b' :
                        row.transaction_type === "INVESTMENT" ? '#3730a3' :
                        row.transaction_type === "INCOME" ? '#065f46' :
                        '#92400e',
                      fontSize: '11px', fontWeight: 600
                    }}>
                      {row.transaction_type}
                    </span>
                  </td>
                  <td><code style={{ fontSize: '11px' }}>{row.transaction_reference}</code></td>
                  <td>{row.description}</td>
                  <td>
                    <div>
                      <div style={{ fontWeight: 500 }}>{row.account_code}</div>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>{row.account_name}</div>
                    </div>
                  </td>
                  <td style={{ color: '#3b82f6', fontWeight: row.debit_amount > 0 ? 600 : 400 }}>
                    {row.debit_amount > 0 ? formatCurrency(row.debit_amount) : '-'}
                  </td>
                  <td style={{ color: '#10b981', fontWeight: row.credit_amount > 0 ? 600 : 400 }}>
                    {row.credit_amount > 0 ? formatCurrency(row.credit_amount) : '-'}
                  </td>
                  <td>{getStatusBadge(row.posting_status)}</td>
                  <td>{row.fund_name}</td>
                </tr>
              ))}
              {sortedEntries.length === 0 && (
                <tr><td colSpan={9} className="no-results">No ledger entries found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Accounting Equation Check */}
      <div style={{
        marginTop: '20px', padding: '15px', borderRadius: '8px',
        backgroundColor: totalDebits === totalCredits ? '#f0fdf4' : '#fef2f2',
        border: `1px solid ${totalDebits === totalCredits ? '#bbf7d0' : '#fecaca'}`
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {totalDebits === totalCredits ? (
            <FaCheckCircle style={{ color: '#10b981', fontSize: '20px' }} />
          ) : (
            <FaTimesCircle style={{ color: '#ef4444', fontSize: '20px' }} />
          )}
          <span style={{ fontWeight: 600, color: totalDebits === totalCredits ? '#166534' : '#991b1b' }}>
            Accounting Equation: Debits {formatCurrency(totalDebits)} = Credits {formatCurrency(totalCredits)}
            {totalDebits !== totalCredits && ` (Difference: ${formatCurrency(Math.abs(totalDebits - totalCredits))})`}
          </span>
        </div>
        <div style={{ fontSize: '13px', color: '#64748b', marginTop: '8px' }}>
          Assets + Expenses = Liabilities + Equity + Income
        </div>
      </div>
    </div>
  );
}