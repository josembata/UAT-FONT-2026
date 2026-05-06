import { useEffect, useState, useMemo } from "react";
import { ImStatsBars } from "react-icons/im";
import useDocumentTypes from "../../../hooks/investor_config/useDocumentTypes";
import type { DocumentType, CreateDocumentTypeDTO } from "../../../hooks/investor_config/useDocumentTypes";
import { api } from "../../../../../config/api";
import { DataTable, TableContainer, SearchInput, Pagination, Badge, type Column } from "../DataTable";
import { CreateButton } from "../CreateButton";
import { FormField } from "../shared/FormField";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps { params: { rows: DocumentType[]; loading: boolean; error: string | null; form: boolean; setForm: (arg: boolean) => void; onEdit: (item: DocumentType) => void; onDelete: (id: number) => Promise<void>; filterAppliesTo: string; setFilterAppliesTo: (v: string) => void; onOpenCreate: () => void } }

export default function DocumentTypesForm() {
  const { documentTypes, loading, error, fetchDocumentTypes, createDocumentType, updateDocumentType, deleteDocumentType } = useDocumentTypes();
  const formRoute = useRouteDrivenForm();
  const [editingDocType, setEditingDocType] = useState<DocumentType | null>(null);
  const [filterAppliesTo, setFilterAppliesTo] = useState("all");
  useEffect(() => { fetchDocumentTypes(); }, []);
  useEffect(() => {
    if (!formRoute.editId) return;
    const matched = documentTypes.find((item) => String(item.id) === formRoute.editId);
    if (matched) setEditingDocType(matched);
  }, [formRoute.editId, documentTypes]);
  const handleDelete = async (id: number) => { if (window.confirm("Delete this document type?")) await deleteDocumentType(id); };
  const handleEdit = (item: DocumentType) => { setEditingDocType(item); formRoute.openEdit(item.id); };
  const handleCloseForm = () => { setEditingDocType(null); formRoute.close(); };
  const handleOpenCreate = () => { setEditingDocType(null); formRoute.openCreate(); };
  return <div style={{ position: "relative" }}><Data params={{ rows: documentTypes, loading, error, form: formRoute.isOpen, setForm: formRoute.setOpen, onEdit: handleEdit, onDelete: handleDelete, filterAppliesTo, setFilterAppliesTo, onOpenCreate: handleOpenCreate }} /><Form params={{ form: formRoute.isOpen, setForm: handleCloseForm }} editingDocType={editingDocType} onCreate={createDocumentType} onUpdate={updateDocumentType} /></div>;
}

function Data({ params }: DataProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filtered = useMemo(() => {
    return params.rows.filter((r) => {
      const text = [r.documentCode, r.documentName, r.appliesTo].join(" ").toLowerCase();
      const matchesSearch = text.includes(searchTerm.toLowerCase());
      const matchesFilter = params.filterAppliesTo === "all" || r.appliesTo === params.filterAppliesTo;
      return matchesSearch && matchesFilter;
    });
  }, [params.rows, searchTerm, params.filterAppliesTo]);

  const paginatedData = useMemo(() => { const start = (currentPage - 1) * pageSize; return filtered.slice(start, start + pageSize); }, [filtered, currentPage, pageSize]);
  const totalPages = Math.ceil(filtered.length / pageSize);
  const appliesToOptions = Array.from(new Set(params.rows.map((r) => r.appliesTo)));

  const columns: Column<DocumentType>[] = [
    { key: 'documentCode', label: 'Code', sortable: true, width: '120px', render: (value) => <span className="font-semibold text-gray-900">{value}</span> },
    { key: 'documentName', label: 'Name', sortable: true },
    { key: 'appliesTo', label: 'Applies To', sortable: true, width: '150px' },
    { key: 'isMandatory', label: 'Mandatory', sortable: true, width: '120px', render: (value) => <Badge variant={value ? 'warning' : 'default'}>{value ? 'Yes' : 'No'}</Badge> },
    { key: 'isActive', label: 'Status', sortable: true, width: '120px', render: (value) => <Badge variant={value ? 'success' : 'danger'}>{value ? 'Active' : 'Inactive'}</Badge> },
  ];
  return (
    <div className="p-0 inv-route-form-hidden">
      <TableContainer title="Document Types" stats={<div className="flex items-center gap-2 rounded-md bg-purple-600 px-3 py-1.5 text-white"><ImStatsBars className="h-4 w-4" /><span className="text-sm font-semibold">{filtered.length} of {params.rows.length} Types</span></div>} actions={<><SearchInput value={searchTerm} onChange={setSearchTerm} placeholder="Search document types..." /><CreateButton onClick={params.onOpenCreate}>New Document Type</CreateButton></>}>
        <div className="mb-4">
          <select className="rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500" value={params.filterAppliesTo} onChange={(e) => params.setFilterAppliesTo(e.target.value)}>
            <option value="all">All Applies To</option>
            {appliesToOptions.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
        </div>
        <DataTable data={paginatedData} columns={columns} rowKey="id" loading={params.loading} onEdit={params.onEdit} onDelete={(row) => params.onDelete(row.id)} emptyMessage="No document types found" />
        <Pagination currentPage={currentPage} totalPages={totalPages} pageSize={pageSize} totalItems={filtered.length} onPageChange={setCurrentPage} onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }} />
      </TableContainer>
    </div>
  );
}

