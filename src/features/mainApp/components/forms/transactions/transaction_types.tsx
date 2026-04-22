import { useEffect, useState } from "react";
import Overlay from "../overlay";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import "../table.css";
import { RiDeleteBin5Line } from "react-icons/ri";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { ImStatsBars } from "react-icons/im";
import useTransactionTypes from "../../../hooks/transactions/useTransactionTypes";
import type { TransactionType, CreateTransactionTypeDTO } from "../../../hooks/transactions/useTransactionTypes";
import { api } from "../../../../../config/api";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps {
  params: {
    rows: TransactionType[];
    loading: boolean;
    setForm: (arg: boolean) => void;
    form: boolean;
    onEdit: (item: TransactionType) => void;
    onDelete: (id: number) => Promise<void>;
  }
}

export default function TransactionTypesForm() {
  const { transactionTypes, loading, fetchTransactionTypes, createTransactionType, updateTransactionType, deleteTransactionType } = useTransactionTypes();
  const [form, setForm] = useState(false);
  const [editingType, setEditingType] = useState<TransactionType | null>(null);
  useEffect(() => { fetchTransactionTypes(); }, []);

  const handleOpenCreate = () => { setEditingType(null); setForm(true); };
  const handleEdit = (item: TransactionType) => { setEditingType(item); setForm(true); };
  const handleFormVisibility = (isOpen: boolean) => { setForm(isOpen); if (!isOpen) setEditingType(null); };
  const handleDelete = async (id: number) => { if (window.confirm("Delete this type?")) await deleteTransactionType(id); };

  return (
    <div style={{ position: "relative" }}>
      <Data params={{ rows: transactionTypes, loading, form, setForm: handleFormVisibility, onEdit: handleEdit, onDelete: handleDelete }} />
      <Form
        params={{ form, setForm: handleFormVisibility }}
        onCreate={createTransactionType}
        onUpdate={updateTransactionType}
        editingType={editingType}
      />
      {!form && <Button onClick={handleOpenCreate} />}
    </div>
  );
}

function Data({ params }: DataProps) {
  const [sortField, setSortField] = useState<keyof TransactionType>("typeName");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [searchTerm, setSearchTerm] = useState("");
  const SortIcon = ({ field }: { field: keyof TransactionType }) => sortField !== field ? <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} /> : sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;
  const filtered = params.rows.filter((r) => [r.typeCode, r.typeName, r.description || ""].join(" ").toLowerCase().includes(searchTerm.toLowerCase()));
  const sorted = [...filtered].sort((a, b) => { const av = String(a[sortField] ?? ""); const bv = String(b[sortField] ?? ""); return sortDirection === "asc" ? av.localeCompare(bv) : bv.localeCompare(av); });
  return <div className="table-container"><div className="top-sub-container-left"><h2 className="heading"><span>Transaction Types</span><span className="gradient-line"></span><span className="data-stats"><ImStatsBars style={{ fontSize: "15px" }} /><span>{filtered.length} of {params.rows.length} Types</span></span></h2><div className="top-sub-container-right"><div className="table-search"><input type="text" placeholder="Search transaction types..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div></div></div><table className="table"><thead><tr className="th-row"><th onClick={() => { setSortField("typeCode"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }} className="round-top-left-corner">Code <SortIcon field="typeCode" /></th><th onClick={() => { setSortField("typeName"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Name <SortIcon field="typeName" /></th><th onClick={() => { setSortField("description"); setSortDirection(sortDirection === "asc" ? "desc" : "asc"); }}>Description <SortIcon field="description" /></th><th className="round-top-right-corner">Actions</th></tr></thead><tbody>{sorted.map((row) => <tr key={row.id} className="td-row"><td><strong>{row.typeCode}</strong></td><td>{row.typeName}</td><td>{row.description || "-"}</td><td><div className="actions-column"><span className="action-button" title="Edit" onClick={() => params.onEdit(row)} style={{ cursor: "pointer" }}><HiOutlinePencilSquare /></span><span className="action-button" title="Delete" onClick={() => params.onDelete(row.id)} style={{ cursor: "pointer" }}><RiDeleteBin5Line /></span></div></td></tr>)}{sorted.length === 0 && <tr><td colSpan={4} className="no-results">{params.loading ? "Loading..." : "No results found"}</td></tr>}</tbody></table></div>;
}

