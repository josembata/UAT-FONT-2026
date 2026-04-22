import { useEffect, useState } from "react";
import Overlay from "../overlay";
import FriendlyErrorModal from "../friendlyErrorModal";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import "../table.css";
import { RiDeleteBin5Line } from "react-icons/ri";
import { ImStatsBars } from "react-icons/im";
import useInvestorNominees from "../../../hooks/investor_management/useInvestorNominees";
import type { InvestorNominee, CreateInvestorNomineeDTO } from "../../../hooks/investor_management/useInvestorNominees";
import useInvestors from "../../../hooks/investor_management/useInvestors";
import { formatApiError } from "../../../shared/utils/formatApiError";
import { markApiErrorHandled } from "../../../../../config/api";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps { params: { rows: InvestorNominee[]; loading: boolean; error: string | null; setForm: (arg: boolean) => void; form: boolean; onEdit: (item: InvestorNominee) => void; onDelete: (id: number) => Promise<void> } }

export default function InvestorNomineesForm() {
  const { investorNominees, loading, error, fetchInvestorNominees, createInvestorNominee, updateInvestorNominee, deleteInvestorNominee } = useInvestorNominees();
  const { investors, fetchInvestors } = useInvestors();
  const [form, setForm] = useState(false);
  const [editingNominee, setEditingNominee] = useState<InvestorNominee | null>(null);

  useEffect(() => {
    fetchInvestorNominees();
    fetchInvestors();
  }, []);

  const handleDelete = async (id: number) => {
    if (window.confirm("Delete this nominee?")) {
      await deleteInvestorNominee(id);
    }
  };

  const handleEdit = (item: InvestorNominee) => {
    setEditingNominee(item);
    setForm(true);
  };

  const handleFormVisibility = (isOpen: boolean) => {
    setForm(isOpen);
    if (!isOpen) {
      setEditingNominee(null);
    }
  };

  return <div style={{ position: "relative" }}><Data params={{ rows: investorNominees, loading, error, form, setForm: handleFormVisibility, onEdit: handleEdit, onDelete: handleDelete }} /><Form params={{ form, setForm: handleFormVisibility }} editingNominee={editingNominee} onCreate={createInvestorNominee} onUpdate={updateInvestorNominee} investors={investors} /></div>;
}

function Data({ params }: DataProps) {
  const [sortField, setSortField] = useState<keyof InvestorNominee>("fullName");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [searchTerm, setSearchTerm] = useState("");
  const SortIcon = ({ field }: { field: keyof InvestorNominee }) => sortField !== field ? <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} /> : sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;
  const filtered = params.rows.filter((r) => [r.investor?.displayName || "", r.fullName || "", r.relationship || "", r.phoneNumber || "", r.email || ""].join(" ").toLowerCase().includes(searchTerm.toLowerCase()));
  const sorted = [...filtered].sort((a, b) => { const av = String(a[sortField] ?? ""); const bv = String(b[sortField] ?? ""); return sortDirection === "asc" ? av.localeCompare(bv) : bv.localeCompare(av); });

  return <div className="table-container"><div className="top-sub-container-left"><h2 className="heading"><span>Investor Nominees</span><span className="gradient-line"></span><span className="data-stats"><ImStatsBars style={{ fontSize: "15px" }} /><span>{filtered.length} of {params.rows.length} Nominees</span></span></h2><div className="top-sub-container-right"><Button params={{ form: params.form, setForm: params.setForm }} /><div className="table-search"><input type="text" placeholder="Search nominees..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div></div></div><table className="table"><thead><tr className="th-row"><th className="round-top-left-corner">Investor</th><th onClick={() => { setSortField("fullName"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Nominee <SortIcon field="fullName" /></th><th>Relation</th><th>Allocation %</th><th>Phone</th><th>Minor</th><th className="round-top-right-corner">Actions</th></tr></thead><tbody>{sorted.map((row) => <tr key={row.id} className="td-row"><td>{row.investor?.displayName || "-"}</td><td>{row.fullName || "-"}</td><td>{row.relationship || "-"}</td><td>{row.allocationPercent ?? 0}</td><td>{row.phoneNumber || "-"}</td><td>{row.isMinor ? "Yes" : "No"}</td><td><div className="actions-column"><span className="action-button" title="Edit" onClick={() => params.onEdit(row)} style={{ cursor: "pointer" }}><HiOutlinePencilSquare /></span><span className="action-button" title="Delete" onClick={() => params.onDelete(row.id)} style={{ cursor: "pointer" }}><RiDeleteBin5Line /></span></div></td></tr>)}{sorted.length === 0 && <tr><td colSpan={7} className="no-results">{params.loading ? "Loading..." : "No results found"}</td></tr>}</tbody></table></div>;
}

