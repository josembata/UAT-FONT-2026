import { useEffect, useState, useMemo } from "react";
import Overlay from "../overlay";
import { ImStatsBars } from "react-icons/im";
import useInvestorTypes from "../../../hooks/investor_config/useInvestorTypes";
import type { InvestorType, CreateInvestorTypeDTO } from "../../../hooks/investor_config/useInvestorTypes";
import { api } from "../../../../../config/api";
import { DataTable, TableContainer, SearchInput, Pagination, Badge, type Column } from "../DataTable";
import { CreateButton } from "../CreateButton";

interface FormProps { params: { form: boolean; setForm: (arg: boolean) => void } }
interface DataProps { params: { rows: InvestorType[]; loading: boolean; error: string | null; form: boolean; setForm: (arg: boolean) => void; onDelete: (id: number) => Promise<void>; onEdit: (item: InvestorType) => void; filterStatus: string; setFilterStatus: (v: string) => void } }

export default function InvestorTypesForm() {
  const { investorTypes, loading, error, fetchInvestorTypes, createInvestorType, deleteInvestorType, updateInvestorType } = useInvestorTypes();
  const [form, setForm] = useState(false);
  const [filterStatus, setFilterStatus] = useState("all");
  const [editingItem, setEditingItem] = useState<InvestorType | null>(null);
  useEffect(() => { fetchInvestorTypes(); }, []);
  const handleDelete = async (id: number) => { if (window.confirm("Delete this type?")) await deleteInvestorType(id); };
  const handleEdit = (item: InvestorType) => { setEditingItem(item); setForm(true); };
  const handleCloseForm = () => { setEditingItem(null); setForm(false); };
  return <div style={{ position: "relative" }}><Data params={{ rows: investorTypes, loading, error, form, setForm, onDelete: handleDelete, onEdit: handleEdit, filterStatus, setFilterStatus }} /><Form params={{ form, setForm }} onCreate={createInvestorType} editingItem={editingItem} onUpdate={updateInvestorType} onCloseForm={handleCloseForm} /></div>;
}

