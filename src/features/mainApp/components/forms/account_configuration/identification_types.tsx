import { useEffect, useState, useMemo } from "react";
import { ImStatsBars } from "react-icons/im";
import useIdentificationTypes from "../../../hooks/investor_config/useIdentificationTypes";
import type { IdentificationType, CreateIdentificationTypeDTO } from "../../../hooks/investor_config/useIdentificationTypes";
import { api } from "../../../../../config/api";
import { DataTable, TableContainer, SearchInput, Pagination, Badge, type Column } from "../DataTable";
import { CreateButton } from "../CreateButton";
import { FormField } from "../shared/FormField";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps { params: { rows: IdentificationType[]; loading: boolean; error: string | null; form: boolean; setForm: (arg: boolean) => void; onEdit: (item: IdentificationType) => void; onDelete: (id: number) => Promise<void>; filterStatus: string; setFilterStatus: (v: string) => void; onOpenCreate: () => void } }

export default function IdentificationTypesForm() {
  const { identificationTypes, loading, error, fetchIdentificationTypes, createIdentificationType, updateIdentificationType, deleteIdentificationType } = useIdentificationTypes();
  const formRoute = useRouteDrivenForm();
  const [editingIdType, setEditingIdType] = useState<IdentificationType | null>(null);
  const [filterStatus, setFilterStatus] = useState("all");
  useEffect(() => { fetchIdentificationTypes(); }, []);
  useEffect(() => {
    if (!formRoute.editId) return;
    const matched = identificationTypes.find((item) => String(item.id) === formRoute.editId);
    if (matched) setEditingIdType(matched);
  }, [formRoute.editId, identificationTypes]);
  const handleDelete = async (id: number) => { if (window.confirm("Delete this type?")) await deleteIdentificationType(id); };
  const handleEdit = (item: IdentificationType) => { setEditingIdType(item); formRoute.openEdit(item.id); };
  const handleCloseForm = () => { setEditingIdType(null); formRoute.close(); };
  const handleOpenCreate = () => { setEditingIdType(null); formRoute.openCreate(); };
  return <div style={{ position: "relative" }}><Data params={{ rows: identificationTypes, loading, error, form: formRoute.isOpen, setForm: formRoute.setOpen, onEdit: handleEdit, onDelete: handleDelete, filterStatus, setFilterStatus, onOpenCreate: handleOpenCreate }} /><Form params={{ form: formRoute.isOpen, setForm: handleCloseForm }} editingIdType={editingIdType} onCreate={createIdentificationType} onUpdate={updateIdentificationType} /></div>;
}

