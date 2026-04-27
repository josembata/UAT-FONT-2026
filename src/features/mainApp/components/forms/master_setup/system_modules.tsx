import { useState, useEffect } from "react";
import Overlay from "../overlay";
import { ImStatsBars } from "react-icons/im";
import useSystemModules from "../../../hooks/master_setup/useSystemModules";
import type { SystemModule, CreateModuleDTO } from "../../../hooks/master_setup/useSystemModules";
import type { PaginationState } from "../../../shared/utils/pagination";
import { DataTable, TableContainer, SearchInput, Pagination, type Column } from "../DataTable";
import { CreateButton, RefreshButton } from "../CreateButton";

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

const showTransitionAnime: React.CSSProperties = {
  position: "fixed",
  top: "0px",
  left: "0px",
  opacity: 1,
  pointerEvents: "auto",
  transition: "all 0.3s ease-out",
};

const hideTransitionAnime: React.CSSProperties = {
  position: "fixed",
  top: "500px",
  left: "50px",
  opacity: 0,
  pointerEvents: "none",
  transition: "all 0.3s ease-out",
};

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

  const [form, setForm] = useState<boolean>(false);
  const [editingModule, setEditingModule] = useState<SystemModule | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    void fetchModules({ paged: true, page: 0, size: pagination.size, q: query });
  }, []);

  useEffect(() => {
    void fetchModules({ paged: true, page: 0, size: pagination.size, q: query });
  }, [query]);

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
    setForm(true);
  };

  const handleEdit = (module: SystemModule) => {
    setEditingModule(module);
    setForm(true);
  };

  if (loading && modules.length === 0) {
    return (
      <div className="table-container">
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <p>Loading system modules...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ position: "relative" }}>
      <Data 
        params={{ 
          modules, 
          pagination,
          loading, 
          form, 
          setForm,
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
        params={{ form, setForm }} 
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
    <div className="p-0">
      <TableContainer
        title="System Modules"
        stats={
          <div className="flex items-center gap-2 rounded-md bg-purple-600 px-3 py-1.5 text-white">
            <ImStatsBars className="h-4 w-4" />
            <span className="text-sm font-semibold">
              {params.modules.length} on this page of {params.pagination.totalElements} Modules
            </span>
          </div>
        }
        actions={
          <>
            <SearchInput
              value={params.query}
              onChange={params.setQuery}
              placeholder="Search modules..."
            />
            <RefreshButton
              onClick={params.onRefresh}
              loading={params.loading}
            />
            <CreateButton onClick={params.onOpenCreate}>
              Create Module
            </CreateButton>
          </>
        }
      >
        <DataTable
          data={params.modules}
          columns={columns}
          rowKey="id"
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
      </TableContainer>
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

  return (
    <section style={
      params.form
        ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", width: "100vw", height: "100vh", backgroundColor: "rgba(0,0,0,0.5)", zIndex: 1 }
        : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }
    }>
      <form className="form" onSubmit={(e) => e.preventDefault()}>
        <h3 style={{ marginBottom: '20px', textAlign: 'center', color: '#333' }}>
          {editingModule ? 'Edit System Module' : 'Add System Module'}
        </h3>

        <div className="formRow">
          <label className="label">Module Code *</label>
          <input
            name="moduleCode"
            value={formData.moduleCode}
            onChange={handleChange}
            className="input dbColor"
            placeholder="e.g., USR_MGT"
            maxLength={50}
            style={{ textTransform: 'uppercase' }}
            disabled={isSubmitting}
          />
        </div>
        <div style={{ width: "100%", display: 'flex' }}>
          {errors.moduleCode && <span className="error">{errors.moduleCode}</span>}
        </div>

        <div className="formRow">
          <label className="label">Module Name *</label>
          <input
            name="moduleName"
            value={formData.moduleName}
            onChange={handleChange}
            className="input dbColor"
            placeholder="e.g., User Management"
            maxLength={100}
            disabled={isSubmitting}
          />
        </div>
        <div style={{ width: "100%", display: 'flex' }}>
          {errors.moduleName && <span className="error">{errors.moduleName}</span>}
        </div>

        <div className="formRow">
          <label className="label">Description</label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            className="input dbColor"
            placeholder="Describe the module's purpose..."
            rows={4}
            disabled={isSubmitting}
          />
        </div>

        {errors.submit && (
          <div style={{ width: "100%", display: 'flex', marginBottom: '10px' }}>
            <span className="error">{errors.submit}</span>
          </div>
        )}

        <div className="formRowSubmit">
          <button
            type="button"
            className="submit pbColor lColor1"
            onClick={handleSubmit}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Saving...' : (editingModule ? 'Update Module' : 'Create Module')}
          </button>

          <button
            type="button"
            className="submit lColor1 cancel-button"
            onClick={() => { setEditingModule(null); params.setForm(false); }}
            disabled={isSubmitting}
          >
            Cancel
          </button>
        </div>
      </form>

      <div onClick={() => { setEditingModule(null); params.setForm(false); }}>
        <Overlay />
      </div>
    </section>
  );
}