interface FormExtendedProps extends FormProps {
  onCreate: (data: CreateTransactionTypeDTO) => Promise<TransactionType>;
  onUpdate: (id: number, data: CreateTransactionTypeDTO) => Promise<TransactionType>;
  editingType: TransactionType | null;
}

const emptyForm = { typeCode: "", typeName: "", description: "", isActive: true };

function Form({ params, onCreate, onUpdate, editingType }: FormExtendedProps) {
  const [formData, setFormData] = useState({ typeCode: "", typeName: "", description: "", isActive: true });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);

  useEffect(() => {
    if (editingType) {
      setFormData({
        typeCode: editingType.typeCode || "",
        typeName: editingType.typeName || "",
        description: editingType.description || "",
        isActive: editingType.isActive,
      });
      setErrors({});
    } else {
      setFormData(emptyForm);
      setErrors({});
    }
  }, [editingType]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { const { name, value, type } = e.target; const checked = (e.target as HTMLInputElement).checked; setFormData({ ...formData, [name]: type === "checkbox" ? checked : value }); };
  const handleGenerateCode = async () => {
    setIsGeneratingCode(true);
    try {
      const response = await api.post<{ value: string }>("/foundation/number-sequences/generate/TXN_TYPE");
      setFormData((prev) => ({ ...prev, typeCode: response.data.value || "" }));
      setErrors((prev) => ({ ...prev, typeCode: "", submit: "" }));
    } catch {
      setErrors((prev) => ({ ...prev, submit: "Failed to generate code" }));
    } finally {
      setIsGeneratingCode(false);
    }
  };
  const handleSubmit = async () => { const v: Record<string, string> = {}; if (!formData.typeCode.trim()) v.typeCode = "Code required"; if (!formData.typeName.trim()) v.typeName = "Name required"; if (Object.keys(v).length > 0) { setErrors(v); return; } setIsSubmitting(true); try { const payload = { ...formData, typeCode: formData.typeCode.trim().toUpperCase(), typeName: formData.typeName.trim(), description: formData.description || undefined }; if (editingType) await onUpdate(editingType.id, payload); else await onCreate(payload); setFormData(emptyForm); setErrors({}); params.setForm(false);} catch { setErrors({ submit: "Failed to save type" }); } finally { setIsSubmitting(false); } };
  const isEditing = !!editingType;
  return <section style={params.form ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", position: "fixed", top: "0px", left: "0px", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" } : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }}><form className="form" onSubmit={(e) => e.preventDefault()}><h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>{isEditing ? "Edit Transaction Type" : "Add Transaction Type"}</h3><div className="formRow"><label className="label">Type Code *</label><input className="input dbColor" name="typeCode" value={formData.typeCode} onChange={handleChange} /></div><div style={{ width: "100%", display: "flex" }}>{errors.typeCode && <span className="error">{errors.typeCode}</span>}</div><div className="formRow"><button type="button" className="submit" onClick={() => void handleGenerateCode()} disabled={isSubmitting || isGeneratingCode}>{isGeneratingCode ? "Generating..." : "Generate Code"}</button></div><div className="formRow"><label className="label">Type Name *</label><input className="input dbColor" name="typeName" value={formData.typeName} onChange={handleChange} /></div><div style={{ width: "100%", display: "flex" }}>{errors.typeName && <span className="error">{errors.typeName}</span>}</div><div className="formRow"><label className="label">Description</label><textarea className="input dbColor" name="description" value={formData.description} onChange={handleChange} rows={3} /></div><div className="formRow"><label className="label">Active</label><input name="isActive" type="checkbox" checked={formData.isActive} onChange={handleChange} className="checkbox" /></div>{errors.submit && <span className="error">{errors.submit}</span>}<div className="formRowSubmit"><button className="submit pbColor lColor1" type="button" onClick={handleSubmit} disabled={isSubmitting}>{isSubmitting ? "Saving..." : isEditing ? "Update Type" : "Save Type"}</button><button className="submit lColor1 cancel-button" type="button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button></div></form><div onClick={() => params.setForm(false)}><Overlay /></div></section>;
}

function Button({ onClick }: { onClick: () => void }) { return <button type="button" onClick={onClick} className="submit-btn">New Type</button>; }
const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, transition: "all 0.3s ease-out" };
