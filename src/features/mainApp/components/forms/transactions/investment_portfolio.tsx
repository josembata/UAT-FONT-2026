import { useState } from "react";
import Overlay from "../overlay";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import '../table.css';
import { RiDeleteBin5Line } from "react-icons/ri";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { ImStatsBars } from "react-icons/im";
import { FaCheckCircle, FaTimesCircle, FaChartPie, FaPlus, /*FaBuilding ,*/ FaCalendarAlt, /*FaPercentage*/ } from "react-icons/fa";

// ================= TYPES =================
interface InvestmentRow {
  id: number;
  instrument_name: string;
  instrument_type: string;
  issuer: string;
  purchase_date: string;
  purchase_amount: number;
  maturity_date: string | null;
  expected_return_rate: number;
  current_valuation: number;
  shariah_compliant: boolean;
  shariah_certificate: string | null;
  investment_status: "ACTIVE" | "MATURED" | "SOLD" | "IMPAIRED";
  fund_name: string;
  remarks: string | null;
  created_at: string;
}

interface FormProps {
  params: { form: boolean; setForm: (arg: boolean) => void };
}

interface DataProps {
  params: {
    dummyData_from_API: InvestmentRow[];
    setForm: (arg: boolean) => void;
    form: boolean;
    filterStatus: string;
    setFilterStatus: (val: string) => void;
  };
}

// Sample funds
const sampleFunds = [
  { id: 1, name: "Alpha Growth Fund" },
  { id: 2, name: "Global Equity Fund" },
  { id: 3, name: "Fixed Income Fund" },
];

// Shariah-compliant instrument types only
const instrumentTypes = [
  { value: "SUKUK", label: "Sukuk (Islamic Bond)" },
  { value: "EQUITY", label: "Shariah-Compliant Equity" },
  { value: "MURABAHA", label: "Murabaha (Cost-Plus Financing)" },
  { value: "IJARA", label: "Ijara (Lease)" },
  { value: "MUDARABA", label: "Mudaraba (Profit Sharing)" },
  { value: "MUSHARAKA", label: "Musharaka (Joint Venture)" },
  { value: "REAL_ESTATE", label: "Shariah-Compliant Real Estate" },
  { value: "COMMODITY", label: "Shariah-Compliant Commodity" },
];

// ================= MAIN =================
export default function InvestmentPortfolio() {
  const dummyData_from_API: InvestmentRow[] = [
    {
      id: 1,
      instrument_name: "Sukuk Al Ijara 2024",
      instrument_type: "SUKUK",
      issuer: "Islamic Development Bank",
      purchase_date: "2024-01-15",
      purchase_amount: 500000,
      maturity_date: "2026-12-31",
      expected_return_rate: 8.5,
      current_valuation: 525000,
      shariah_compliant: true,
      shariah_certificate: "SC-2024-001",
      investment_status: "ACTIVE",
      fund_name: "Alpha Growth Fund",
      remarks: "Quarterly profit distribution",
      created_at: "2024-01-15T00:00:00Z"
    },
    {
      id: 2,
      instrument_name: "Shariah Equity Fund A",
      instrument_type: "EQUITY",
      issuer: "ABC Islamic Asset Management",
      purchase_date: "2024-02-10",
      purchase_amount: 350000,
      maturity_date: null,
      expected_return_rate: 12.0,
      current_valuation: 378000,
      shariah_compliant: true,
      shariah_certificate: "SC-2024-045",
      investment_status: "ACTIVE",
      fund_name: "Alpha Growth Fund",
      remarks: "Screened quarterly for compliance",
      created_at: "2024-02-10T00:00:00Z"
    },
    {
      id: 3,
      instrument_name: "Murabaha Commodity Deal",
      instrument_type: "MURABAHA",
      issuer: "Dubai Islamic Bank",
      purchase_date: "2023-09-05",
      purchase_amount: 250000,
      maturity_date: "2024-09-05",
      expected_return_rate: 7.25,
      current_valuation: 262500,
      shariah_compliant: true,
      shariah_certificate: "SC-2023-089",
      investment_status: "ACTIVE",
      fund_name: "Fixed Income Fund",
      remarks: "1-year tenor",
      created_at: "2023-09-05T00:00:00Z"
    },
    {
      id: 4,
      instrument_name: "Ijara Real Estate Fund",
      instrument_type: "IJARA",
      issuer: "Al Rajhi Capital",
      purchase_date: "2023-06-20",
      purchase_amount: 750000,
      maturity_date: "2025-06-20",
      expected_return_rate: 9.0,
      current_valuation: 810000,
      shariah_compliant: true,
      shariah_certificate: "SC-2023-056",
      investment_status: "ACTIVE",
      fund_name: "Global Equity Fund",
      remarks: "Commercial real estate portfolio",
      created_at: "2023-06-20T00:00:00Z"
    },
    {
      id: 5,
      instrument_name: "Sukuk Al Mudaraba 2023",
      instrument_type: "SUKUK",
      issuer: "Saudi Aramco",
      purchase_date: "2023-03-01",
      purchase_amount: 400000,
      maturity_date: "2024-03-01",
      expected_return_rate: 6.5,
      current_valuation: 426000,
      shariah_compliant: true,
      shariah_certificate: "SC-2023-012",
      investment_status: "MATURED",
      fund_name: "Alpha Growth Fund",
      remarks: "Successfully matured and redeemed",
      created_at: "2023-03-01T00:00:00Z"
    },
    {
      id: 6,
      instrument_name: "Musharaka Project Finance",
      instrument_type: "MUSHARAKA",
      issuer: "Qatar Islamic Bank",
      purchase_date: "2024-03-15",
      purchase_amount: 600000,
      maturity_date: "2027-03-15",
      expected_return_rate: 10.5,
      current_valuation: 615000,
      shariah_compliant: true,
      shariah_certificate: "SC-2024-078",
      investment_status: "ACTIVE",
      fund_name: "Balanced Portfolio Fund",
      remarks: "Infrastructure project",
      created_at: "2024-03-15T00:00:00Z"
    },
  ];

  const [form, setForm] = useState<boolean>(false);
  const [filterStatus, setFilterStatus] = useState<string>("all");

  return (
    <div style={{ position: 'relative' }}>
      <Data params={{ dummyData_from_API, form, setForm, filterStatus, setFilterStatus }} />
      <Form params={{ form, setForm }} />
    </div>
  );
}

