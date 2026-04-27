import { useState, useEffect, useMemo } from "react";
import Overlay from "../overlay";
import { ImStatsBars } from "react-icons/im";
import { CreateButton } from "../CreateButton";
import { RefreshButton } from "../CreateButton";
import useSystemParameters from "../../../hooks/master_setup/useSystemParameters";
import type { SystemParameter, CreateParameterDTO } from "../../../hooks/master_setup/useSystemParameters";
import { DataTable, TableContainer, SearchInput, Pagination, type Column } from "../DataTable";

interface FormProps {
  params: { form: boolean; setForm: (arg: boolean) => void };
}

interface DataProps {
  params: {
    parameters: SystemParameter[];
    loading: boolean;
    error: string | null;
    setForm: (arg: boolean) => void;
    form: boolean;
    onDelete: (id: number) => Promise<void>;
    onRefresh: () => Promise<unknown>;
    onEdit: (parameter: SystemParameter) => void;
    onOpenCreate: () => void;
  };
}

export default function SystemParametersForm() {
  const { parameters, loading, error, fetchParameters, createParameter, updateParameter, deleteParameter } = useSystemParameters();
  const [form, setForm] = useState(false);
  const [editingParam, setEditingParam] = useState<SystemParameter | null>(null);

  useEffect(() => {
    fetchParameters();
  }, []);

  const handleDelete = async (id: number) => {
    if (window.confirm("Are you sure you want to delete this parameter?")) {
      try {
        await deleteParameter(id);
      } catch {
        alert("Failed to delete parameter");
      }
    }
  };

  const handleOpenCreate = () => {
    setEditingParam(null);
    setForm(true);
  };

  const handleEdit = (parameter: SystemParameter) => {
    setEditingParam(parameter);
    setForm(true);
  };

  return (
    <div style={{ position: "relative" }}>
      <Data params={{ parameters, loading, error, form, setForm, onDelete: handleDelete, onRefresh: fetchParameters, onEdit: handleEdit, onOpenCreate: handleOpenCreate }} />
      <Form
        params={{ form, setForm }}
        onSave={async (dto) => {
          if (editingParam?.id) {
            return updateParameter(editingParam.id, dto);
          }
          return createParameter(dto);
        }}
        editingParam={editingParam}
        setEditingParam={setEditingParam}
      />
    </div>
  );
}