function Data({ params }: DataProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filtered = useMemo(() => {
    return params.rows.filter((r) => {
      const text = [r.idTypeCode, r.idTypeName].join(" ").toLowerCase();
      const matchesSearch = text.includes(searchTerm.toLowerCase());
      const matchesFilter = params.filterStatus === "all" || (params.filterStatus === "active" ? r.isActive : !r.isActive);
      return matchesSearch && matchesFilter;
    });
  }, [params.rows, searchTerm, params.filterStatus]);

  const paginatedData = useMemo(() => { const start = (currentPage - 1) * pageSize; return filtered.slice(start, start + pageSize); }, [filtered, currentPage, pageSize]);
  const totalPages = Math.ceil(filtered.length / pageSize);
  const activeCount = params.rows.filter((r) => r.isActive).length;

  const columns: Column<IdentificationType>[] = [
    { key: 'idTypeCode', label: 'Code', sortable: true, width: '150px', render: (value) => <span className="font-semibold text-gray-900">{value}</span> },
    { key: 'idTypeName', label: 'Name', sortable: true },
    { key: 'isActive', label: 'Status', sortable: true, render: (value) => <Badge variant={value ? 'success' : 'danger'}>{value ? 'Active' : 'Inactive'}</Badge> },
  ];
  return (
    <div className="p-0 inv-route-form-hidden">
      <TableContainer title="Identification Types" stats={<div className="flex items-center gap-2 rounded-md bg-purple-600 px-3 py-1.5 text-white"><ImStatsBars className="h-4 w-4" /><span className="text-sm font-semibold">{filtered.length} of {params.rows.length} Types</span></div>} actions={<><SearchInput value={searchTerm} onChange={setSearchTerm} placeholder="Search identification types..." /><CreateButton onClick={params.onOpenCreate}>New Identification Type</CreateButton></>}>
        <div className="mb-4 flex gap-2">
          <button onClick={() => params.setFilterStatus("all")} className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${params.filterStatus === "all" ? "bg-purple-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}>All ({params.rows.length})</button>
          <button onClick={() => params.setFilterStatus("active")} className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${params.filterStatus === "active" ? "bg-purple-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}>Active ({activeCount})</button>
          <button onClick={() => params.setFilterStatus("inactive")} className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${params.filterStatus === "inactive" ? "bg-purple-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}>Inactive ({params.rows.length - activeCount})</button>
        </div>
        <DataTable data={paginatedData} columns={columns} rowKey="id" loading={params.loading} onEdit={params.onEdit} onDelete={(row) => params.onDelete(row.id)} emptyMessage="No types found" />
        <Pagination currentPage={currentPage} totalPages={totalPages} pageSize={pageSize} totalItems={filtered.length} onPageChange={setCurrentPage} onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }} />
      </TableContainer>
    </div>
  );
}

interface FormExtendedProps extends FormProps { editingIdType: IdentificationType | null; onCreate: (data: CreateIdentificationTypeDTO) => Promise<IdentificationType>; onUpdate: (id: number, data: Partial<CreateIdentificationTypeDTO>) => Promise<IdentificationType> }
function Form({ params, editingIdType, onCreate, onUpdate }: FormExtendedProps) {
  const [formData, setFormData] = useState({ idTypeCode: "", idTypeName: "", isActive: true });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);
  useEffect(() => {
    if (editingIdType) {
      setFormData({ idTypeCode: editingIdType.idTypeCode || "", idTypeName: editingIdType.idTypeName || "", isActive: !!editingIdType.isActive });
      setErrors({});
      return;
    }
    if (params.form) {
      setFormData({ idTypeCode: "", idTypeName: "", isActive: true });
      setErrors({});
    }
  }, [editingIdType, params.form]);
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => { const { name, value, type, checked } = e.target; setFormData({ ...formData, [name]: type === "checkbox" ? checked : value }); };
  const handleGenerateCode = async () => { setIsGeneratingCode(true); try { const response = await api.post<{ value: string }>("/foundation/number-sequences/generate/ID_TYPE"); setFormData((prev) => ({ ...prev, idTypeCode: response.data.value || "" })); } catch { setErrors((prev) => ({ ...prev, submit: "Failed to generate code" })); } finally { setIsGeneratingCode(false); } };
  const handleSubmit = async () => { const v: Record<string, string> = {}; if (!formData.idTypeCode.trim()) v.idTypeCode = "Code required"; if (!formData.idTypeName.trim()) v.idTypeName = "Name required"; if (Object.keys(v).length > 0) { setErrors(v); return; } setIsSubmitting(true); try { if (editingIdType) { await onUpdate(editingIdType.id, formData); } else { await onCreate(formData); } setFormData({ idTypeCode: "", idTypeName: "", isActive: true }); setErrors({}); params.setForm(false); } catch { setErrors({ submit: editingIdType ? "Failed to update type" : "Failed to save type" }); } finally { setIsSubmitting(false); } };
  if (!params.form) return null;
  return (
    <div className="inv-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) params.setForm(false); }}>
      <div className="inv-modal" onClick={(e) => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div>
              <div className="inv-modal-title">{editingIdType ? "Edit Identification Type" : "New Identification Type"}</div>
              <div className="inv-modal-subtitle">Set up valid identity document categories for investor onboarding.</div>
            </div>
          </div>
          <button className="inv-modal-close" onClick={() => params.setForm(false)}>×</button>
        </div>
        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title"><span className="inv-form-section-title-text">Identity Mapping</span><div className="inv-form-section-line" /></div>
            <div className="inv-form-grid">
              <FormField label="Type Code" req error={errors.idTypeCode}>
                <div className="inv-code-wrap">
                  <input name="idTypeCode" value={formData.idTypeCode} onChange={handleChange} className={`inv-input${errors.idTypeCode ? " inv-input-error" : ""}`} placeholder="e.g. PASSPORT" disabled={isSubmitting || isGeneratingCode} />
                  <button type="button" className="inv-btn-generate" onClick={() => void handleGenerateCode()} disabled={isSubmitting || isGeneratingCode}>{isGeneratingCode ? "…" : "Generate"}</button>
                </div>
              </FormField>
              <FormField label="Type Name" req error={errors.idTypeName}>
                <input name="idTypeName" value={formData.idTypeName} onChange={handleChange} className={`inv-input${errors.idTypeName ? " inv-input-error" : ""}`} placeholder="Enter identification type" disabled={isSubmitting} />
              </FormField>
              <div className="inv-checkbox-group">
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
            {isSubmitting ? (editingIdType ? "Updating..." : "Creating...") : (editingIdType ? "Update Type" : "Create Type")}
          </button>
        </div>
      </div>
    </div>
  );
}
