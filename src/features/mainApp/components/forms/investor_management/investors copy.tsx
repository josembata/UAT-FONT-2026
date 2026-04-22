import { useState } from "react";
import Overlay from "../overlay";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import { RiDeleteBin5Line } from "react-icons/ri";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { ImStatsBars } from "react-icons/im";
import "../table.css";

// ================= TYPES =================
interface InvestorRow {
  id: number;
  investor_code: string;
  investor_type_name: string;
  display_name: string;
  email: string | null;
  mobile_number: string | null;
  kyc_status_name: string;
  investor_status_name: string;
  is_pep: boolean;
  created_at: string;
}

interface FormProps {
  params: { form: boolean; setForm: (arg: boolean) => void };
}

interface DataProps {
  params: {
    dummyData_from_API: InvestorRow[];
    form: boolean;
    setForm: (arg: boolean) => void;
  };
}

// Sample data for dropdowns
const sampleInvestorTypes = [
  { id: 1, name: "Individual" },
  { id: 2, name: "Corporate" },
  { id: 3, name: "Institutional" },
];

const sampleCountries = [
  { id: 1, name: "Tanzania" },
  { id: 2, name: "Kenya" },
  { id: 3, name: "Uganda" },
  { id: 4, name: "United States" },
];

const sampleKycStatuses = [
  { id: 1, name: "Pending" },
  { id: 2, name: "Verified" },
  { id: 3, name: "Rejected" },
];

const sampleInvestorStatuses = [
  { id: 1, name: "Active" },
  { id: 2, name: "Inactive" },
  { id: 3, name: "Suspended" },
];

const sampleRiskCategories = [
  { id: 1, name: "Low Risk" },
  { id: 2, name: "Medium Risk" },
  { id: 3, name: "High Risk" },
];

// ================= MAIN =================
export default function InvestorsForm() {
  const dummyData_from_API: InvestorRow[] = [
    {
      id: 1,
      investor_code: "INV001",
      investor_type_name: "Individual",
      display_name: "John Doe",
      email: "john@gmail.com",
      mobile_number: "0712345678",
      kyc_status_name: "Verified",
      investor_status_name: "Active",
      is_pep: false,
      created_at: "2024-01-01T00:00:00Z",
    },
    {
      id: 2,
      investor_code: "INV002",
      investor_type_name: "Corporate",
      display_name: "ABC Ltd",
      email: "info@abc.com",
      mobile_number: "0788888888",
      kyc_status_name: "Pending",
      investor_status_name: "Active",
      is_pep: true,
      created_at: "2024-01-15T00:00:00Z",
    },
    {
      id: 3,
      investor_code: "INV003",
      investor_type_name: "Individual",
      display_name: "Jane Smith",
      email: "jane@example.com",
      mobile_number: "0755555555",
      kyc_status_name: "Verified",
      investor_status_name: "Suspended",
      is_pep: false,
      created_at: "2024-02-01T00:00:00Z",
    },
  ];

  const [form, setForm] = useState<boolean>(false);

  return (
    <div style={{ position: "relative" }}>
      <Data params={{ dummyData_from_API, form, setForm }} />
      <Form params={{ form, setForm }} />
    </div>
  );
}

