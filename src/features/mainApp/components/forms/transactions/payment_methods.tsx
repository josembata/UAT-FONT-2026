import { useEffect, useState } from "react";
import Overlay from "../overlay";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import "../table.css";
import { RiDeleteBin5Line } from "react-icons/ri";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { ImStatsBars } from "react-icons/im";
import usePaymentMethods from "../../../hooks/transactions/usePaymentMethods";
import type { PaymentMethod, CreatePaymentMethodDTO } from "../../../hooks/transactions/usePaymentMethods";
import { api } from "../../../../../config/api";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps {
  params: {
    rows: PaymentMethod[];
    loading: boolean;
    setForm: (arg: boolean) => void;
    form: boolean;
    onEdit: (item: PaymentMethod) => void;
    onDelete: (id: number) => Promise<void>;
  }
}

export default function PaymentMethodsForm() {
  const { paymentMethods, loading, fetchPaymentMethods, createPaymentMethod, updatePaymentMethod, deletePaymentMethod } = usePaymentMethods();
  const [form, setForm] = useState(false);
  const [editingMethod, setEditingMethod] = useState<PaymentMethod | null>(null);
  useEffect(() => { fetchPaymentMethods(); }, []);

  const handleOpenCreate = () => { setEditingMethod(null); setForm(true); };
  const handleEdit = (item: PaymentMethod) => { setEditingMethod(item); setForm(true); };
  const handleFormVisibility = (isOpen: boolean) => { setForm(isOpen); if (!isOpen) setEditingMethod(null); };
  const handleDelete = async (id: number) => { if (window.confirm("Delete this method?")) await deletePaymentMethod(id); };

  return (
    <div style={{ position: "relative" }}>
      <Data params={{ rows: paymentMethods, loading, form, setForm: handleFormVisibility, onEdit: handleEdit, onDelete: handleDelete }} />
      <Form
        params={{ form, setForm: handleFormVisibility }}
        onCreate={createPaymentMethod}
        onUpdate={updatePaymentMethod}
        editingMethod={editingMethod}
      />
      {!form && <Button onClick={handleOpenCreate} />}
    </div>
  );
}

function Data({ params }: DataProps) {
  const [sortField, setSortField] = useState<keyof PaymentMethod>("methodName");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [searchTerm, setSearchTerm] = useState("");
  const SortIcon = ({ field }: { field: keyof PaymentMethod }) => sortField !== field ? <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} /> : sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;
  const filtered = params.rows.filter((r) => [r.methodCode, r.methodName, r.description || ""].join(" ").toLowerCase().includes(searchTerm.toLowerCase()));
  const sorted = [...filtered].sort((a, b) => { const av = String(a[sortField] ?? ""); const bv = String(b[sortField] ?? ""); return sortDirection === "asc" ? av.localeCompare(bv) : bv.localeCompare(av); });
  return <div className="table-container"><div className="top-sub-container-left"><h2 className="heading"><span>Payment Methods</span><span className="gradient-line"></span><span className="data-stats"><ImStatsBars style={{ fontSize: "15px" }} /><span>{filtered.length} of {params.rows.length} Methods</span></span></h2><div className="top-sub-container-right"><div className="table-search"><input type="text" placeholder="Search payment methods..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div></div></div><table className="table"><thead><tr className="th-row"><th onClick={() => { setSortField("methodCode"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }} className="round-top-left-corner">Code <SortIcon field="methodCode" /></th><th onClick={() => { setSortField("methodName"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Name <SortIcon field="methodName" /></th><th onClick={() => { setSortField("description"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Description <SortIcon field="description" /></th><th className="round-top-right-corner">Actions</th></tr></thead><tbody>{sorted.map((row) => <tr key={row.id} className="td-row"><td><strong>{row.methodCode}</strong></td><td>{row.methodName}</td><td>{row.description || "-"}</td><td><div className="actions-column"><span className="action-button" title="Edit" onClick={() => params.onEdit(row)} style={{ cursor: "pointer" }}><HiOutlinePencilSquare /></span><span className="action-button" title="Delete" onClick={() => params.onDelete(row.id)} style={{ cursor: "pointer" }}><RiDeleteBin5Line /></span></div></td></tr>)}{sorted.length === 0 && <tr><td colSpan={4} className="no-results">{params.loading ? "Loading..." : "No results found"}</td></tr>}</tbody></table></div>;
}