interface ExtendedFormProps extends FormProps { editingNominee: InvestorNominee | null; onCreate: (data: CreateInvestorNomineeDTO) => Promise<InvestorNominee>; onUpdate: (id: number, data: Partial<CreateInvestorNomineeDTO>) => Promise<InvestorNominee>; investors: any[] }
function Form({ params, editingNominee, onCreate, onUpdate, investors }: ExtendedFormProps) {
  const [formData, setFormData] = useState({ investorId: "", fullName: "", relationship: "", allocationPercent: "", phoneNumber: "", email: "", isMinor: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [friendlyError, setFriendlyError] = useState<{ title: string; message: string; details?: string } | null>(null);

  useEffect(() => {
    if (editingNominee) {
      setFormData({
        investorId: editingNominee.investor?.id ? String(editingNominee.investor.id) : "",
        fullName: editingNominee.fullName || "",
        relationship: editingNominee.relationship || "",
        allocationPercent: String(editingNominee.allocationPercent ?? ""),
        phoneNumber: editingNominee.phoneNumber || "",
        email: editingNominee.email || "",
        isMinor: !!editingNominee.isMinor,
      });
      setErrors({});
      return;
    }

    if (params.form) {
      setFormData({ investorId: "", fullName: "", relationship: "", allocationPercent: "", phoneNumber: "", email: "", isMinor: false });
      setErrors({});
      setFriendlyError(null);
    }
  }, [editingNominee, params.form]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => { const { name, value, type } = e.target; const checked = (e.target as HTMLInputElement).checked; setFormData({ ...formData, [name]: type === "checkbox" ? checked : value }); };
  const handleSubmit = async () => {
    const v: Record<string, string> = {};
    if (!formData.investorId) v.investorId = "Investor required";
    if (!formData.fullName.trim()) v.fullName = "Nominee name required";
    if (!formData.allocationPercent || Number(formData.allocationPercent) <= 0) v.allocationPercent = "Allocation must be greater than 0";
    if (formData.allocationPercent && Number(formData.allocationPercent) > 100) v.allocationPercent = "Allocation cannot exceed 100";
    if (Object.keys(v).length > 0) { setErrors(v); return; }
    setIsSubmitting(true);
    try {
      const payload = { investor: { id: Number(formData.investorId) }, fullName: formData.fullName, relationship: formData.relationship || undefined, allocationPercent: formData.allocationPercent ? Number(formData.allocationPercent) : undefined, phoneNumber: formData.phoneNumber || undefined, email: formData.email || undefined, isMinor: formData.isMinor };

      if (editingNominee) {
        await onUpdate(editingNominee.id, payload);
      } else {
        await onCreate(payload);
      }

      setFormData({ investorId: "", fullName: "", relationship: "", allocationPercent: "", phoneNumber: "", email: "", isMinor: false }); setErrors({}); setFriendlyError(null); params.setForm(false);
    } catch (error) { markApiErrorHandled(error); const parsed = formatApiError(error, editingNominee ? "Failed to update nominee." : "Failed to save nominee."); setErrors({ ...(parsed.field ? { [parsed.field]: parsed.message } : {}), submit: parsed.message }); setFriendlyError({ title: parsed.title, message: parsed.message, details: parsed.details }); } finally { setIsSubmitting(false); }
  };

  return <section style={params.form ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", position: "fixed", top: "0px", left: "0px", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" } : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }}><form className="form" onSubmit={(e) => e.preventDefault()}><h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>{editingNominee ? "Edit Nominee" : "Add Investor Nominee"}</h3><div className="formRow"><label className="label">Investor *</label><select className="select dbColor" name="investorId" value={formData.investorId} onChange={handleChange}><option value="">Select Investor</option>{investors.map((i) => <option key={i.id} value={i.id}>{i.displayName || i.investorCode || `Investor ${i.id}`}</option>)}</select></div>{errors.investorId && <span className="error">{errors.investorId}</span>}<div className="formRow"><label className="label">Nominee Name *</label><input className="input dbColor" name="fullName" value={formData.fullName} onChange={handleChange} /></div>{errors.fullName && <span className="error">{errors.fullName}</span>}<div className="formRow"><label className="label">Relation</label><input className="input dbColor" name="relationship" value={formData.relationship} onChange={handleChange} /></div><div className="formRow"><label className="label">Allocation %</label><input type="number" min="0" max="100" step="0.01" className="input dbColor" name="allocationPercent" value={formData.allocationPercent} onChange={handleChange} /></div>{errors.allocationPercent && <span className="error">{errors.allocationPercent}</span>}<div className="formRow"><label className="label">Phone</label><input className="input dbColor" name="phoneNumber" value={formData.phoneNumber} onChange={handleChange} /></div><div className="formRow"><label className="label">Email</label><input className="input dbColor" name="email" value={formData.email} onChange={handleChange} /></div><div className="formRow"><label className="label">Minor</label><input type="checkbox" className="checkbox" name="isMinor" checked={formData.isMinor} onChange={handleChange} /></div>{errors.submit && <span className="error">{errors.submit}</span>}<div className="formRowSubmit"><button className="submit pbColor lColor1" type="button" onClick={handleSubmit} disabled={isSubmitting}>{isSubmitting ? "Saving..." : "Save Nominee"}</button><button className="submit lColor1 cancel-button" type="button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button></div></form><div onClick={() => params.setForm(false)}><Overlay /></div><FriendlyErrorModal open={!!friendlyError} title={friendlyError?.title || "Error"} message={friendlyError?.message || ""} details={friendlyError?.details} onClose={() => setFriendlyError(null)} /></section>;
}

function Button({ params }: FormProps) { return <button type="button" onClick={() => params.setForm(true)} className="submit-btn">New Nominee</button>; }
const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, transition: "all 0.3s ease-out" };
