import { useEffect, useState, useMemo } from "react";
import { ImStatsBars } from "react-icons/im";
import useRiskCategories from "../../../hooks/investor_config/useRiskCategories";
import type { RiskCategory, CreateRiskCategoryDTO } from "../../../hooks/investor_config/useRiskCategories";
import { api } from "../../../../../config/api";
import { DataTable, TableContainer, SearchInput, Pagination, type Column } from "../DataTable";
import { CreateButton } from "../CreateButton";
import { FormField } from "../shared/FormField";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps { params: { rows: RiskCategory[]; loading: boolean; error: string | null; form: boolean; setForm: (arg: boolean) => void; onDelete: (id: number) => Promise<void>; onEdit: (item: RiskCategory) => void; onOpenCreate: () => void } }

export default function RiskCategoriesForm() {
  const { riskCategories, loading, error, fetchRiskCategories, createRiskCategory, deleteRiskCategory, updateRiskCategory } = useRiskCategories();
  const formRoute = useRouteDrivenForm();
  const [editingItem, setEditingItem] = useState<RiskCategory | null>(null);
  useEffect(() => { fetchRiskCategories(); }, []);
  useEffect(() => {
    if (!formRoute.editId) return;
    const matched = riskCategories.find((item) => String(item.id) === formRoute.editId);
    if (matched) setEditingItem(matched);
  }, [formRoute.editId, riskCategories]);
  const handleDelete = async (id: number) => { if (window.confirm("Delete this risk category?")) await deleteRiskCategory(id); };
  const handleEdit = (item: RiskCategory) => { setEditingItem(item); formRoute.openEdit(item.id); };
  const handleCloseForm = () => { setEditingItem(null); formRoute.close(); };
  const handleOpenCreate = () => { setEditingItem(null); formRoute.openCreate(); };
  return <div style={{ position: "relative" }}><Data params={{ rows: riskCategories, loading, error, form: formRoute.isOpen, setForm: formRoute.setOpen, onDelete: handleDelete, onEdit: handleEdit, onOpenCreate: handleOpenCreate }} /><Form params={{ form: formRoute.isOpen, setForm: handleCloseForm }} onCreate={createRiskCategory} editingItem={editingItem} onUpdate={updateRiskCategory} onCloseForm={handleCloseForm} /></div>;
}

function Data({ params }: DataProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filtered = useMemo(() => params.rows.filter((r) => [r.riskCode, r.riskName, String(r.riskRank ?? ""), r.description || ""].join(" ").toLowerCase().includes(searchTerm.toLowerCase())), [params.rows, searchTerm]);
  const paginatedData = useMemo(() => { const start = (currentPage - 1) * pageSize; return filtered.slice(start, start + pageSize); }, [filtered, currentPage, pageSize]);
  const totalPages = Math.ceil(filtered.length / pageSize);

  const columns: Column<RiskCategory>[] = [
    { key: 'riskCode', label: 'Code', sortable: true, width: '120px', render: (value) => <span className="font-semibold text-gray-900">{value}</span> },
    { key: 'riskName', label: 'Name', sortable: true },
    { key: 'riskRank', label: 'Rank', sortable: true, width: '100px', render: (value) => value ?? '-' },
    { key: 'description', label: 'Description', sortable: true, render: (value) => value || '-' },
  ];
  return (
    <div className="p-0 inv-route-form-hidden">
      <TableContainer title="Risk Categories" stats={<div className="flex items-center gap-2 rounded-md bg-purple-600 px-3 py-1.5 text-white"><ImStatsBars className="h-4 w-4" /><span className="text-sm font-semibold">{filtered.length} of {params.rows.length} Categories</span></div>} actions={<><SearchInput value={searchTerm} onChange={setSearchTerm} placeholder="Search risk categories..." /><CreateButton onClick={params.onOpenCreate}>New Category</CreateButton></>}>
        <DataTable data={paginatedData} columns={columns} rowKey="id" loading={params.loading} onEdit={params.onEdit} onDelete={(row) => params.onDelete(row.id)} emptyMessage="No categories found" />
        <Pagination currentPage={currentPage} totalPages={totalPages} pageSize={pageSize} totalItems={filtered.length} onPageChange={setCurrentPage} onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }} />
      </TableContainer>
    </div>
  );
}