interface FormExtendedProps extends FormProps {
  onCreate: (data: CreatePaymentMethodDTO) => Promise<PaymentMethod>;
  onUpdate: (id: number, data: CreatePaymentMethodDTO) => Promise<PaymentMethod>;
  editingMethod: PaymentMethod | null;
}

const emptyForm = { methodCode: "", methodName: "", description: "", isActive: true, requiresReference: false };

function Form({ params, onCreate, onUpdate, editingMethod }: FormExtendedProps) {
  const [formData, setFormData] = useState({ methodCode: "", methodName: "", description: "", isActive: true, requiresReference: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);

  useEffect(() => {
    if (editingMethod) {
      setFormData({
        methodCode: editingMethod.methodCode || "",
        methodName: editingMethod.methodName || "",
        description: editingMethod.description || "",
        isActive: editingMethod.isActive,
        requiresReference: editingMethod.requiresReference,
      });
      setErrors({});
    } else {
      setFormData(emptyForm);
      setErrors({});
    }
  }, [editingMethod]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { const { name, value, type } = e.target; const checked = (e.target as HTMLInputElement).checked; setFormData({ ...formData, [name]: type === "checkbox" ? checked : value }); };
  const handleGenerateCode = async () => {
    setIsGeneratingCode(true);
    try {
      const response = await api.post<{ value: string }>("/foundation/number-sequences/generate/PAY_METHOD");
      setFormData((prev) => ({ ...prev, methodCode: response.data.value || "" }));
      setErrors((prev) => ({ ...prev, methodCode: "", submit: "" }));
    } catch {
      setErrors((prev) => ({ ...prev, submit: "Failed to generate code" }));
    } finally {
      setIsGeneratingCode(false);
    }
  };
  const handleSubmit = async () => { const v: Record<string, string> = {}; if (!formData.methodCode.trim()) v.methodCode = "Code required"; if (!formData.methodName.trim()) v.methodName = "Name required"; if (Object.keys(v).length > 0) { setErrors(v); return; } setIsSubmitting(true); try { const payload = { ...formData, methodCode: formData.methodCode.trim().toUpperCase(), methodName: formData.methodName.trim(), description: formData.description || undefined }; if (editingMethod) await onUpdate(editingMethod.id, payload); else await onCreate(payload); setFormData(emptyForm); setErrors({}); params.setForm(false);} catch { setErrors({ submit: "Failed to save method" }); } finally { setIsSubmitting(false); } };
  const isEditing = !!editingMethod;
  return <section style={params.form ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", position: "fixed", top: "0px", left: "0px", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" } : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }}><form className="form" onSubmit={(e) => e.preventDefault()}><h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>{isEditing ? "Edit Payment Method" : "Add Payment Method"}</h3><div className="formRow"><label className="label">Method Code *</label><input className="input dbColor" name="methodCode" value={formData.methodCode} onChange={handleChange} /></div><div style={{ width: "100%", display: "flex" }}>{errors.methodCode && <span className="error">{errors.methodCode}</span>}</div><div className="formRow"><button type="button" className="submit" onClick={() => void handleGenerateCode()} disabled={isSubmitting || isGeneratingCode}>{isGeneratingCode ? "Generating..." : "Generate Code"}</button></div><div className="formRow"><label className="label">Method Name *</label><input className="input dbColor" name="methodName" value={formData.methodName} onChange={handleChange} /></div><div style={{ width: "100%", display: "flex" }}>{errors.methodName && <span className="error">{errors.methodName}</span>}</div><div className="formRow"><label className="label">Description</label><textarea className="input dbColor" name="description" value={formData.description} onChange={handleChange} rows={3} /></div><div className="formRow"><label className="label">Active</label><input name="isActive" type="checkbox" checked={formData.isActive} onChange={handleChange} className="checkbox" /></div><div className="formRow"><label className="label">Requires Reference</label><input name="requiresReference" type="checkbox" checked={formData.requiresReference} onChange={handleChange} className="checkbox" /></div>{errors.submit && <span className="error">{errors.submit}</span>}<div className="formRowSubmit"><button className="submit pbColor lColor1" type="button" onClick={handleSubmit} disabled={isSubmitting}>{isSubmitting ? "Saving..." : isEditing ? "Update Method" : "Save Method"}</button><button className="submit lColor1 cancel-button" type="button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button></div></form><div onClick={() => params.setForm(false)}><Overlay /></div></section>;
}

function Button({ onClick }: { onClick: () => void }) { return <button type="button" onClick={onClick} className="submit-btn">New Method</button>; }
const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, transition: "all 0.3s ease-out" };