// ================= DATA TABLE =================
function Data({ params }: DataProps) {
  const [sortField, setSortField] = useState<keyof InvestorRow>("display_name");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterKyc, setFilterKyc] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");

  const handleSortClick = (field: keyof InvestorRow) => {
    if (sortField === field) setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    else { setSortField(field); setSortDirection("asc"); }
  };

  const SortIcon = ({ field }: { field: keyof InvestorRow }) => {
    if (sortField !== field) return <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} />;
    return sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;
  };

  const filteredData = params.dummyData_from_API.filter(row => {
    const matchesSearch = Object.values(row).some(value =>
      value?.toString().toLowerCase().includes(searchTerm.toLowerCase())
    );
    const matchesKyc = filterKyc === "all" || row.kyc_status_name === filterKyc;
    const matchesStatus = filterStatus === "all" || row.investor_status_name === filterStatus;
    return matchesSearch && matchesKyc && matchesStatus;
  });

  const sortedData = [...filteredData].sort((a, b) => {
    const aValue = a[sortField];
    const bValue = b[sortField];
    if (typeof aValue === "string" && typeof bValue === "string") {
      return sortDirection === "asc" ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
    }
    if (typeof aValue === "boolean" && typeof bValue === "boolean") {
      return sortDirection === "asc" ? Number(aValue) - Number(bValue) : Number(bValue) - Number(aValue);
    }
    return 0;
  });

  const totalCount = params.dummyData_from_API.length;
  const visibleCount = filteredData.length;

  return (
    <div className="table-container">
      <div className="top-sub-container-left">
        <h2 className="heading">
          <span>Investors</span>
          <span className="gradient-line"></span>
          <span className="data-stats">
            <ImStatsBars style={{ fontSize: "15px" }} />
            <span>{visibleCount} of {totalCount} Investors</span>
          </span>
        </h2>

        <div className="top-sub-container-right">
          <Button params={{ form: params.form, setForm: params.setForm }} />
          <div className="table-search">
            <input type="text" placeholder="Search investors..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '15px', padding: '0 5px', flexWrap: 'wrap' }}>
        <select className="select dbColor" value={filterKyc} onChange={(e) => setFilterKyc(e.target.value)} style={{ padding: '6px 15px', fontSize: '13px', width: 'auto' }}>
          <option value="all">All KYC Status</option>
          {sampleKycStatuses.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
        </select>
        <select className="select dbColor" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} style={{ padding: '6px 15px', fontSize: '13px', width: 'auto' }}>
          <option value="all">All Investor Status</option>
          {sampleInvestorStatuses.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
        </select>
      </div>

      <table className="table">
        <thead>
          <tr className="th-row">
            <th className="round-top-left-corner" onClick={() => handleSortClick("investor_code")}>Code <SortIcon field="investor_code" /></th>
            <th onClick={() => handleSortClick("investor_type_name")}>Type <SortIcon field="investor_type_name" /></th>
            <th onClick={() => handleSortClick("display_name")}>Display Name <SortIcon field="display_name" /></th>
            <th onClick={() => handleSortClick("email")}>Email <SortIcon field="email" /></th>
            <th onClick={() => handleSortClick("mobile_number")}>Phone <SortIcon field="mobile_number" /></th>
            <th onClick={() => handleSortClick("kyc_status_name")}>KYC <SortIcon field="kyc_status_name" /></th>
            <th onClick={() => handleSortClick("investor_status_name")}>Status <SortIcon field="investor_status_name" /></th>
            <th onClick={() => handleSortClick("is_pep")}>PEP <SortIcon field="is_pep" /></th>
            <th className="round-top-right-corner">Actions</th>
          </tr>
        </thead>
        <tbody>
          {sortedData.map((row) => (
            <tr key={row.id} className="td-row">
              <td><strong>{row.investor_code}</strong></td>
              <td>{row.investor_type_name}</td>
              <td>{row.display_name}</td>
              <td>{row.email || "-"}</td>
              <td>{row.mobile_number || "-"}</td>
              <td><span className={row.kyc_status_name === "Verified" ? "is-active" : "is-deactive"}>{row.kyc_status_name}</span></td>
              <td><span className={row.investor_status_name === "Active" ? "is-active" : "is-deactive"}>{row.investor_status_name}</span></td>
              <td>{row.is_pep ? "⚠️ Yes" : "No"}</td>
              <td>
                <div className="actions-column">
                  <span className="action-button" title="Delete"><RiDeleteBin5Line /></span>
                  <span className="action-button" title="Edit"><HiOutlinePencilSquare /></span>
                </div>
              </td>
            </tr>
          ))}
          {sortedData.length === 0 && <tr><td colSpan={9} className="no-results">No results found</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

// ================= FORM =================
function Form({ params }: FormProps) {
  const [investorType, setInvestorType] = useState<"individual" | "corporate">("individual");
  
  const [formData, setFormData] = useState({
    investor_code: "",
    investor_type_id: "",
    first_name: "",
    middle_name: "",
    last_name: "",
    company_name: "",
    display_name: "",
    gender: "",
    date_of_birth: "",
    date_of_incorporation: "",
    country_of_residence_id: "",
    nationality_id: "",
    tax_identification_no: "",
    mobile_number: "",
    alternate_phone: "",
    email: "",
    website: "",
    physical_address: "",
    postal_address: "",
    city: "",
    postal_code: "",
    kyc_status_id: "",
    investor_status_id: "",
    risk_category_id: "",
    is_pep: false,
    is_sanctioned: false,
    source_of_funds: "",
    occupation: "",
    employer_name: "",
  });

  const [errors, setErrors] = useState<any>({});

  const handleChange = (e: any) => {
    const { name, value, type, checked } = e.target;
    setFormData({ ...formData, [name]: type === "checkbox" ? checked : value });
    
    if (name === "investor_type_id") {
      const typeId = Number(value);
      setInvestorType(typeId === 1 ? "individual" : "corporate");
    }
    
    // Auto-generate display name
    if (name === "first_name" || name === "last_name" || name === "company_name") {
      setTimeout(() => {
        let displayName = "";
        if (investorType === "individual") {
          const firstName = name === "first_name" ? value : formData.first_name;
          const lastName = name === "last_name" ? value : formData.last_name;
          displayName = `${firstName} ${lastName}`.trim();
        } else {
          displayName = name === "company_name" ? value : formData.company_name;
        }
        setFormData(prev => ({ ...prev, display_name: displayName }));
      }, 10);
    }
  };

  const validate = () => {
    const newErrors: any = {};
    
    if (!formData.investor_code.trim()) newErrors.investor_code = "Investor code required";
    if (!formData.investor_type_id) newErrors.investor_type_id = "Investor type required";
    
    if (investorType === "individual") {
      if (!formData.first_name.trim()) newErrors.first_name = "First name required";
      if (!formData.last_name.trim()) newErrors.last_name = "Last name required";
    } else {
      if (!formData.company_name.trim()) newErrors.company_name = "Company name required";
    }
    
    if (!formData.display_name.trim()) newErrors.display_name = "Display name required";
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = "Invalid email";
    
    return newErrors;
  };

  const handleSubmit = () => {
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) { setErrors(validationErrors); return; }
    
    console.log("VALID DATA:", formData);
    
    setFormData({
      investor_code: "", investor_type_id: "", first_name: "", middle_name: "", last_name: "",
      company_name: "", display_name: "", gender: "", date_of_birth: "", date_of_incorporation: "",
      country_of_residence_id: "", nationality_id: "", tax_identification_no: "", mobile_number: "",
      alternate_phone: "", email: "", website: "", physical_address: "", postal_address: "",
      city: "", postal_code: "", kyc_status_id: "", investor_status_id: "", risk_category_id: "",
      is_pep: false, is_sanctioned: false, source_of_funds: "", occupation: "", employer_name: "",
    });
    setErrors({});
    params.setForm(false);
  };

  return (
    <section style={params.form ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" } : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }}>
      <form className="form" onSubmit={(e) => e.preventDefault()}>
        <h3 style={{ marginBottom: '20px', textAlign: 'center', color: '#333' }}>Create Investor</h3>
        
        <div className="form-section-title">Basic Information</div>
        
        <div className="formRow">
          <label className="label">Investor Code *</label>
          <input name="investor_code" value={formData.investor_code} onChange={handleChange} className="input dbColor" maxLength={50} />
        </div>
        <div style={{ width: "100%", display: 'flex' }}>{errors.investor_code && <span className="error">{errors.investor_code}</span>}</div>

        <div className="formRow">
          <label className="label">Investor Type *</label>
          <select name="investor_type_id" value={formData.investor_type_id} onChange={handleChange} className="select dbColor">
            <option value="">Select Type</option>
            {sampleInvestorTypes.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
        <div style={{ width: "100%", display: 'flex' }}>{errors.investor_type_id && <span className="error">{errors.investor_type_id}</span>}</div>

        {investorType === "individual" ? (
          <>
            <div className="form-section-title">Individual Details</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <div className="formRow"><label className="label">First Name *</label><input name="first_name" value={formData.first_name} onChange={handleChange} className="input dbColor" maxLength={100} /></div>
                <div style={{ width: "100%", display: 'flex' }}>{errors.first_name && <span className="error">{errors.first_name}</span>}</div>
              </div>
              <div>
                <div className="formRow"><label className="label">Middle Name</label><input name="middle_name" value={formData.middle_name} onChange={handleChange} className="input dbColor" maxLength={100} /></div>
              </div>
            </div>
            <div className="formRow"><label className="label">Last Name *</label><input name="last_name" value={formData.last_name} onChange={handleChange} className="input dbColor" maxLength={100} /></div>
            <div style={{ width: "100%", display: 'flex' }}>{errors.last_name && <span className="error">{errors.last_name}</span>}</div>
            <div className="formRow"><label className="label">Gender</label><select name="gender" value={formData.gender} onChange={handleChange} className="select dbColor"><option value="">Select</option><option value="Male">Male</option><option value="Female">Female</option></select></div>
            <div className="formRow"><label className="label">Date of Birth</label><input type="date" name="date_of_birth" value={formData.date_of_birth} onChange={handleChange} className="input dbColor" /></div>
          </>
        ) : (
          <>
            <div className="form-section-title">Company Details</div>
            <div className="formRow"><label className="label">Company Name *</label><input name="company_name" value={formData.company_name} onChange={handleChange} className="input dbColor" maxLength={200} /></div>
            <div style={{ width: "100%", display: 'flex' }}>{errors.company_name && <span className="error">{errors.company_name}</span>}</div>
            <div className="formRow"><label className="label">Date of Incorporation</label><input type="date" name="date_of_incorporation" value={formData.date_of_incorporation} onChange={handleChange} className="input dbColor" /></div>
            <div className="formRow"><label className="label">Website</label><input name="website" value={formData.website} onChange={handleChange} className="input dbColor" maxLength={200} /></div>
          </>
        )}

        <div className="formRow"><label className="label">Display Name *</label><input name="display_name" value={formData.display_name} onChange={handleChange} className="input dbColor" maxLength={200} readOnly style={{ backgroundColor: '#f1f5f9' }} /></div>
        <div style={{ width: "100%", display: 'flex' }}>{errors.display_name && <span className="error">{errors.display_name}</span>}</div>

        <div className="form-section-title">Contact Information</div>
        <div className="formRow"><label className="label">Email</label><input name="email" type="email" value={formData.email} onChange={handleChange} className="input dbColor" maxLength={200} /></div>
        <div style={{ width: "100%", display: 'flex' }}>{errors.email && <span className="error">{errors.email}</span>}</div>
        <div className="formRow"><label className="label">Mobile Number</label><input name="mobile_number" value={formData.mobile_number} onChange={handleChange} className="input dbColor" maxLength={50} /></div>
        <div className="formRow"><label className="label">Alternate Phone</label><input name="alternate_phone" value={formData.alternate_phone} onChange={handleChange} className="input dbColor" maxLength={50} /></div>

        <div className="form-section-title">Address Information</div>
        <div className="formRow"><label className="label">Physical Address</label><textarea name="physical_address" value={formData.physical_address} onChange={handleChange} className="input dbColor" rows={2} /></div>
        <div className="formRow"><label className="label">Postal Address</label><textarea name="postal_address" value={formData.postal_address} onChange={handleChange} className="input dbColor" rows={2} /></div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div><div className="formRow"><label className="label">City</label><input name="city" value={formData.city} onChange={handleChange} className="input dbColor" maxLength={100} /></div></div>
          <div><div className="formRow"><label className="label">Postal Code</label><input name="postal_code" value={formData.postal_code} onChange={handleChange} className="input dbColor" maxLength={30} /></div></div>
        </div>

        <div className="form-section-title">Compliance & Risk</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div><div className="formRow"><label className="label">Country of Residence</label><select name="country_of_residence_id" value={formData.country_of_residence_id} onChange={handleChange} className="select dbColor"><option value="">Select</option>{sampleCountries.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div></div>
          <div><div className="formRow"><label className="label">Nationality</label><select name="nationality_id" value={formData.nationality_id} onChange={handleChange} className="select dbColor"><option value="">Select</option>{sampleCountries.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div></div>
        </div>
        <div className="formRow"><label className="label">Tax ID (TIN)</label><input name="tax_identification_no" value={formData.tax_identification_no} onChange={handleChange} className="input dbColor" maxLength={100} /></div>
        
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div><div className="formRow"><label className="label">KYC Status</label><select name="kyc_status_id" value={formData.kyc_status_id} onChange={handleChange} className="select dbColor"><option value="">Select</option>{sampleKycStatuses.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div></div>
          <div><div className="formRow"><label className="label">Investor Status</label><select name="investor_status_id" value={formData.investor_status_id} onChange={handleChange} className="select dbColor"><option value="">Select</option>{sampleInvestorStatuses.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div></div>
        </div>
        <div className="formRow"><label className="label">Risk Category</label><select name="risk_category_id" value={formData.risk_category_id} onChange={handleChange} className="select dbColor"><option value="">Select</option>{sampleRiskCategories.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select></div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div><div className="formRow"><label className="label">PEP</label><input type="checkbox" name="is_pep" checked={formData.is_pep} onChange={handleChange} className="checkbox" /></div></div>
          <div><div className="formRow"><label className="label">Sanctioned</label><input type="checkbox" name="is_sanctioned" checked={formData.is_sanctioned} onChange={handleChange} className="checkbox" /></div></div>
        </div>

        <div className="form-section-title">Additional Information</div>
        <div className="formRow"><label className="label">Source of Funds</label><textarea name="source_of_funds" value={formData.source_of_funds} onChange={handleChange} className="input dbColor" rows={2} /></div>
        <div className="formRow"><label className="label">Occupation</label><input name="occupation" value={formData.occupation} onChange={handleChange} className="input dbColor" maxLength={150} /></div>
        <div className="formRow"><label className="label">Employer Name</label><input name="employer_name" value={formData.employer_name} onChange={handleChange} className="input dbColor" maxLength={200} /></div>

        <div className="formRowSubmit">
          <button type="button" className="submit pbColor lColor1" onClick={handleSubmit}>Create Investor</button>
          <button type="button" className="submit lColor1 cancel-button" onClick={() => params.setForm(false)}>Cancel</button>
        </div>
      </form>
      <div onClick={() => params.setForm(false)}><Overlay /></div>
    </section>
  );
}

function Button({ params }: FormProps) {
  return <button onClick={() => params.setForm(!params.form)} className="submit-btn">Create Investor</button>;
}

const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, transition: "all 0.3s ease-out" };