interface FormExtendedProps extends FormProps { onCreate: (data: CreateRiskCategoryDTO) => Promise<RiskCategory>; editingItem?: RiskCategory | null; onUpdate?: (id: number, data: CreateRiskCategoryDTO) => Promise<RiskCategory>; onCloseForm?: () => void }
function Form({ params, onCreate, editingItem, onUpdate, onCloseForm }: FormExtendedProps) {
  const [formData, setFormData] = useState({ riskCode: "", riskName: "", riskRank: "", description: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);
  useEffect(() => {
    if (editingItem) {
      setFormData({ riskCode: editingItem.riskCode, riskName: editingItem.riskName, riskRank: editingItem.riskRank ? String(editingItem.riskRank) : "", description: editingItem.description || "" });
      setErrors({});
      return;
    }
    if (params.form) {
      setFormData({ riskCode: "", riskName: "", riskRank: "", description: "" });
      setErrors({});
    }
  }, [editingItem, params.form]);
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const handleGenerateCode = async () => { setIsGeneratingCode(true); try { const response = await api.post<{ value: string }>("/foundation/number-sequences/generate/RISK_CAT"); setFormData((prev) => ({ ...prev, riskCode: response.data.value || "" })); } catch { setErrors((prev) => ({ ...prev, submit: "Failed to generate code" })); } finally { setIsGeneratingCode(false); } };
  const handleSubmit = async () => { const v: Record<string, string> = {}; if (!formData.riskCode.trim()) v.riskCode = "Code required"; if (!formData.riskName.trim()) v.riskName = "Name required"; if (formData.riskRank && Number(formData.riskRank) < 1) v.riskRank = "Must be positive"; if (Object.keys(v).length > 0) { setErrors(v); return; } setIsSubmitting(true); try { const payload = { riskCode: formData.riskCode, riskName: formData.riskName, riskRank: formData.riskRank ? Number(formData.riskRank) : undefined, description: formData.description || undefined }; if (editingItem && onUpdate) { await onUpdate(editingItem.id, payload); } else { await onCreate(payload); } setFormData({ riskCode: "", riskName: "", riskRank: "", description: "" }); setErrors({}); params.setForm(false); onCloseForm?.(); } catch { setErrors({ submit: "Failed to save category" }); } finally { setIsSubmitting(false); } };
  if (!params.form) return null;
  return (
    <div className="inv-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) { params.setForm(false); onCloseForm?.(); } }}>
      <div className="inv-modal" onClick={(e) => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div>
              <div className="inv-modal-title">{editingItem ? "Edit Risk Category" : "New Risk Category"}</div>
              <div className="inv-modal-subtitle">Set ranking bands used for suitability and investor profiling.</div>
            </div>
          </div>
          <button className="inv-modal-close" onClick={() => { params.setForm(false); onCloseForm?.(); }}>×</button>
        </div>
        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title"><span className="inv-form-section-title-text">Risk Matrix</span><div className="inv-form-section-line" /></div>
            <div className="inv-form-grid">
              <FormField label="Risk Code" req error={errors.riskCode}>
                <div className="inv-code-wrap">
                  <input name="riskCode" value={formData.riskCode} onChange={handleChange} className={`inv-input${errors.riskCode ? " inv-input-error" : ""}`} placeholder="e.g. RISK_HIGH" disabled={isSubmitting || isGeneratingCode} />
                  <button type="button" className="inv-btn-generate" onClick={() => void handleGenerateCode()} disabled={isSubmitting || isGeneratingCode}>{isGeneratingCode ? "…" : "Generate"}</button>
                </div>
              </FormField>
              <FormField label="Risk Name" req error={errors.riskName}>
                <input name="riskName" value={formData.riskName} onChange={handleChange} className={`inv-input${errors.riskName ? " inv-input-error" : ""}`} placeholder="Enter risk category name" disabled={isSubmitting} />
              </FormField>
              <FormField label="Risk Rank" error={errors.riskRank}>
                <input name="riskRank" type="number" min="1" value={formData.riskRank} onChange={handleChange} className={`inv-input${errors.riskRank ? " inv-input-error" : ""}`} placeholder="e.g. 3" disabled={isSubmitting} />
              </FormField>
              <div className="inv-form-col-span-2">
                <FormField label="Description">
                  <textarea name="description" value={formData.description} onChange={handleChange} className="inv-textarea" placeholder="Describe the suitability level and expected controls..." rows={4} disabled={isSubmitting} />
                </FormField>
              </div>
            </div>
          </div>
          {errors.submit && <div className="inv-submit-error">{errors.submit}</div>}
        </div>
        <div className="inv-modal-footer">
          <button type="button" className="inv-btn-cancel" onClick={() => { params.setForm(false); onCloseForm?.(); }} disabled={isSubmitting}>Cancel</button>
          <button type="button" className="inv-btn-submit" onClick={handleSubmit} disabled={isSubmitting}>
            <span className="inv-btn-submit-accent">+</span>
            {isSubmitting ? (editingItem ? "Updating..." : "Creating...") : (editingItem ? "Update Category" : "Create Category")}
          </button>
        </div>
      </div>
    </div>
  );
}
