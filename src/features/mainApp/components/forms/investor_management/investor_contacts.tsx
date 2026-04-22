import { useEffect, useState } from "react";
import Overlay from "../overlay";
import FriendlyErrorModal from "../friendlyErrorModal";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import "../table.css";
import { RiDeleteBin5Line } from "react-icons/ri";
import { ImStatsBars } from "react-icons/im";
import useInvestorContacts from "../../../hooks/investor_management/useInvestorContacts";
import type { InvestorContact, CreateInvestorContactDTO } from "../../../hooks/investor_management/useInvestorContacts";
import useInvestors from "../../../hooks/investor_management/useInvestors";
import { formatApiError } from "../../../shared/utils/formatApiError";
import { markApiErrorHandled } from "../../../../../config/api";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps { params: { rows: InvestorContact[]; loading: boolean; error: string | null; setForm: (arg: boolean) => void; form: boolean; onEdit: (item: InvestorContact) => void; onDelete: (id: number) => Promise<void> } }

export default function InvestorContactsForm() {
  const { investorContacts, loading, error, fetchInvestorContacts, createInvestorContact, updateInvestorContact, deleteInvestorContact } = useInvestorContacts();
  const { investors, fetchInvestors } = useInvestors();
  const [form, setForm] = useState(false);
  const [editingContact, setEditingContact] = useState<InvestorContact | null>(null);

  useEffect(() => {
    fetchInvestorContacts();
    fetchInvestors();
  }, []);

  const handleDelete = async (id: number) => {
    if (window.confirm("Delete this contact?")) {
      await deleteInvestorContact(id);
    }
  };

  const handleEdit = (item: InvestorContact) => {
    setEditingContact(item);
    setForm(true);
  };

  const handleFormVisibility = (isOpen: boolean) => {
    setForm(isOpen);
    if (!isOpen) {
      setEditingContact(null);
    }
  };

  return <div style={{ position: "relative" }}><Data params={{ rows: investorContacts, loading, error, form, setForm: handleFormVisibility, onEdit: handleEdit, onDelete: handleDelete }} /><Form params={{ form, setForm: handleFormVisibility }} editingContact={editingContact} onCreate={createInvestorContact} onUpdate={updateInvestorContact} investors={investors} /></div>;
}

function Data({ params }: DataProps) {
  const [sortField, setSortField] = useState<keyof InvestorContact>("contactName");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [searchTerm, setSearchTerm] = useState("");
  const SortIcon = ({ field }: { field: keyof InvestorContact }) => sortField !== field ? <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} /> : sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;
  const filtered = params.rows.filter((r) => [r.investor?.displayName || "", r.contactName || "", r.designation || "", r.phoneNumber || "", r.email || ""].join(" ").toLowerCase().includes(searchTerm.toLowerCase()));
  const sorted = [...filtered].sort((a, b) => { const av = String(a[sortField] ?? ""); const bv = String(b[sortField] ?? ""); return sortDirection === "asc" ? av.localeCompare(bv) : bv.localeCompare(av); });

  return <div className="table-container"><div className="top-sub-container-left"><h2 className="heading"><span>Investor Contacts</span><span className="gradient-line"></span><span className="data-stats"><ImStatsBars style={{ fontSize: "15px" }} /><span>{filtered.length} of {params.rows.length} Contacts</span></span></h2><div className="top-sub-container-right"><Button params={{ form: params.form, setForm: params.setForm }} /><div className="table-search"><input type="text" placeholder="Search contacts..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div></div></div><table className="table"><thead><tr className="th-row"><th className="round-top-left-corner">Investor</th><th onClick={() => { setSortField("contactName"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Contact Name <SortIcon field="contactName" /></th><th>Relation</th><th>Phone</th><th>Email</th><th>Primary</th><th className="round-top-right-corner">Actions</th></tr></thead><tbody>{sorted.map((row) => <tr key={row.id} className="td-row"><td>{row.investor?.displayName || "-"}</td><td>{row.contactName || "-"}</td><td>{row.designation || "-"}</td><td>{row.phoneNumber || "-"}</td><td>{row.email || "-"}</td><td>{row.isPrimary ? "Yes" : "No"}</td><td><div className="actions-column"><span className="action-button" title="Edit" onClick={() => params.onEdit(row)} style={{ cursor: "pointer" }}><HiOutlinePencilSquare /></span><span className="action-button" title="Delete" onClick={() => params.onDelete(row.id)} style={{ cursor: "pointer" }}><RiDeleteBin5Line /></span></div></td></tr>)}{sorted.length === 0 && <tr><td colSpan={7} className="no-results">{params.loading ? "Loading..." : "No results found"}</td></tr>}</tbody></table></div>;
}