interface FormExtendedProps extends FormProps { editingDocType: DocumentType | null; onCreate: (data: CreateDocumentTypeDTO) => Promise<DocumentType>; onUpdate: (id: number, data: Partial<CreateDocumentTypeDTO>) => Promise<DocumentType> }
function Form({ params, editingDocType, onCreate, onUpdate }: FormExtendedProps) {
  const [formData, setFormData] = useState({ documentCode: "", documentName: "", appliesTo: "", isMandatory: false, isActive: true });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);

  useEffect(() => {
    if (editingDocType) {
      setFormData({ documentCode: editingDocType.documentCode || "", documentName: editingDocType.documentName || "", appliesTo: editingDocType.appliesTo || "", isMandatory: !!editingDocType.isMandatory, isActive: !!editingDocType.isActive });
      setErrors({});
      return;
    }
    if (params.form) {
      setFormData({ documentCode: "", documentName: "", appliesTo: "", isMandatory: false, isActive: true });
      setErrors({});
    }
  }, [editingDocType, params.form]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => { const { name, value, type } = e.target; const checked = (e.target as HTMLInputElement).checked; setFormData({ ...formData, [name]: type === "checkbox" ? checked : value }); };
  const handleGenerateCode = async () => { setIsGeneratingCode(true); try { const response = await api.post<{ value: string }>("/foundation/number-sequences/generate/DOC_TYPE"); setFormData((prev) => ({ ...prev, documentCode: response.data.value || "" })); } catch { setErrors((prev) => ({ ...prev, submit: "Failed to generate code" })); } finally { setIsGeneratingCode(false); } };
  const handleSubmit = async () => { const v: Record<string, string> = {}; if (!formData.documentCode.trim()) v.documentCode = "Code required"; if (!formData.documentName.trim()) v.documentName = "Name required"; if (!formData.appliesTo.trim()) v.appliesTo = "Applies To required"; if (Object.keys(v).length > 0) { setErrors(v); return; } setIsSubmitting(true); try { if (editingDocType) { await onUpdate(editingDocType.id, formData); } else { await onCreate(formData); } setFormData({ documentCode: "", documentName: "", appliesTo: "", isMandatory: false, isActive: true }); setErrors({}); params.setForm(false);} catch { setErrors({ submit: editingDocType ? "Failed to update type" : "Failed to save type" }); } finally { setIsSubmitting(false); } };
  if (!params.form) return null;
  return (
    <div className="inv-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) params.setForm(false); }}>
      <div className="inv-modal" onClick={(e) => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div>
              <div className="inv-modal-title">{editingDocType ? "Edit Document Type" : "New Document Type"}</div>
              <div className="inv-modal-subtitle">Configure onboarding and compliance document requirements.</div>
            </div>
          </div>
          <button className="inv-modal-close" onClick={() => params.setForm(false)}>×</button>
        </div>
        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title"><span className="inv-form-section-title-text">Document Definition</span><div className="inv-form-section-line" /></div>
            <div className="inv-form-grid">
              <FormField label="Document Code" req error={errors.documentCode}>
                <div className="inv-code-wrap">
                  <input name="documentCode" value={formData.documentCode} onChange={handleChange} className={`inv-input${errors.documentCode ? " inv-input-error" : ""}`} placeholder="e.g. CERT_INCORP" disabled={isSubmitting || isGeneratingCode} />
                  <button type="button" className="inv-btn-generate" onClick={() => void handleGenerateCode()} disabled={isSubmitting || isGeneratingCode}>{isGeneratingCode ? "…" : "Generate"}</button>
                </div>
              </FormField>
              <FormField label="Document Name" req error={errors.documentName}>
                <input name="documentName" value={formData.documentName} onChange={handleChange} className={`inv-input${errors.documentName ? " inv-input-error" : ""}`} placeholder="Enter document name" disabled={isSubmitting} />
              </FormField>
              <FormField label="Applies To" req error={errors.appliesTo}>
                <select name="appliesTo" value={formData.appliesTo} onChange={handleChange} className={`inv-select${errors.appliesTo ? " inv-input-error" : ""}`} disabled={isSubmitting}>
                  <option value="">Select audience...</option>
                  <option value="Individual">Individual</option>
                  <option value="Company">Company</option>
                  <option value="Both">Both</option>
                </select>
              </FormField>
              <div className="inv-checkbox-group">
                <label className="inv-checkbox-label"><input name="isMandatory" type="checkbox" checked={formData.isMandatory} onChange={handleChange} disabled={isSubmitting} />Mandatory document</label>
                <label className="inv-checkbox-label"><input name="isActive" type="checkbox" checked={formData.isActive} onChange={handleChange} disabled={isSubmitting} />Active type</label>
              </div>
            </div>
          </div>
          {errors.submit && <div className="inv-submit-error">{errors.submit}</div>}
        </div>
        <div className="inv-modal-footer">
          <button type="button" className="inv-btn-cancel" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
          <button type="button" className="inv-btn-submit" onClick={handleSubmit} disabled={isSubmitting}>
            <span className="inv-btn-submit-accent">+</span>
            {isSubmitting ? (editingDocType ? "Updating..." : "Creating...") : (editingDocType ? "Update Type" : "Create Type")}
          </button>
        </div>
      </div>
    </div>
  );
}
