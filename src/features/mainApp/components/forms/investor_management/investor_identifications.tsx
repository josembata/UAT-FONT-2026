import { useEffect, useState } from "react";
import Overlay from "../overlay";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import "../table.css";
import { RiDeleteBin5Line } from "react-icons/ri";
import { ImStatsBars } from "react-icons/im";
import useInvestorIdentifications from "../../../hooks/investor_management/useInvestorIdentifications";
import type { InvestorIdentification, CreateInvestorIdentificationDTO } from "../../../hooks/investor_management/useInvestorIdentifications";
import useInvestors from "../../../hooks/investor_management/useInvestors";
import useIdentificationTypes from "../../../hooks/investor_config/useIdentificationTypes";
import useCountries from "../../../hooks/master_setup/useCountries";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps { params: { rows: InvestorIdentification[]; loading: boolean; error: string | null; setForm: (arg: boolean) => void; form: boolean; onEdit: (item: InvestorIdentification) => void; onDelete: (id: number) => Promise<void> } }

export default function InvestorIdentificationsForm() {
  const { investorIdentifications, loading, error, fetchInvestorIdentifications, createInvestorIdentification, updateInvestorIdentification, deleteInvestorIdentification } = useInvestorIdentifications();
  const { investors, fetchInvestors } = useInvestors();
  const { identificationTypes, fetchIdentificationTypes } = useIdentificationTypes();
  const { countries, fetchCountries } = useCountries();
  const [form, setForm] = useState(false);
  const [editingIdentification, setEditingIdentification] = useState<InvestorIdentification | null>(null);

  useEffect(() => {
    fetchInvestorIdentifications();
    fetchInvestors();
    fetchIdentificationTypes();
    fetchCountries();
  }, []);

  const handleDelete = async (id: number) => {
    if (window.confirm("Delete this identification?")) {
      await deleteInvestorIdentification(id);
    }
  };

  const handleEdit = (item: InvestorIdentification) => {
    setEditingIdentification(item);
    setForm(true);
  };

  const handleFormVisibility = (isOpen: boolean) => {
    setForm(isOpen);
    if (!isOpen) {
      setEditingIdentification(null);
    }
  };

  return <div style={{ position: "relative" }}><Data params={{ rows: investorIdentifications, loading, error, form, setForm: handleFormVisibility, onEdit: handleEdit, onDelete: handleDelete }} /><Form params={{ form, setForm: handleFormVisibility }} editingIdentification={editingIdentification} onCreate={createInvestorIdentification} onUpdate={updateInvestorIdentification} investors={investors} identificationTypes={identificationTypes} countries={countries} /></div>;
}

function Data({ params }: DataProps) {
  const [sortField, setSortField] = useState<keyof InvestorIdentification>("idNumber");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [searchTerm, setSearchTerm] = useState("");
  const SortIcon = ({ field }: { field: keyof InvestorIdentification }) => sortField !== field ? <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} /> : sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;
  const filtered = params.rows.filter((r) => {
    const type = r.idType || r.identificationType;
    const country = r.issueCountry || r.issuingCountry;
    return [
      r.investor?.displayName || "",
      type?.idTypeName || type?.typeName || type?.idTypeCode || type?.typeCode || "",
      r.idNumber || "",
      country?.countryName || "",
    ].join(" ").toLowerCase().includes(searchTerm.toLowerCase());
  });
  const sorted = [...filtered].sort((a, b) => { const av = String(a[sortField] ?? ""); const bv = String(b[sortField] ?? ""); return sortDirection === "asc" ? av.localeCompare(bv) : bv.localeCompare(av); });

  return <div className="table-container"><div className="top-sub-container-left"><h2 className="heading"><span>Investor Identifications</span><span className="gradient-line"></span><span className="data-stats"><ImStatsBars style={{ fontSize: "15px" }} /><span>{filtered.length} of {params.rows.length} IDs</span></span></h2><div className="top-sub-container-right"><Button params={{ form: params.form, setForm: params.setForm }} /><div className="table-search"><input type="text" placeholder="Search identifications..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div></div></div><table className="table"><thead><tr className="th-row"><th className="round-top-left-corner">Investor</th><th>ID Type</th><th onClick={() => { setSortField("idNumber"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>ID Number <SortIcon field="idNumber" /></th><th>Issue Date</th><th>Expiry Date</th><th>Country</th><th>Primary</th><th className="round-top-right-corner">Actions</th></tr></thead><tbody>{sorted.map((row) => { const type = row.idType || row.identificationType; const country = row.issueCountry || row.issuingCountry; return <tr key={row.id} className="td-row"><td>{row.investor?.displayName || "-"}</td><td>{type?.idTypeName || type?.typeName || type?.idTypeCode || type?.typeCode || "-"}</td><td>{row.idNumber || "-"}</td><td>{row.issueDate || "-"}</td><td>{row.expiryDate || "-"}</td><td>{country?.countryName || country?.countryCode || "-"}</td><td>{row.isPrimary ? "Yes" : "No"}</td><td><div className="actions-column"><span className="action-button" title="Edit" onClick={() => params.onEdit(row)} style={{ cursor: "pointer" }}><HiOutlinePencilSquare /></span><span className="action-button" title="Delete" onClick={() => params.onDelete(row.id)} style={{ cursor: "pointer" }}><RiDeleteBin5Line /></span></div></td></tr>; })}{sorted.length === 0 && <tr><td colSpan={8} className="no-results">{params.loading ? "Loading..." : "No results found"}</td></tr>}</tbody></table></div>;
}

