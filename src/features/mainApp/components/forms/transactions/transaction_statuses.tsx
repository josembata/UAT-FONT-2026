import { useEffect, useState } from "react";
import Overlay from "../overlay";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import "../table.css";
import { RiDeleteBin5Line } from "react-icons/ri";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { ImStatsBars } from "react-icons/im";
import useTransactionStatuses from "../../../hooks/transactions/useTransactionStatuses";
import type { TransactionStatus, CreateTransactionStatusDTO } from "../../../hooks/transactions/useTransactionStatuses";
import { api } from "../../../../../config/api";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps {
  params: {
    rows: TransactionStatus[];
    loading: boolean;
    setForm: (arg: boolean) => void;
    form: boolean;
    onEdit: (item: TransactionStatus) => void;
    onDelete: (id: number) => Promise<void>;
  }
}

export default function TransactionStatusesForm() {
  const { transactionStatuses, loading, fetchTransactionStatuses, createTransactionStatus, updateTransactionStatus, deleteTransactionStatus } = useTransactionStatuses();
  const [form, setForm] = useState(false);
  const [editingStatus, setEditingStatus] = useState<TransactionStatus | null>(null);
  useEffect(() => { fetchTransactionStatuses(); }, []);

  const handleOpenCreate = () => { setEditingStatus(null); setForm(true); };
  const handleEdit = (item: TransactionStatus) => { setEditingStatus(item); setForm(true); };
  const handleFormVisibility = (isOpen: boolean) => { setForm(isOpen); if (!isOpen) setEditingStatus(null); };
  const handleDelete = async (id: number) => { if (window.confirm("Delete this status?")) await deleteTransactionStatus(id); };

  return (
    <div style={{ position: "relative" }}>
      <Data params={{ rows: transactionStatuses, loading, form, setForm: handleFormVisibility, onEdit: handleEdit, onDelete: handleDelete }} />
      <Form
        params={{ form, setForm: handleFormVisibility }}
        onCreate={createTransactionStatus}
        onUpdate={updateTransactionStatus}
        editingStatus={editingStatus}
      />
      {!form && <Button onClick={handleOpenCreate} />}
    </div>
  );
}

function Data({ params }: DataProps) {
  const [sortField, setSortField] = useState<keyof TransactionStatus>("statusName");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [searchTerm, setSearchTerm] = useState("");
  const SortIcon = ({ field }: { field: keyof TransactionStatus }) => sortField !== field ? <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} /> : sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;
  const filtered = params.rows.filter((r) => [r.statusCode, r.statusName, r.description || ""].join(" ").toLowerCase().includes(searchTerm.toLowerCase()));
  const sorted = [...filtered].sort((a, b) => { const av = String(a[sortField] ?? ""); const bv = String(b[sortField] ?? ""); return sortDirection === "asc" ? av.localeCompare(bv) : bv.localeCompare(av); });
  return <div className="table-container"><div className="top-sub-container-left"><h2 className="heading"><span>Transaction Statuses</span><span className="gradient-line"></span><span className="data-stats"><ImStatsBars style={{ fontSize: "15px" }} /><span>{filtered.length} of {params.rows.length} Statuses</span></span></h2><div className="top-sub-container-right"><div className="table-search"><input type="text" placeholder="Search statuses..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div></div></div><table className="table"><thead><tr className="th-row"><th onClick={() => { setSortField("statusCode"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }} className="round-top-left-corner">Code <SortIcon field="statusCode" /></th><th onClick={() => { setSortField("statusName"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Name <SortIcon field="statusName" /></th><th onClick={() => { setSortField("description"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Description <SortIcon field="description" /></th><th className="round-top-right-corner">Actions</th></tr></thead><tbody>{sorted.map((row) => <tr key={row.id} className="td-row"><td><strong>{row.statusCode}</strong></td><td>{row.statusName}</td><td>{row.description || "-"}</td><td><div className="actions-column"><span className="action-button" title="Edit" onClick={() => params.onEdit(row)} style={{ cursor: "pointer" }}><HiOutlinePencilSquare /></span><span className="action-button" title="Delete" onClick={() => params.onDelete(row.id)} style={{ cursor: "pointer" }}><RiDeleteBin5Line /></span></div></td></tr>)}{sorted.length === 0 && <tr><td colSpan={4} className="no-results">{params.loading ? "Loading..." : "No results found"}</td></tr>}</tbody></table></div>;
}

