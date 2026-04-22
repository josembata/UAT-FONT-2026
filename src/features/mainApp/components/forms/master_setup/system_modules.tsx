import { useState, useEffect } from "react";
import Overlay from "../overlay";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import "../table.css";
import { RiDeleteBin5Line } from "react-icons/ri";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { ImStatsBars } from "react-icons/im";
import useSystemModules from "../../../hooks/master_setup/useSystemModules";
import type { SystemModule, CreateModuleDTO } from "../../../hooks/master_setup/useSystemModules";
import ServerPaginationControls from "../../../shared/components/serverPaginationControls";
import type { PaginationState } from "../../../shared/utils/pagination";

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
  const [sortField, setSortField] = useState<keyof SystemModule>("moduleName");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const handleSortClick = (field: keyof SystemModule) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const SortIcon = ({ field }: { field: keyof SystemModule }) => {
    if (sortField !== field)
      return <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} />;
    return sortDirection === "asc"
      ? <FaArrowUpLong style={{ marginLeft: 5 }} />
      : <FaArrowDownLong style={{ marginLeft: 5 }} />;
  };

  const filteredData = params.modules;

  const totalCount = params.pagination.totalElements;
  const visibleCount = filteredData.length;

  const sortedData = [...filteredData].sort((a, b) => {
    const aValue = a[sortField];
    const bValue = b[sortField];

    if (typeof aValue === "string" && typeof bValue === "string") {
      return sortDirection === "asc"
        ? aValue.localeCompare(bValue)
        : bValue.localeCompare(aValue);
    }
    return 0;
  });

  const truncateText = (text: string | null, maxLength: number = 50) => {
    if (!text) return "-";
    return text.length > maxLength ? text.substring(0, maxLength) + "..." : text;
  };

  return (
    <div className="table-container">
      <div className="top-sub-container-left">
        <h2 className="heading">
          <span>System Modules</span>
          <span className="gradient-line"></span>
          <span className="data-stats">
            <ImStatsBars style={{ fontSize: "15px" }} />
            <span>{visibleCount} on this page of {totalCount} Modules</span>
          </span>
        </h2>

        <div className="top-sub-container-right">
          <button onClick={params.onOpenCreate} className="submit-btn" type="button">
            Create Module
          </button>
          
          <button 
            className="submit-btn" 
            onClick={params.onRefresh}
            style={{ marginLeft: '10px', backgroundColor: '#64748b' }}
            disabled={params.loading}
          >
            {params.loading ? 'Refreshing...' : '🔄 Refresh'}
          </button>

          <div className="table-search">
            <input
              type="text"
              placeholder="Search modules..."
              value={params.query}
              onChange={(e) => params.setQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      {params.loading && (
        <div style={{ textAlign: 'center', padding: '10px', color: '#64748b' }}>
          Refreshing data...
        </div>
      )}

      <table className="table" data-pagination-mode="server">
        <thead>
          <tr className="th-row">
            <th className="round-top-left-corner" onClick={() => handleSortClick("moduleCode")}>
              Code <SortIcon field="moduleCode" />
            </th>
            <th onClick={() => handleSortClick("moduleName")}>
              Name <SortIcon field="moduleName" />
            </th>
            <th onClick={() => handleSortClick("description")}>
              Description <SortIcon field="description" />
            </th>
            <th className="round-top-right-corner">Actions</th>
          </tr>
        </thead>

        <tbody>
          {sortedData.map((row) => (
            <tr key={row.id} className="td-row">
              <td><strong>{row.moduleCode}</strong></td>
              <td>{row.moduleName}</td>
              <td title={row.description || undefined}>{truncateText(row.description, 60)}</td>
              <td>
                <div className="actions-column">
                  <span 
                    className="action-button" 
                    title="Delete"
                    onClick={() => params.onDelete(row.id)}
                    style={{ cursor: 'pointer' }}
                  >
                    <RiDeleteBin5Line />
                  </span>
                  <span className="action-button" title="Edit" onClick={() => params.onEdit(row)} style={{ cursor: 'pointer' }}>
                    <HiOutlinePencilSquare />
                  </span>
                </div>
              </td>
            </tr>
          ))}

          {sortedData.length === 0 && !params.loading && (
            <tr>
              <td colSpan={4} className="no-results">No results found</td>
            </tr>
          )}
        </tbody>
      </table>
      <ServerPaginationControls pagination={params.pagination} disabled={params.loading} onPageChange={params.onPageChange} onPageSizeChange={params.onPageSizeChange} />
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