interface ExtendedFormProps extends FormProps { editingIdentification: InvestorIdentification | null; onCreate: (data: CreateInvestorIdentificationDTO) => Promise<InvestorIdentification>; onUpdate: (id: number, data: Partial<CreateInvestorIdentificationDTO>) => Promise<InvestorIdentification>; investors: any[]; identificationTypes: any[]; countries: any[] }
function Form({ params, editingIdentification, onCreate, onUpdate, investors, identificationTypes, countries }: ExtendedFormProps) {
  const [formData, setFormData] = useState({ investorId: "", identificationTypeId: "", idNumber: "", issueDate: "", expiryDate: "", issuingCountryId: "", isPrimary: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editingIdentification) {
      setFormData({
        investorId: editingIdentification.investor?.id ? String(editingIdentification.investor.id) : "",
        identificationTypeId: editingIdentification.idType?.id ? String(editingIdentification.idType.id) : "",
        idNumber: editingIdentification.idNumber || "",
        issueDate: editingIdentification.issueDate || "",
        expiryDate: editingIdentification.expiryDate || "",
        issuingCountryId: editingIdentification.issueCountry?.id ? String(editingIdentification.issueCountry.id) : "",
        isPrimary: !!editingIdentification.isPrimary,
      });
      setErrors({});
      return;
    }

    if (params.form) {
      setFormData({ investorId: "", identificationTypeId: "", idNumber: "", issueDate: "", expiryDate: "", issuingCountryId: "", isPrimary: false });
      setErrors({});
    }
  }, [editingIdentification, params.form]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => { const { name, value, type } = e.target; const checked = (e.target as HTMLInputElement).checked; setFormData({ ...formData, [name]: type === "checkbox" ? checked : value }); };
  const handleSubmit = async () => {
    const v: Record<string, string> = {};
    if (!formData.investorId) v.investorId = "Investor required";
    if (!formData.identificationTypeId) v.identificationTypeId = "Identification type required";
    if (!formData.idNumber.trim()) v.idNumber = "ID number required";
    if (Object.keys(v).length > 0) { setErrors(v); return; }
    setIsSubmitting(true);
    try {
      const payload = { investor: { id: Number(formData.investorId) }, idType: { id: Number(formData.identificationTypeId) }, idNumber: formData.idNumber, issueDate: formData.issueDate || undefined, expiryDate: formData.expiryDate || undefined, issueCountry: formData.issuingCountryId ? { id: Number(formData.issuingCountryId) } : undefined, isPrimary: formData.isPrimary };

      if (editingIdentification) {
        await onUpdate(editingIdentification.id, payload);
      } else {
        await onCreate(payload);
      }

      setFormData({ investorId: "", identificationTypeId: "", idNumber: "", issueDate: "", expiryDate: "", issuingCountryId: "", isPrimary: false }); setErrors({}); params.setForm(false);
    } catch { setErrors({ submit: editingIdentification ? "Failed to update identification" : "Failed to save identification" }); } finally { setIsSubmitting(false); }
  };

  return <section style={params.form ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", position: "fixed", top: "0px", left: "0px", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" } : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }}><form className="form" onSubmit={(e) => e.preventDefault()}><h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>{editingIdentification ? "Edit Identification" : "Add Investor Identification"}</h3><div className="formRow"><label className="label">Investor *</label><select className="select dbColor" name="investorId" value={formData.investorId} onChange={handleChange}><option value="">Select Investor</option>{investors.map((i) => <option key={i.id} value={i.id}>{i.displayName || i.investorCode || `Investor ${i.id}`}</option>)}</select></div>{errors.investorId && <span className="error">{errors.investorId}</span>}<div className="formRow"><label className="label">Identification Type *</label><select className="select dbColor" name="identificationTypeId" value={formData.identificationTypeId} onChange={handleChange}><option value="">Select Type</option>{identificationTypes.map((t) => <option key={t.id} value={t.id}>{t.idTypeName || t.typeName || t.idTypeCode || t.typeCode || `Type ${t.id}`}</option>)}</select></div>{errors.identificationTypeId && <span className="error">{errors.identificationTypeId}</span>}<div className="formRow"><label className="label">ID Number *</label><input className="input dbColor" name="idNumber" value={formData.idNumber} onChange={handleChange} /></div>{errors.idNumber && <span className="error">{errors.idNumber}</span>}<div className="formRow"><label className="label">Issue Date</label><input type="date" className="input dbColor" name="issueDate" value={formData.issueDate} onChange={handleChange} /></div><div className="formRow"><label className="label">Expiry Date</label><input type="date" className="input dbColor" name="expiryDate" value={formData.expiryDate} onChange={handleChange} /></div><div className="formRow"><label className="label">Issuing Country</label><select className="select dbColor" name="issuingCountryId" value={formData.issuingCountryId} onChange={handleChange}><option value="">Select Country</option>{countries.map((c) => <option key={c.id} value={c.id}>{c.countryName || c.countryCode || `Country ${c.id}`}</option>)}</select></div><div className="formRow"><label className="label">Primary</label><input type="checkbox" className="checkbox" name="isPrimary" checked={formData.isPrimary} onChange={handleChange} /></div>{errors.submit && <span className="error">{errors.submit}</span>}<div className="formRowSubmit"><button className="submit pbColor lColor1" type="button" onClick={handleSubmit} disabled={isSubmitting}>{isSubmitting ? "Saving..." : "Save Identification"}</button><button className="submit lColor1 cancel-button" type="button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button></div></form><div onClick={() => params.setForm(false)}><Overlay /></div></section>;
}

function Button({ params }: FormProps) { return <button type="button" onClick={() => params.setForm(true)} className="submit-btn">New Identification</button>; }
const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, transition: "all 0.3s ease-out" };