// ================= DATA TABLE =================
function Data({ params }: DataProps) {
  const [sortField, setSortField] = useState<keyof InvestmentRow>("purchase_date");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [searchTerm, setSearchTerm] = useState("");

  const handleSortClick = (field: keyof InvestmentRow) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const SortIcon = ({ field }: { field: keyof InvestmentRow }) => {
    if (sortField !== field)
      return <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} />;
    return sortDirection === "asc" ? (
      <FaArrowUpLong style={{ marginLeft: 5 }} />
    ) : (
      <FaArrowDownLong style={{ marginLeft: 5 }} />
    );
  };

  const filteredData = params.dummyData_from_API.filter((row) => {
    const matchesSearch = 
      row.instrument_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      row.issuer.toLowerCase().includes(searchTerm.toLowerCase()) ||
      row.fund_name.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = params.filterStatus === "all" || row.investment_status === params.filterStatus;
    
    return matchesSearch && matchesStatus;
  });

  const sortedData = [...filteredData].sort((a, b) => {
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

  const totalCount = params.dummyData_from_API.length;
  const visibleCount = filteredData.length;

  // Calculate summary statistics
  const activeInvestments = filteredData.filter(i => i.investment_status === "ACTIVE");
  const totalInvested = activeInvestments.reduce((sum, i) => sum + i.purchase_amount, 0);
  const totalCurrentValue = activeInvestments.reduce((sum, i) => sum + i.current_valuation, 0);
  const totalProfit = totalCurrentValue - totalInvested;
  const profitPercentage = totalInvested > 0 ? (totalProfit / totalInvested) * 100 : 0;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "—";
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getStatusBadge = (status: string) => {
    switch(status) {
      case "ACTIVE": return <span className="is-active" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><FaCheckCircle /> Active</span>;
      case "MATURED": return <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#3b82f6' }}><FaCalendarAlt /> Matured</span>;
      case "SOLD": return <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#8b5cf6' }}>Sold</span>;
      case "IMPAIRED": return <span className="is-deactive" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><FaTimesCircle /> Impaired</span>;
      default: return status;
    }
  };

  const getInstrumentTypeLabel = (type: string) => {
    return instrumentTypes.find(t => t.value === type)?.label || type;
  };

  return (
    <div className="table-container">
      {/* Header */}
      <div className="top-sub-container-left">
        <h2 className="heading">
          <span>Investment Portfolio (Shariah-Compliant Only)</span>
          <span className="gradient-line"></span>
          <span className="data-stats">
            <ImStatsBars style={{ fontSize: '15px' }} />
            <span>{visibleCount} of {totalCount} Investments</span>
          </span>
        </h2>

        <div className="top-sub-container-right">
          <Button params={{ form: params.form, setForm: params.setForm }} />

          <div className="table-search">
            <input
              type="text"
              placeholder="Search investments..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
        gap: '15px', 
        marginBottom: '20px',
        padding: '0 5px'
      }}>
        <div style={{ backgroundColor: '#f8fafc', padding: '15px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '5px' }}>Total Invested (Active)</div>
          <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#3b82f6' }}>{formatCurrency(totalInvested)}</div>
        </div>
        <div style={{ backgroundColor: '#f8fafc', padding: '15px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '5px' }}>Current Valuation</div>
          <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#8b5cf6' }}>{formatCurrency(totalCurrentValue)}</div>
        </div>
        <div style={{ backgroundColor: '#f8fafc', padding: '15px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '5px' }}>Unrealized Profit/Loss</div>
          <div style={{ fontSize: '22px', fontWeight: 'bold', color: totalProfit >= 0 ? '#10b981' : '#ef4444' }}>
            {totalProfit >= 0 ? '+' : ''}{formatCurrency(totalProfit)}
          </div>
        </div>
        <div style={{ backgroundColor: '#f8fafc', padding: '15px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '5px' }}>Return %</div>
          <div style={{ fontSize: '22px', fontWeight: 'bold', color: profitPercentage >= 0 ? '#10b981' : '#ef4444' }}>
            {profitPercentage >= 0 ? '+' : ''}{profitPercentage.toFixed(2)}%
          </div>
        </div>
      </div>

      {/* Status Filter */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '15px', padding: '0 5px', flexWrap: 'wrap' }}>
        <button onClick={() => params.setFilterStatus("all")} className={params.filterStatus === "all" ? "submit pbColor lColor1" : "submit"} style={{ padding: '6px 15px', fontSize: '13px' }}>
          All
        </button>
        <button onClick={() => params.setFilterStatus("ACTIVE")} className={params.filterStatus === "ACTIVE" ? "submit pbColor lColor1" : "submit"} style={{ padding: '6px 15px', fontSize: '13px' }}>
          Active ({params.dummyData_from_API.filter(i => i.investment_status === "ACTIVE").length})
        </button>
        <button onClick={() => params.setFilterStatus("MATURED")} className={params.filterStatus === "MATURED" ? "submit pbColor lColor1" : "submit"} style={{ padding: '6px 15px', fontSize: '13px' }}>
          Matured
        </button>
        <button onClick={() => params.setFilterStatus("SOLD")} className={params.filterStatus === "SOLD" ? "submit pbColor lColor1" : "submit"} style={{ padding: '6px 15px', fontSize: '13px' }}>
          Sold
        </button>
      </div>

      {/* Table */}
      <table className="table">
        <thead>
          <tr className="th-row">
            <th onClick={() => handleSortClick("instrument_name")} className="round-top-left-corner">Instrument <SortIcon field="instrument_name" /></th>
            <th onClick={() => handleSortClick("instrument_type")}>Type <SortIcon field="instrument_type" /></th>
            <th onClick={() => handleSortClick("issuer")}>Issuer <SortIcon field="issuer" /></th>
            <th onClick={() => handleSortClick("fund_name")}>Fund <SortIcon field="fund_name" /></th>
            <th onClick={() => handleSortClick("purchase_amount")}>Invested <SortIcon field="purchase_amount" /></th>
            <th onClick={() => handleSortClick("current_valuation")}>Current Value <SortIcon field="current_valuation" /></th>
            <th>Return</th>
            <th onClick={() => handleSortClick("maturity_date")}>Maturity <SortIcon field="maturity_date" /></th>
            <th onClick={() => handleSortClick("shariah_compliant")}>Shariah <SortIcon field="shariah_compliant" /></th>
            <th onClick={() => handleSortClick("investment_status")}>Status <SortIcon field="investment_status" /></th>
            <th className="round-top-right-corner">Actions</th>
          </tr>
        </thead>
        <tbody>
          {sortedData.map((row) => {
            const profit = row.current_valuation - row.purchase_amount;
            const returnPct = (profit / row.purchase_amount) * 100;
            
            return (
              <tr key={row.id} className="td-row">
                <td><strong>{row.instrument_name}</strong></td>
                <td>{getInstrumentTypeLabel(row.instrument_type)}</td>
                <td>{row.issuer}</td>
                <td>{row.fund_name}</td>
                <td>{formatCurrency(row.purchase_amount)}</td>
                <td>{formatCurrency(row.current_valuation)}</td>
                <td style={{ color: profit >= 0 ? '#10b981' : '#ef4444', fontWeight: 500 }}>
                  {profit >= 0 ? '+' : ''}{returnPct.toFixed(2)}%
                </td>
                <td>{formatDate(row.maturity_date)}</td>
                <td style={{ textAlign: 'center' }}>
                  {row.shariah_compliant ? (
                    <span title={`Certificate: ${row.shariah_certificate}`} style={{ color: '#10b981', fontSize: '18px' }}>
                      <FaCheckCircle />
                    </span>
                  ) : (
                    <span style={{ color: '#ef4444', fontSize: '18px' }}>
                      <FaTimesCircle />
                    </span>
                  )}
                </td>
                <td>{getStatusBadge(row.investment_status)}</td>
                <td>
                  <div className="actions-column">
                    <span className="action-button" title="Edit"><HiOutlinePencilSquare /></span>
                    <span className="action-button" title="Delete"><RiDeleteBin5Line /></span>
                  </div>
                </td>
              </tr>
            );
          })}
          {sortedData.length === 0 && (
            <tr><td colSpan={11} className="no-results">No investments found</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

// ================= FORM =================
function Form({ params }: FormProps) {
  const [formData, setFormData] = useState({
    instrument_name: "",
    instrument_type: "",
    issuer: "",
    fund_id: "",
    purchase_date: "",
    purchase_amount: "",
    maturity_date: "",
    expected_return_rate: "",
    current_valuation: "",
    shariah_compliant: true,
    shariah_certificate: "",
    investment_status: "ACTIVE",
    remarks: "",
  });

  const [errors, setErrors] = useState<any>({});

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setFormData({ ...formData, [name]: type === "checkbox" ? checked : value });
  };

  const validate = () => {
    const newErrors: any = {};
    if (!formData.instrument_name.trim()) newErrors.instrument_name = "Instrument name required";
    if (!formData.instrument_type) newErrors.instrument_type = "Instrument type required";
    if (!formData.issuer.trim()) newErrors.issuer = "Issuer required";
    if (!formData.fund_id) newErrors.fund_id = "Fund required";
    if (!formData.purchase_date) newErrors.purchase_date = "Purchase date required";
    if (!formData.purchase_amount || Number(formData.purchase_amount) <= 0) newErrors.purchase_amount = "Valid amount required";
    if (formData.shariah_compliant && !formData.shariah_certificate.trim()) {
      newErrors.shariah_certificate = "Certificate number required for Shariah-compliant investments";
    }
    return newErrors;
  };

  const handleSubmit = () => {
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    console.log("VALID DATA:", formData);
    setFormData({
      instrument_name: "", instrument_type: "", issuer: "", fund_id: "",
      purchase_date: "", purchase_amount: "", maturity_date: "", expected_return_rate: "",
      current_valuation: "", shariah_compliant: true, shariah_certificate: "",
      investment_status: "ACTIVE", remarks: "",
    });
    setErrors({});
    params.setForm(false);
  };

  return (
    <section style={params.form ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" } : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }}>
      <form className="form" onSubmit={(e) => e.preventDefault()}>
        <h3 style={{ marginBottom: '20px', textAlign: 'center', color: '#333' }}>
          <FaChartPie style={{ marginRight: '8px' }} />
          Add Shariah-Compliant Investment
        </h3>

        <div className="form-section-title">Instrument Details</div>
        
        <div className="formRow">
          <label className="label">Instrument Name *</label>
          <input className="input dbColor" name="instrument_name" value={formData.instrument_name} onChange={handleChange} placeholder="e.g., Sukuk Al Ijara 2024" />
        </div>
        <div style={{ width: "100%", display: 'flex' }}>{errors.instrument_name && <span className="error">{errors.instrument_name}</span>}</div>

        <div className="formRow">
          <label className="label">Instrument Type *</label>
          <select className="select dbColor" name="instrument_type" value={formData.instrument_type} onChange={handleChange}>
            <option value="">Select Type</option>
            {instrumentTypes.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>
        <div style={{ width: "100%", display: 'flex' }}>{errors.instrument_type && <span className="error">{errors.instrument_type}</span>}</div>

        <div className="formRow">
          <label className="label">Issuer *</label>
          <input className="input dbColor" name="issuer" value={formData.issuer} onChange={handleChange} placeholder="e.g., Islamic Development Bank" />
        </div>
        <div style={{ width: "100%", display: 'flex' }}>{errors.issuer && <span className="error">{errors.issuer}</span>}</div>

        <div className="form-section-title">Investment Details</div>

        <div className="formRow">
          <label className="label">Fund *</label>
          <select className="select dbColor" name="fund_id" value={formData.fund_id} onChange={handleChange}>
            <option value="">Select Fund</option>
            {sampleFunds.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </div>
        <div style={{ width: "100%", display: 'flex' }}>{errors.fund_id && <span className="error">{errors.fund_id}</span>}</div>

        <div className="formRow">
          <label className="label">Purchase Date *</label>
          <input type="date" className="input dbColor" name="purchase_date" value={formData.purchase_date} onChange={handleChange} />
        </div>
        <div style={{ width: "100%", display: 'flex' }}>{errors.purchase_date && <span className="error">{errors.purchase_date}</span>}</div>

        <div className="formRow">
          <label className="label">Purchase Amount *</label>
          <input type="number" className="input dbColor" name="purchase_amount" value={formData.purchase_amount} onChange={handleChange} min="0" step="0.01" placeholder="0.00" />
        </div>
        <div style={{ width: "100%", display: 'flex' }}>{errors.purchase_amount && <span className="error">{errors.purchase_amount}</span>}</div>

        <div className="formRow">
          <label className="label">Maturity Date</label>
          <input type="date" className="input dbColor" name="maturity_date" value={formData.maturity_date} onChange={handleChange} />
        </div>

        <div className="formRow">
          <label className="label">Expected Return Rate (%)</label>
          <input type="number" className="input dbColor" name="expected_return_rate" value={formData.expected_return_rate} onChange={handleChange} min="0" step="0.01" placeholder="0.00" />
        </div>

        <div className="formRow">
          <label className="label">Current Valuation</label>
          <input type="number" className="input dbColor" name="current_valuation" value={formData.current_valuation} onChange={handleChange} min="0" step="0.01" placeholder="0.00" />
        </div>

        <div className="form-section-title">Shariah Compliance (Required)</div>

        <div className="formRow">
          <label className="label">Shariah Compliant</label>
          <input type="checkbox" name="shariah_compliant" checked={formData.shariah_compliant} onChange={handleChange} className="checkbox" />
        </div>

        <div className="formRow">
          <label className="label">Certificate Number *</label>
          <input className="input dbColor" name="shariah_certificate" value={formData.shariah_certificate} onChange={handleChange} placeholder="e.g., SC-2024-001" />
        </div>
        <div style={{ width: "100%", display: 'flex' }}>{errors.shariah_certificate && <span className="error">{errors.shariah_certificate}</span>}</div>

        <div className="form-section-title">Additional Information</div>

        <div className="formRow">
          <label className="label">Status</label>
          <select className="select dbColor" name="investment_status" value={formData.investment_status} onChange={handleChange}>
            <option value="ACTIVE">Active</option>
            <option value="MATURED">Matured</option>
            <option value="SOLD">Sold</option>
            <option value="IMPAIRED">Impaired</option>
          </select>
        </div>

        <div className="formRow">
          <label className="label">Remarks</label>
          <textarea className="input dbColor" name="remarks" value={formData.remarks} onChange={handleChange} rows={3} placeholder="Additional notes..." />
        </div>

        <div className="formRowSubmit">
          <button className="submit pbColor lColor1" type="button" onClick={handleSubmit}>Add Investment</button>
          <button className="submit lColor1 cancel-button" type="button" onClick={() => params.setForm(false)}>Cancel</button>
        </div>
      </form>
      <div onClick={() => params.setForm(false)}><Overlay /></div>
    </section>
  );
}

function Button({ params }: FormProps) {
  return <button onClick={() => params.setForm(!params.form)} className="submit-btn"><FaPlus style={{ marginRight: '6px' }} />Add Investment</button>;
}

const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, transition: "all 0.3s ease-out" };