import { useState, useEffect, useMemo } from "react";
import { ImStatsBars } from "react-icons/im";
import useSystemParameters from "../../../hooks/master_setup/useSystemParameters";
import type { SystemParameter, CreateParameterDTO } from "../../../hooks/master_setup/useSystemParameters";
import { DataTable, Pagination, type Column } from "../DataTable";
import { CreateButton } from "../shared/CreateButton";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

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
  const formRoute = useRouteDrivenForm();
  const [editingParam, setEditingParam] = useState<SystemParameter | null>(null);

  useEffect(() => {
    fetchParameters();
  }, []);

  useEffect(() => {
    if (!formRoute.editId) return;
    const matched = parameters.find((item) => String(item.id) === formRoute.editId);
    if (matched) setEditingParam(matched);
  }, [formRoute.editId, parameters]);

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
    formRoute.openCreate();
  };

  const handleEdit = (parameter: SystemParameter) => {
    setEditingParam(parameter);
    formRoute.openEdit(parameter.id);
  };

  const handleCloseForm = () => {
    setEditingParam(null);
    formRoute.close();
  };

  return (
    <div style={{ position: "relative" }}>
      <Data params={{ parameters, loading, error, form: formRoute.isOpen, setForm: formRoute.setOpen, onDelete: handleDelete, onRefresh: fetchParameters, onEdit: handleEdit, onOpenCreate: handleOpenCreate }} />
      <Form
        params={{ form: formRoute.isOpen, setForm: handleCloseForm }}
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
    <div className="inv-table-wrap inv-route-form-hidden">
      <div className="inv-toolbar">
        <div className="inv-toolbar-left">
          <div className="inv-toolbar-title">System Parameters</div>
          <div className="inv-toolbar-sub">Master Setup</div>
        </div>
        <div className="inv-toolbar-right">
          <div className="inv-stats-pill">
            <ImStatsBars style={{ width: 13, height: 13 }} />
            <span>{filteredData.length} / {params.parameters.length}</span>
          </div>
          <div className="inv-search-wrap">
            <input className="inv-search" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Search parameters..." />
          </div>
          <button type="button" className="inv-action-btn inv-action-btn-secondary" onClick={() => void params.onRefresh()} disabled={params.loading}>
            <span>{params.loading ? "Refreshing..." : "Refresh"}</span>
          </button>
          <CreateButton onClick={params.onOpenCreate}>New Parameter</CreateButton>
        </div>
      </div>
      <DataTable
        data={paginatedData}
        columns={columns}
        rowKey="id"
        serialNumberStart={(currentPage - 1) * pageSize + 1}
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

  if (!params.form) return null;
  return (
    <div className="inv-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) { setEditingParam(null); params.setForm(false); } }}>
      <div className="inv-modal" onClick={(e) => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div>
              <div className="inv-modal-title">{editingParam ? "Edit System Parameter" : "New System Parameter"}</div>
              <div className="inv-modal-subtitle">Configure a named parameter and the value the platform should consume.</div>
            </div>
          </div>
          <button className="inv-modal-close" onClick={() => { setEditingParam(null); params.setForm(false); }}>×</button>
        </div>
        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title"><span className="inv-form-section-title-text">Parameter Setup</span><div className="inv-form-section-line" /></div>
            <div className="inv-form-grid">
              <div className="inv-field">
                <label className="inv-label inv-label-req">Parameter Code</label>
                <input className={`inv-input${errors.parameterCode ? " inv-input-error" : ""}`} name="parameterCode" value={formData.parameterCode} onChange={handleChange} placeholder="e.g., DEFAULT_CURRENCY" maxLength={100} style={{ textTransform: "uppercase" }} disabled={isSubmitting} />
                {errors.parameterCode && <span className="inv-error-msg">{errors.parameterCode}</span>}
              </div>
              <div className="inv-field">
                <label className="inv-label inv-label-req">Parameter Name</label>
                <input className={`inv-input${errors.parameterName ? " inv-input-error" : ""}`} name="parameterName" value={formData.parameterName} onChange={handleChange} placeholder="e.g., Default Currency" maxLength={150} disabled={isSubmitting} />
                {errors.parameterName && <span className="inv-error-msg">{errors.parameterName}</span>}
              </div>
              <div className="inv-field inv-form-col-span-2">
                <label className="inv-label inv-label-req">Parameter Value</label>
                <textarea className={`inv-textarea${errors.parameterValue ? " inv-input-error" : ""}`} rows={3} name="parameterValue" value={formData.parameterValue} onChange={handleChange} placeholder="Enter the parameter value..." disabled={isSubmitting} />
                {errors.parameterValue && <span className="inv-error-msg">{errors.parameterValue}</span>}
              </div>
              <div className="inv-field inv-form-col-span-2">
                <label className="inv-label">Description</label>
                <textarea className="inv-textarea" rows={3} name="description" value={formData.description} onChange={handleChange} placeholder="Describe what this parameter controls..." disabled={isSubmitting} />
              </div>
            </div>
          </div>
          {errors.submit && <div className="inv-submit-error">{errors.submit}</div>}
        </div>
        <div className="inv-modal-footer">
          <button type="button" className="inv-btn-cancel" onClick={() => { setEditingParam(null); params.setForm(false); }} disabled={isSubmitting}>Cancel</button>
          <button type="button" className="inv-btn-submit" onClick={handleSubmit} disabled={isSubmitting}>
            <span className="inv-btn-submit-accent">+</span>
            {isSubmitting ? "Saving..." : (editingParam ? "Update Parameter" : "Save Parameter")}
          </button>
        </div>
      </div>
    </div>
  );
}