interface ExtendedFormProps extends FormProps { editingContact: InvestorContact | null; onCreate: (data: CreateInvestorContactDTO) => Promise<InvestorContact>; onUpdate: (id: number, data: Partial<CreateInvestorContactDTO>) => Promise<InvestorContact>; investors: any[] }
function Form({ params, editingContact, onCreate, onUpdate, investors }: ExtendedFormProps) {
  const [formData, setFormData] = useState({ investorId: "", contactName: "", designation: "", phoneNumber: "", email: "", isPrimary: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [friendlyError, setFriendlyError] = useState<{ title: string; message: string; details?: string } | null>(null);

  useEffect(() => {
    if (editingContact) {
      setFormData({
        investorId: editingContact.investor?.id ? String(editingContact.investor.id) : "",
        contactName: editingContact.contactName || "",
        designation: editingContact.designation || "",
        phoneNumber: editingContact.phoneNumber || "",
        email: editingContact.email || "",
        isPrimary: !!editingContact.isPrimary,
      });
      setErrors({});
      return;
    }

    if (params.form) {
      setFormData({ investorId: "", contactName: "", designation: "", phoneNumber: "", email: "", isPrimary: false });
      setErrors({});
      setFriendlyError(null);
    }
  }, [editingContact, params.form]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => { const { name, value, type } = e.target; const checked = (e.target as HTMLInputElement).checked; setFormData({ ...formData, [name]: type === "checkbox" ? checked : value }); };
  const handleSubmit = async () => {
    const v: Record<string, string> = {};
    if (!formData.investorId) v.investorId = "Investor required";
    if (!formData.contactName.trim()) v.contactName = "Contact name required";
    if (Object.keys(v).length > 0) { setErrors(v); return; }
    setIsSubmitting(true);
    try {
      const payload = { investor: { id: Number(formData.investorId) }, contactName: formData.contactName, designation: formData.designation || undefined, phoneNumber: formData.phoneNumber || undefined, email: formData.email || undefined, isPrimary: formData.isPrimary };

      if (editingContact) {
        await onUpdate(editingContact.id, payload);
      } else {
        await onCreate(payload);
      }

      setFormData({ investorId: "", contactName: "", designation: "", phoneNumber: "", email: "", isPrimary: false }); setErrors({}); setFriendlyError(null); params.setForm(false);
    } catch (error) { markApiErrorHandled(error); const parsed = formatApiError(error, editingContact ? "Failed to update contact." : "Failed to save contact."); setErrors({ ...(parsed.field ? { [parsed.field]: parsed.message } : {}), submit: parsed.message }); setFriendlyError({ title: parsed.title, message: parsed.message, details: parsed.details }); } finally { setIsSubmitting(false); }
  };

  return <section style={params.form ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", position: "fixed", top: "0px", left: "0px", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" } : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }}><form className="form" onSubmit={(e) => e.preventDefault()}><h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>{editingContact ? "Edit Contact" : "Add Investor Contact"}</h3><div className="formRow"><label className="label">Investor *</label><select className="select dbColor" name="investorId" value={formData.investorId} onChange={handleChange}><option value="">Select Investor</option>{investors.map((i) => <option key={i.id} value={i.id}>{i.displayName || i.investorCode || `Investor ${i.id}`}</option>)}</select></div>{errors.investorId && <span className="error">{errors.investorId}</span>}<div className="formRow"><label className="label">Contact Name *</label><input className="input dbColor" name="contactName" value={formData.contactName} onChange={handleChange} /></div>{errors.contactName && <span className="error">{errors.contactName}</span>}<div className="formRow"><label className="label">Relation</label><input className="input dbColor" name="designation" value={formData.designation} onChange={handleChange} /></div><div className="formRow"><label className="label">Phone</label><input className="input dbColor" name="phoneNumber" value={formData.phoneNumber} onChange={handleChange} /></div><div className="formRow"><label className="label">Email</label><input className="input dbColor" name="email" value={formData.email} onChange={handleChange} /></div><div className="formRow"><label className="label">Primary</label><input type="checkbox" className="checkbox" name="isPrimary" checked={formData.isPrimary} onChange={handleChange} /></div>{errors.submit && <span className="error">{errors.submit}</span>}<div className="formRowSubmit"><button className="submit pbColor lColor1" type="button" onClick={handleSubmit} disabled={isSubmitting}>{isSubmitting ? "Saving..." : "Save Contact"}</button><button className="submit lColor1 cancel-button" type="button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button></div></form><div onClick={() => params.setForm(false)}><Overlay /></div><FriendlyErrorModal open={!!friendlyError} title={friendlyError?.title || "Error"} message={friendlyError?.message || ""} details={friendlyError?.details} onClose={() => setFriendlyError(null)} /></section>;
}

function Button({ params }: FormProps) { return <button type="button" onClick={() => params.setForm(true)} className="submit-btn">New Contact</button>; }
const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, transition: "all 0.3s ease-out" };