interface FormExtendedProps extends FormProps {
  onCreate: (data: CreateTransactionStatusDTO) => Promise<TransactionStatus>;
  onUpdate: (id: number, data: CreateTransactionStatusDTO) => Promise<TransactionStatus>;
  editingStatus: TransactionStatus | null;
}

const emptyForm = { statusCode: "", statusName: "", description: "", isFinal: false, isActive: true };

function Form({ params, onCreate, onUpdate, editingStatus }: FormExtendedProps) {
  const [formData, setFormData] = useState({ statusCode: "", statusName: "", description: "", isFinal: false, isActive: true });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);

  useEffect(() => {
    if (editingStatus) {
      setFormData({
        statusCode: editingStatus.statusCode || "",
        statusName: editingStatus.statusName || "",
        description: editingStatus.description || "",
        isFinal: editingStatus.isFinal,
        isActive: editingStatus.isActive,
      });
      setErrors({});
    } else {
      setFormData(emptyForm);
      setErrors({});
    }
  }, [editingStatus]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { const { name, value, type } = e.target; const checked = (e.target as HTMLInputElement).checked; setFormData({ ...formData, [name]: type === "checkbox" ? checked : value }); };
  const handleGenerateCode = async () => {
    setIsGeneratingCode(true);
    try {
      const response = await api.post<{ value: string }>("/foundation/number-sequences/generate/TXN_STATUS");
      setFormData((prev) => ({ ...prev, statusCode: response.data.value || "" }));
      setErrors((prev) => ({ ...prev, statusCode: "", submit: "" }));
    } catch {
      setErrors((prev) => ({ ...prev, submit: "Failed to generate code" }));
    } finally {
      setIsGeneratingCode(false);
    }
  };
  const handleSubmit = async () => { const v: Record<string, string> = {}; if (!formData.statusCode.trim()) v.statusCode = "Code required"; if (!formData.statusName.trim()) v.statusName = "Name required"; if (Object.keys(v).length > 0) { setErrors(v); return; } setIsSubmitting(true); try { const payload = { ...formData, statusCode: formData.statusCode.trim().toUpperCase(), statusName: formData.statusName.trim(), description: formData.description || undefined }; if (editingStatus) await onUpdate(editingStatus.id, payload); else await onCreate(payload); setFormData(emptyForm); setErrors({}); params.setForm(false);} catch { setErrors({ submit: "Failed to save status" }); } finally { setIsSubmitting(false); } };
  const isEditing = !!editingStatus;
  return <section style={params.form ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", position: "fixed", top: "0px", left: "0px", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" } : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }}><form className="form" onSubmit={(e) => e.preventDefault()}><h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>{isEditing ? "Edit Transaction Status" : "Add Transaction Status"}</h3><div className="formRow"><label className="label">Status Code *</label><input className="input dbColor" name="statusCode" value={formData.statusCode} onChange={handleChange} /></div><div style={{ width: "100%", display: "flex" }}>{errors.statusCode && <span className="error">{errors.statusCode}</span>}</div><div className="formRow"><button type="button" className="submit" onClick={() => void handleGenerateCode()} disabled={isSubmitting || isGeneratingCode}>{isGeneratingCode ? "Generating..." : "Generate Code"}</button></div><div className="formRow"><label className="label">Status Name *</label><input className="input dbColor" name="statusName" value={formData.statusName} onChange={handleChange} /></div><div style={{ width: "100%", display: "flex" }}>{errors.statusName && <span className="error">{errors.statusName}</span>}</div><div className="formRow"><label className="label">Description</label><textarea className="input dbColor" name="description" value={formData.description} onChange={handleChange} rows={3} /></div><div className="formRow"><label className="label">Final Status</label><input name="isFinal" type="checkbox" checked={formData.isFinal} onChange={handleChange} className="checkbox" /></div><div className="formRow"><label className="label">Active</label><input name="isActive" type="checkbox" checked={formData.isActive} onChange={handleChange} className="checkbox" /></div>{errors.submit && <span className="error">{errors.submit}</span>}<div className="formRowSubmit"><button className="submit pbColor lColor1" type="button" onClick={handleSubmit} disabled={isSubmitting}>{isSubmitting ? "Saving..." : isEditing ? "Update Status" : "Save Status"}</button><button className="submit lColor1 cancel-button" type="button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button></div></form><div onClick={() => params.setForm(false)}><Overlay /></div></section>;
}

function Button({ onClick }: { onClick: () => void }) { return <button type="button" onClick={onClick} className="submit-btn">New Status</button>; }
const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, transition: "all 0.3s ease-out" };