function Data({ params }: DataProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filtered = useMemo(() => {
    return params.rows.filter((r) => {
      const text = [r.investorTypeCode, r.investorTypeName].join(" ").toLowerCase();
      const matchesSearch = text.includes(searchTerm.toLowerCase());
      const matchesFilter = params.filterStatus === "all" || (params.filterStatus === "active" ? r.isActive : !r.isActive);
      return matchesSearch && matchesFilter;
    });
  }, [params.rows, searchTerm, params.filterStatus]);

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const totalPages = Math.ceil(filtered.length / pageSize);
  const activeCount = params.rows.filter((r) => r.isActive).length;

  const columns: Column<InvestorType>[] = [
    {
      key: 'investorTypeCode',
      label: 'Code',
      sortable: true,
      width: '150px',
      render: (value) => <span className="font-semibold text-gray-900">{value}</span>,
    },
    {
      key: 'investorTypeName',
      label: 'Name',
      sortable: true,
    },
    {
      key: 'isActive',
      label: 'Status',
      sortable: true,
      render: (value) => (
        <Badge variant={value ? 'success' : 'danger'}>
          {value ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
  ];

  return (
    <div className="p-0">
      <TableContainer
        title="Investor Types"
        stats={
          <div className="flex items-center gap-2 rounded-md bg-purple-600 px-3 py-1.5 text-white">
            <ImStatsBars className="h-4 w-4" />
            <span className="text-sm font-semibold">
              {filtered.length} of {params.rows.length} Types
            </span>
          </div>
        }
        actions={
          <>
            <SearchInput
              value={searchTerm}
              onChange={setSearchTerm}
              placeholder="Search investor types..."
            />
            <CreateButton onClick={() => params.setForm(true)}>
              New Type
            </CreateButton>
          </>
        }
      >
        <div className="mb-4 flex gap-2">
          <button
            onClick={() => params.setFilterStatus("all")}
            className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
              params.filterStatus === "all"
                ? "bg-purple-600 text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            All ({params.rows.length})
          </button>
          <button
            onClick={() => params.setFilterStatus("active")}
            className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
              params.filterStatus === "active"
                ? "bg-purple-600 text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            Active ({activeCount})
          </button>
          <button
            onClick={() => params.setFilterStatus("inactive")}
            className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
              params.filterStatus === "inactive"
                ? "bg-purple-600 text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            Inactive ({params.rows.length - activeCount})
          </button>
        </div>

        <DataTable
          data={paginatedData}
          columns={columns}
          rowKey="id"
          loading={params.loading}
          onEdit={params.onEdit}
          onDelete={(row) => params.onDelete(row.id)}
          emptyMessage="No types found"
        />

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          pageSize={pageSize}
          totalItems={filtered.length}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
        />
      </TableContainer>
    </div>
  );
}

interface FormExtendedProps extends FormProps { onCreate: (data: CreateInvestorTypeDTO) => Promise<InvestorType>; editingItem?: InvestorType | null; onUpdate?: (id: number, data: CreateInvestorTypeDTO) => Promise<InvestorType>; onCloseForm?: () => void }
function Form({ params, onCreate, editingItem, onUpdate, onCloseForm }: FormExtendedProps) {
  const [formData, setFormData] = useState({ investorTypeCode: "", investorTypeName: "", isActive: true });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);
  useEffect(() => { if (editingItem) { setFormData({ investorTypeCode: editingItem.investorTypeCode, investorTypeName: editingItem.investorTypeName, isActive: editingItem.isActive }); } }, [editingItem]);
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => { const { name, value, type, checked } = e.target; setFormData({ ...formData, [name]: type === "checkbox" ? checked : value }); };
  const handleSubmit = async () => { const v: Record<string, string> = {}; if (!formData.investorTypeCode.trim()) v.investorTypeCode = "Code required"; if (!formData.investorTypeName.trim()) v.investorTypeName = "Name required"; if (Object.keys(v).length > 0) { setErrors(v); return; } setIsSubmitting(true); try { if (editingItem && onUpdate) { await onUpdate(editingItem.id, formData); } else { await onCreate(formData); } setFormData({ investorTypeCode: "", investorTypeName: "", isActive: true }); setErrors({}); params.setForm(false); onCloseForm?.();} catch { setErrors({ submit: "Failed to save type" }); } finally { setIsSubmitting(false); } };
  const handleGenerateCode = async () => { setIsGeneratingCode(true); try { const response = await api.post<{ value: string }>("/foundation/number-sequences/generate/INVESTOR_TYPE"); setFormData((prev) => ({ ...prev, investorTypeCode: response.data.value || "" })); } catch { setErrors((prev) => ({ ...prev, submit: "Failed to generate code" })); } finally { setIsGeneratingCode(false); } };
  return <section style={params.form ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" } : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }}><form className="form" onSubmit={(e) => e.preventDefault()}><h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>{editingItem ? "Edit Investor Type" : "Add Investor Type"}</h3><div className="formRow"><label className="label">Code *</label><input name="investorTypeCode" value={formData.investorTypeCode} onChange={handleChange} className="input dbColor" /></div><div style={{ width: "100%", display: "flex" }}>{errors.investorTypeCode && <span className="error">{errors.investorTypeCode}</span>}</div><div className="formRow"><button type="button" className="submit" onClick={() => void handleGenerateCode()} disabled={isSubmitting || isGeneratingCode}>{isGeneratingCode ? "Generating..." : "Generate Code"}</button></div><div className="formRow"><label className="label">Name *</label><input name="investorTypeName" value={formData.investorTypeName} onChange={handleChange} className="input dbColor" /></div><div style={{ width: "100%", display: "flex" }}>{errors.investorTypeName && <span className="error">{errors.investorTypeName}</span>}</div><div className="formRow"><label className="label">Active</label><input name="isActive" type="checkbox" checked={formData.isActive} onChange={handleChange} className="checkbox" /></div>{errors.submit && <span className="error">{errors.submit}</span>}<div className="formRowSubmit"><button type="button" className="submit pbColor lColor1" onClick={handleSubmit} disabled={isSubmitting}>{isSubmitting ? "Saving..." : editingItem ? "Update Type" : "Save Type"}</button><button type="button" className="submit lColor1 cancel-button" onClick={() => { params.setForm(false); onCloseForm?.(); }} disabled={isSubmitting}>Cancel</button></div></form><div onClick={() => { params.setForm(false); onCloseForm?.(); }}><Overlay /></div></section>;
}

const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, transition: "all 0.3s ease-out" };
