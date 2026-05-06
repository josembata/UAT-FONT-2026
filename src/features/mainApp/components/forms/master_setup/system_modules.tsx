import { useState, useEffect } from "react";
import { ImStatsBars } from "react-icons/im";
import useSystemModules from "../../../hooks/master_setup/useSystemModules";
import type { SystemModule, CreateModuleDTO } from "../../../hooks/master_setup/useSystemModules";
import type { PaginationState } from "../../../shared/utils/pagination";
import { DataTable, Pagination, type Column } from "../DataTable";
import { CreateButton } from "../shared/CreateButton";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

interface FormProps {
  params: {
    form: boolean;
    setForm: (arg: boolean) => void;
  };
}

interface DataProps {
  params: {
    modules: SystemModule[];
    pagination: PaginationState;
    loading: boolean;
    setForm: (arg: boolean) => void;
    form: boolean;
    query: string;
    setQuery: (value: string) => void;
    onDelete: (id: number) => Promise<void>;
    onRefresh: () => Promise<void>;
    onEdit: (module: SystemModule) => void;
    onOpenCreate: () => void;
    onPageChange: (page: number) => void;
    onPageSizeChange: (size: number) => void;
  };
}

export default function SystemModulesForm() {
  const { 
    modules, 
    pagination,
    loading, 
    fetchModules, 
    createModule, 
    updateModule,
    deleteModule 
  } = useSystemModules();

  const formRoute = useRouteDrivenForm();
  const [editingModule, setEditingModule] = useState<SystemModule | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    void fetchModules({ paged: true, page: 0, size: pagination.size, q: query });
  }, []);

  useEffect(() => {
    void fetchModules({ paged: true, page: 0, size: pagination.size, q: query });
  }, [query]);

  useEffect(() => {
    if (!formRoute.editId) return;
    const matched = modules.find((item) => String(item.id) === formRoute.editId);
    if (matched) setEditingModule(matched);
  }, [formRoute.editId, modules]);

  const handleDelete = async (id: number) => {
    if (window.confirm("Are you sure you want to delete this module?")) {
      try {
        await deleteModule(id);
      } catch (err) {
        alert("Failed to delete module");
      }
    }
  };

  const handleRefresh = async () => {
    await fetchModules({ paged: true, page: pagination.page, size: pagination.size, q: query });
  };

  const handleOpenCreate = () => {
    setEditingModule(null);
    formRoute.openCreate();
  };

  const handleEdit = (module: SystemModule) => {
    setEditingModule(module);
    formRoute.openEdit(module.id);
  };

  const handleCloseForm = () => {
    setEditingModule(null);
    formRoute.close();
  };

  return (
    <div style={{ position: "relative" }}>
      <Data 
        params={{ 
          modules, 
          pagination,
          loading, 
          form: formRoute.isOpen, 
          setForm: formRoute.setOpen,
          query,
          setQuery,
          onDelete: handleDelete,
          onRefresh: handleRefresh,
          onEdit: handleEdit,
          onOpenCreate: handleOpenCreate,
          onPageChange: (page) => void fetchModules({ paged: true, page, size: pagination.size, q: query }),
          onPageSizeChange: (size) => void fetchModules({ paged: true, page: 0, size, q: query })
        }} 
      />
      <Form 
        params={{ form: formRoute.isOpen, setForm: handleCloseForm }} 
        onSave={async (data) => {
          if (editingModule?.id) {
            return updateModule(editingModule.id, data);
          }
          return createModule(data);
        }}
        editingModule={editingModule}
        setEditingModule={setEditingModule}
      />
    </div>
  );
}

function Data({ params }: DataProps) {
  const columns: Column<SystemModule>[] = [
    {
      key: 'moduleCode',
      label: 'Code',
      sortable: true,
      width: '150px',
      render: (value) => <span className="font-semibold text-gray-900">{value}</span>,
    },
    {
      key: 'moduleName',
      label: 'Name',
      sortable: true,
    },
    {
      key: 'description',
      label: 'Description',
      sortable: true,
      render: (value) => {
        if (!value) return '-';
        return value.length > 50 ? `${value.substring(0, 50)}...` : value;
      },
    },
  ];

  const totalPages = Math.ceil(params.pagination.totalElements / params.pagination.size);

  return (
    <div className="inv-table-wrap inv-route-form-hidden">
      <div className="inv-toolbar">
        <div className="inv-toolbar-left">
          <div className="inv-toolbar-title">System Modules</div>
          <div className="inv-toolbar-sub">Master Setup</div>
        </div>
        <div className="inv-toolbar-right">
          <div className="inv-stats-pill">
            <ImStatsBars style={{ width: 13, height: 13 }} />
            <span>{params.modules.length} / {params.pagination.totalElements}</span>
          </div>
          <div className="inv-search-wrap">
            <input className="inv-search" value={params.query} onChange={(e) => params.setQuery(e.target.value)} placeholder="Search modules..." />
          </div>
          <button type="button" className="inv-action-btn inv-action-btn-secondary" onClick={() => void params.onRefresh()} disabled={params.loading}>
            <span>{params.loading ? "Refreshing..." : "Refresh"}</span>
          </button>
          <CreateButton onClick={params.onOpenCreate}>Create Module</CreateButton>
        </div>
      </div>
      <DataTable
        data={params.modules}
        columns={columns}
        rowKey="id"
        serialNumberStart={params.pagination.page * params.pagination.size + 1}
        loading={params.loading}
        onEdit={params.onEdit}
        onDelete={(row) => params.onDelete(row.id)}
        emptyMessage="No modules found"
      />
      <Pagination
        currentPage={params.pagination.page + 1}
        totalPages={totalPages}
        pageSize={params.pagination.size}
        totalItems={params.pagination.totalElements}
        onPageChange={(page) => params.onPageChange(page - 1)}
        onPageSizeChange={params.onPageSizeChange}
      />
    </div>
  );
}