// ===================== DATA =====================
function Data({ params }: DataProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filteredData = useMemo(() => {
    return params.parameters.filter(row => {
      return Object.entries(row).some(([, val]) => {
        if (val === null) return false;
        return val.toString().toLowerCase().includes(searchTerm.toLowerCase());
      });
    });
  }, [params.parameters, searchTerm]);

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredData.slice(start, start + pageSize);
  }, [filteredData, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredData.length / pageSize);

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const truncateText = (text: string | null, maxLength: number = 40) => {
    if (!text) return "-";
    return text.length > maxLength ? text.substring(0, maxLength) + "..." : text;
  };

  const columns: Column<SystemParameter>[] = [
    { key: 'parameterName', label: 'Parameter Name', sortable: true, render: (value) => <span className="font-semibold text-gray-900">{value}</span> },
    { key: 'parameterValue', label: 'Value', sortable: true, render: (value) => truncateText(value as string) },
    { key: 'description', label: 'Description', sortable: true, render: (value) => truncateText(value as string) },
    { key: 'updatedAt', label: 'Last Updated', sortable: true, render: (value) => value ? formatDateTime(value as string) : '-' },
  ];

  return (
    <div className="p-0">
      <TableContainer
        title="System Parameters"
        stats={
          <div className="flex items-center gap-2 rounded-md bg-purple-600 px-3 py-1.5 text-white">
            <ImStatsBars className="h-4 w-4" />
            <span className="text-sm font-semibold">{filteredData.length} of {params.parameters.length} Parameters</span>
          </div>
        }
        actions={
          <>
            <SearchInput value={searchTerm} onChange={setSearchTerm} placeholder="Search parameters..." />
            <RefreshButton onClick={params.onRefresh} />
            <CreateButton onClick={params.onOpenCreate}>New Parameter</CreateButton>
          </>
        }
      >
        <DataTable
          data={paginatedData}
          columns={columns}
          rowKey="id"
          loading={params.loading}
          onEdit={params.onEdit}
          onDelete={(row) => params.onDelete(row.id)}
          emptyMessage="No parameters found"
        />
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          pageSize={pageSize}
          totalItems={filteredData.length}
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

// ===================== FORM =====================
interface FormExtendedProps extends FormProps {
  onSave: (data: CreateParameterDTO) => Promise<SystemParameter>;
  editingParam: SystemParameter | null;
  setEditingParam: (p: SystemParameter | null) => void;
}

function Form({ params, onSave, editingParam, setEditingParam }: FormExtendedProps) {
  const [formData, setFormData] = useState({
    parameterCode: editingParam?.parameterCode || "",
    parameterName: editingParam?.parameterName || "",
    parameterValue: editingParam?.parameterValue || "",
    description: editingParam?.description || "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editingParam) {
      setFormData({
        parameterCode: editingParam.parameterCode,
        parameterName: editingParam.parameterName,
        parameterValue: editingParam.parameterValue,
        description: editingParam.description || "",
      });
      return;
    }

    if (params.form) {
      setFormData({ parameterCode: "", parameterName: "", parameterValue: "", description: "" });
    }
  }, [editingParam, params.form]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const validate = () => {
    const newErrors: any = {};
    
    if (!formData.parameterCode.trim()) {
      newErrors.parameterCode = "Parameter code is required";
    } else if (formData.parameterCode.length < 3) {
      newErrors.parameterCode = "Must be at least 3 characters";
    } else if (formData.parameterCode.length > 100) {
      newErrors.parameterCode = "Maximum 100 characters";
    } else if (!/^[A-Z0-9_]+$/.test(formData.parameterCode)) {
      newErrors.parameterCode = "Only uppercase letters, numbers, and underscores";
    }
    
    if (!formData.parameterName.trim()) {
      newErrors.parameterName = "Parameter name is required";
    } else if (formData.parameterName.length > 150) {
      newErrors.parameterName = "Maximum 150 characters";
    }
    
    if (!formData.parameterValue.trim()) {
      newErrors.parameterValue = "Parameter value is required";
    }
    
    return newErrors;
  };

  const handleSubmit = async () => {
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      const dto: CreateParameterDTO = {
        parameterCode: formData.parameterCode,
        parameterName: formData.parameterName,
        parameterValue: formData.parameterValue,
        description: formData.description || undefined,
      };
      await onSave(dto);
      setFormData({ parameterCode: "", parameterName: "", parameterValue: "", description: "" });
      setEditingParam(null);
      params.setForm(false);
    } catch {
      setErrors({ submit: "Failed to save parameter. Please try again." });
      return;
    } finally {
      setIsSubmitting(false);
    }
    setErrors({});
  };

  return (
    <section style={params.form ? { ...showTransitionAnime, display:"flex", justifyContent:"center", alignItems:"center", width:"100vw", height:"100vh", backgroundColor:"rgba(0,0,0,0.5)", zIndex:1 } : { ...hideTransitionAnime, height:"0px", overflow:"hidden", zIndex:-2 }}>
      <form className="form" onSubmit={(e)=>e.preventDefault()}>
        <h3 style={{ marginBottom: '20px', textAlign: 'center', color: '#333' }}>
          System Parameter
        </h3>

        <div className="formRow">
          <label className="label">Parameter Code *</label>
          <input 
            className="input dbColor" 
            name="parameterCode" 
            value={formData.parameterCode} 
            onChange={handleChange}
            placeholder="e.g., DEFAULT_CURRENCY"
            maxLength={100}
            style={{ textTransform: 'uppercase' }}
          />
        </div>
        <div style={{ width: "100%", display: 'flex' }}>
          {errors.parameterCode && <span className="error">{errors.parameterCode}</span>}
        </div>

        <div className="formRow">
          <label className="label">Parameter Name *</label>
          <input 
            className="input dbColor" 
            name="parameterName" 
            value={formData.parameterName} 
            onChange={handleChange}
            placeholder="e.g., Default Currency"
            maxLength={150}
          />
        </div>
        <div style={{ width: "100%", display: 'flex' }}>
          {errors.parameterName && <span className="error">{errors.parameterName}</span>}
        </div>

        <div className="formRow">
          <label className="label">Parameter Value *</label>
          <textarea 
            className="input dbColor" 
            rows={3} 
            name="parameterValue" 
            value={formData.parameterValue} 
            onChange={handleChange}
            placeholder="Enter the parameter value..."
          />
        </div>
        <div style={{ width: "100%", display: 'flex' }}>
          {errors.parameterValue && <span className="error">{errors.parameterValue}</span>}
        </div>

        <div className="formRow">
          <label className="label">Description</label>
          <textarea 
            className="input dbColor" 
            rows={3} 
            name="description" 
            value={formData.description} 
            onChange={handleChange}
            placeholder="Describe what this parameter controls..."
          />
        </div>

        <div className="formRowSubmit">
          {errors.submit && <div style={{ width: "100%", marginBottom: "10px" }}><span className="error">{errors.submit}</span></div>}
          <button type="button" className="submit pbColor lColor1" onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : (editingParam ? "Update Parameter" : "Save Parameter")}
          </button>
          <button type="button" className="submit lColor1 cancel-button" onClick={() => { setEditingParam(null); params.setForm(false); }} disabled={isSubmitting}>
            Cancel
          </button>
        </div>
      </form>

      <div onClick={() => { setEditingParam(null); params.setForm(false); }}><Overlay /></div>
    </section>
  );
}

const showTransitionAnime: React.CSSProperties = { position:"fixed", top:"0px", left:"0px", opacity:1, transition:"all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position:"fixed", top:"500px", left:"50px", opacity:0, transition:"all 0.3s ease-out" };