interface FormExtendedProps extends FormProps {
  onSave: (data: CreateModuleDTO) => Promise<SystemModule>;
  editingModule: SystemModule | null;
  setEditingModule: (module: SystemModule | null) => void;
}

function Form({ params, onSave, editingModule, setEditingModule }: FormExtendedProps) {
  const [formData, setFormData] = useState({
    moduleCode: editingModule?.moduleCode || "",
    moduleName: editingModule?.moduleName || "",
    description: editingModule?.description || ""
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editingModule) {
      setFormData({
        moduleCode: editingModule.moduleCode,
        moduleName: editingModule.moduleName,
        description: editingModule.description || ""
      });
      return;
    }

    if (params.form) {
      setFormData({ moduleCode: "", moduleName: "", description: "" });
    }
  }, [editingModule, params.form]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.moduleCode.trim()) {
      newErrors.moduleCode = "Module code is required";
    } else if (formData.moduleCode.length < 2) {
      newErrors.moduleCode = "Must be at least 2 characters";
    } else if (formData.moduleCode.length > 50) {
      newErrors.moduleCode = "Maximum 50 characters";
    } else if (!/^[A-Z0-9_]+$/.test(formData.moduleCode)) {
      newErrors.moduleCode = "Only uppercase letters, numbers, and underscores";
    }

    if (!formData.moduleName.trim()) {
      newErrors.moduleName = "Module name is required";
    } else if (formData.moduleName.length > 100) {
      newErrors.moduleName = "Maximum 100 characters";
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
      const moduleData: CreateModuleDTO = {
        moduleCode: formData.moduleCode,
        moduleName: formData.moduleName,
        description: formData.description || undefined
      };

      await onSave(moduleData);

      setFormData({ moduleCode: "", moduleName: "", description: "" });
      setErrors({});
      setEditingModule(null);
      params.setForm(false);
    } catch (err) {
      setErrors({ submit: editingModule ? 'Failed to update module. Please try again.' : 'Failed to save module. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!params.form) return null;
  return (
    <div className="inv-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) { setEditingModule(null); params.setForm(false); } }}>
      <div className="inv-modal" onClick={(e) => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div>
              <div className="inv-modal-title">{editingModule ? "Edit System Module" : "New System Module"}</div>
              <div className="inv-modal-subtitle">Define module identity and descriptive context for system navigation.</div>
            </div>
          </div>
          <button className="inv-modal-close" onClick={() => { setEditingModule(null); params.setForm(false); }}>×</button>
        </div>
        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title"><span className="inv-form-section-title-text">Module Setup</span><div className="inv-form-section-line" /></div>
            <div className="inv-form-grid">
              <div className="inv-field">
                <label className="inv-label inv-label-req">Module Code</label>
                <input name="moduleCode" value={formData.moduleCode} onChange={handleChange} className={`inv-input${errors.moduleCode ? " inv-input-error" : ""}`} placeholder="e.g., USR_MGT" maxLength={50} style={{ textTransform: "uppercase" }} disabled={isSubmitting} />
                {errors.moduleCode && <span className="inv-error-msg">{errors.moduleCode}</span>}
              </div>
              <div className="inv-field">
                <label className="inv-label inv-label-req">Module Name</label>
                <input name="moduleName" value={formData.moduleName} onChange={handleChange} className={`inv-input${errors.moduleName ? " inv-input-error" : ""}`} placeholder="e.g., User Management" maxLength={100} disabled={isSubmitting} />
                {errors.moduleName && <span className="inv-error-msg">{errors.moduleName}</span>}
              </div>
              <div className="inv-field inv-form-col-span-2">
                <label className="inv-label">Description</label>
                <textarea name="description" value={formData.description} onChange={handleChange} className="inv-textarea" placeholder="Describe the module's purpose..." rows={4} disabled={isSubmitting} />
              </div>
            </div>
          </div>
          {errors.submit && <div className="inv-submit-error">{errors.submit}</div>}
        </div>
        <div className="inv-modal-footer">
          <button type="button" className="inv-btn-cancel" onClick={() => { setEditingModule(null); params.setForm(false); }} disabled={isSubmitting}>Cancel</button>
          <button type="button" className="inv-btn-submit" onClick={handleSubmit} disabled={isSubmitting}>
            <span className="inv-btn-submit-accent">+</span>
            {isSubmitting ? "Saving..." : (editingModule ? "Update Module" : "Create Module")}
          </button>
        </div>
      </div>
    </div>
  );
}
