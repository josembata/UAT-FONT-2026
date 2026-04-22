import { useState, useEffect } from "react";
import Overlay from "../overlay";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import { RiDeleteBin5Line } from "react-icons/ri";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { ImStatsBars } from "react-icons/im";
import "../table.css";
import usePermissions from "../../../hooks/access_control/usePermissions";
import type { Permission, CreatePermissionDTO } from "../../../hooks/access_control/usePermissions";
import useSystemModules from "../../../hooks/master_setup/useSystemModules";
import { api } from "../../../../../config/api";

interface FormProps {
  params: { form: boolean; setForm: (arg: boolean) => void };
}

interface DataProps {
  params: {
    permissions: Permission[];
    loading: boolean;
    error: string | null;
    form: boolean;
    setForm: (arg: boolean) => void;
    filterModule: string;
    setFilterModule: (val: string) => void;
    onEdit: (item: Permission) => void;
    onDelete: (id: number) => Promise<void>;
  };
}

export default function PermissionsForm() {
  const { permissions, loading, error, fetchPermissions, createPermission, updatePermission, deletePermission } = usePermissions();
  const { modules, fetchModules } = useSystemModules();
  const [form, setForm] = useState<boolean>(false);
  const [editingPermission, setEditingPermission] = useState<Permission | null>(null);
  const [filterModule, setFilterModule] = useState<string>("all");

  useEffect(() => {
    void Promise.allSettled([fetchPermissions(), fetchModules()]);
  }, []);

  const handleDelete = async (id: number) => {
    if (window.confirm("Are you sure you want to delete this permission?")) {
      await deletePermission(id);
    }
  };

  const handleEdit = (item: Permission) => {
    setEditingPermission(item);
    setForm(true);
  };

  const handleOpenCreate = () => {
    setEditingPermission(null);
    setForm(true);
  };

  const handleCloseForm = () => {
    setEditingPermission(null);
    setForm(false);
  };

  return (
    <div style={{ position: "relative" }}>
      <Data params={{ permissions, loading, error, form, setForm: handleOpenCreate, filterModule, setFilterModule, onEdit: handleEdit, onDelete: handleDelete }} />
      <Form params={{ form, setForm: handleCloseForm }} editingPermission={editingPermission} onCreate={createPermission} onUpdate={updatePermission} modules={modules.map((m) => ({ id: m.id, name: m.moduleName, code: m.moduleCode }))} />
    </div>
  );
}

function Data({ params }: DataProps) {
  const [sortField, setSortField] = useState<"permissionCode" | "permissionName" | "description" | "moduleName">("permissionName");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [searchTerm, setSearchTerm] = useState("");

  const handleSortClick = (field: "permissionCode" | "permissionName" | "description" | "moduleName") => {
    if (sortField === field) setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const SortIcon = ({ field }: { field: "permissionCode" | "permissionName" | "description" | "moduleName" }) => {
    if (sortField !== field) return <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} />;
    return sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;
  };

  const permissionList = Array.isArray(params.permissions) ? params.permissions : [];

  const normalized = permissionList.map((p) => ({
    ...p,
    permissionCode: p.permissionCode || "",
    permissionName: p.permissionName || "",
    description: p.description || "",
    moduleId: p.module?.id ?? null,
    moduleName: p.module?.moduleName || "-",
  }));

  const filteredData = normalized.filter((row) => {
    const matchesSearch = [row.permissionCode, row.permissionName, row.moduleName, row.description || ""].some((value) => String(value || "").toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesModule = params.filterModule === "all" || row.moduleId?.toString() === params.filterModule;
    return matchesSearch && matchesModule;
  });

  const sortedData = [...filteredData].sort((a, b) => {
    const getValue = (item: typeof filteredData[number]) => {
      if (sortField === "permissionCode") return item.permissionCode;
      if (sortField === "permissionName") return item.permissionName;
      if (sortField === "moduleName") return item.moduleName;
      return item.description || "";
    };

    const aValue = getValue(a);
    const bValue = getValue(b);
    return sortDirection === "asc" ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
  });

  const totalCount = normalized.length;
  const visibleCount = filteredData.length;
  const uniqueModules = Array.from(new Map(normalized.filter((p) => p.moduleId).map((p) => [p.moduleId, { id: p.moduleId as number, name: p.moduleName }])).values());

  return (
    <div className="table-container">
      <div className="top-sub-container-left">
        <h2 className="heading">
          <span>Permissions</span>
          <span className="gradient-line"></span>
          <span className="data-stats">
            <ImStatsBars style={{ fontSize: "15px" }} />
            <span>{visibleCount} of {totalCount} Permissions</span>
          </span>
        </h2>

        <div className="top-sub-container-right">
          <Button params={{ form: params.form, setForm: params.setForm }} />
          <div className="table-search">
            <input type="text" placeholder="Search permissions..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </div>
        </div>
      </div>
      <div style={{ display: "flex", gap: "10px", marginBottom: "15px", padding: "0 5px" }}>
        <select className="select dbColor" value={params.filterModule} onChange={(e) => params.setFilterModule(e.target.value)} style={{ padding: "6px 15px", fontSize: "13px", width: "auto" }}>
          <option value="all">All Modules</option>
          {uniqueModules.map((mod) => (
            <option key={mod.id} value={mod.id}>{mod.name}</option>
          ))}
        </select>
      </div>

      {params.error && (
        <div style={{ marginBottom: "12px", color: "#b91c1c", backgroundColor: "#fee2e2", border: "1px solid #fecaca", borderRadius: "8px", padding: "8px 10px" }}>
          {params.error}
        </div>
      )}

      <table className="table">
        <thead>
          <tr className="th-row">
            <th className="round-top-left-corner" onClick={() => handleSortClick("permissionCode")}>Code <SortIcon field="permissionCode" /></th>
            <th onClick={() => handleSortClick("permissionName")}>Name <SortIcon field="permissionName" /></th>
            <th onClick={() => handleSortClick("moduleName")}>Module <SortIcon field="moduleName" /></th>
            <th onClick={() => handleSortClick("description")}>Description <SortIcon field="description" /></th>
            <th className="round-top-right-corner">Actions</th>
          </tr>
        </thead>
        <tbody>
          {sortedData.map((row) => (
            <tr key={row.id} className="td-row">
              <td><strong>{row.permissionCode}</strong></td>
              <td>{row.permissionName}</td>
              <td>{row.moduleName}</td>
              <td title={row.description || undefined}>{row.description ? (row.description.length > 40 ? row.description.substring(0, 40) + "..." : row.description) : "-"}</td>
              <td>
                <div className="actions-column">
                  <span className="action-button" title="Edit" onClick={() => params.onEdit(row)} style={{ cursor: "pointer" }}><HiOutlinePencilSquare /></span>
                  <span className="action-button" title="Delete" onClick={() => params.onDelete(row.id)} style={{ cursor: "pointer" }}><RiDeleteBin5Line /></span>
                </div>
              </td>
            </tr>
          ))}
          {sortedData.length === 0 && (
            <tr>
              <td colSpan={5} className="no-results">No results found</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

interface FormExtraProps extends FormProps {
  modules: { id: number; name: string; code: string }[];
  editingPermission: Permission | null;
  onCreate: (data: CreatePermissionDTO) => Promise<Permission>;
  onUpdate: (id: number, data: Partial<CreatePermissionDTO>) => Promise<Permission>;
}

function Form({ params, modules, editingPermission, onCreate, onUpdate }: FormExtraProps) {
  const [formData, setFormData] = useState({
    permissionCode: "",
    permissionName: "",
    moduleId: "",
    description: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);

  useEffect(() => {
    if (editingPermission) {
      setFormData({
        permissionCode: editingPermission.permissionCode || "",
        permissionName: editingPermission.permissionName || "",
        moduleId: editingPermission.module?.id ? String(editingPermission.module.id) : "",
        description: editingPermission.description || "",
      });
      setErrors({});
      return;
    }

    if (params.form) {
      setFormData({ permissionCode: "", permissionName: "", moduleId: "", description: "" });
      setErrors({});
    }
  }, [editingPermission, params.form]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.permissionCode.trim()) {
      newErrors.permissionCode = "Permission code is required";
    } else if (formData.permissionCode.length < 3) {
      newErrors.permissionCode = "Must be at least 3 characters";
    } else if (formData.permissionCode.length > 100) {
      newErrors.permissionCode = "Maximum 100 characters";
    }

    if (!formData.permissionName.trim()) {
      newErrors.permissionName = "Permission name is required";
    } else if (formData.permissionName.length > 150) {
      newErrors.permissionName = "Maximum 150 characters";
    }

    if (!formData.moduleId) {
      newErrors.moduleId = "Module is required";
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
      const payload = {
        permissionCode: formData.permissionCode,
        permissionName: formData.permissionName,
        module: { id: Number(formData.moduleId) },
        description: formData.description || undefined,
      };

      if (editingPermission) {
        await onUpdate(editingPermission.id, payload);
      } else {
        await onCreate(payload);
      }

      setFormData({ permissionCode: "", permissionName: "", moduleId: "", description: "" });
      setErrors({});
      params.setForm(false);
    } catch {
      setErrors({ submit: editingPermission ? "Failed to update permission" : "Failed to create permission" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGeneratePermissionCode = async () => {
    setIsGeneratingCode(true);
    try {
      const response = await api.post<{ value?: string }>("/foundation/number-sequences/generate/PERMISSION");
      const generatedCode = response.data?.value?.trim() || "";
      if (!generatedCode) {
        setErrors((prev) => ({ ...prev, submit: "Failed to generate permission code" }));
        return;
      }

      setFormData((prev) => ({ ...prev, permissionCode: generatedCode }));
      setErrors((prev) => ({ ...prev, permissionCode: "", submit: "" }));
    } catch {
      setErrors((prev) => ({ ...prev, submit: "Failed to generate permission code" }));
    } finally {
      setIsGeneratingCode(false);
    }
  };

  return (
    <section
      style={
        params.form
          ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" }
          : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }
      }
    >
      <form className="form" onSubmit={(e) => e.preventDefault()}>
        <h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>{editingPermission ? "Edit Permission" : "Create New Permission"}</h3>

        <div className="formRow">
          <label className="label">Permission Code *</label>
          <div style={{ display: "flex", gap: "8px", width: "100%" }}>
            <input name="permissionCode" value={formData.permissionCode} onChange={handleChange} className="input dbColor" placeholder="e.g., VIEW_FUNDS" maxLength={100} style={{ textTransform: "uppercase" }} disabled={isSubmitting || isGeneratingCode} />
            <button type="button" className="submit pbColor lColor1" onClick={() => void handleGeneratePermissionCode()} disabled={isSubmitting || isGeneratingCode} style={{ minWidth: "140px" }}>
              {isGeneratingCode ? "Generating..." : "Generate Code"}
            </button>
          </div>
        </div>
        <div style={{ width: "100%", display: "flex" }}>
          {errors.permissionCode && <span className="error">{errors.permissionCode}</span>}
        </div>

        <div className="formRow">
          <label className="label">Permission Name *</label>
          <input name="permissionName" value={formData.permissionName} onChange={handleChange} className="input dbColor" placeholder="e.g., View Funds" maxLength={150} disabled={isSubmitting} />
        </div>
        <div style={{ width: "100%", display: "flex" }}>
          {errors.permissionName && <span className="error">{errors.permissionName}</span>}
        </div>

        <div className="formRow">
          <label className="label">Module *</label>
          <select name="moduleId" value={formData.moduleId} onChange={handleChange} className="select dbColor" disabled={isSubmitting}>
            <option value="">Select Module</option>
            {modules.map((m) => (
              <option key={m.id} value={m.id}>{m.name} ({m.code})</option>
            ))}
          </select>
        </div>
        <div style={{ width: "100%", display: "flex" }}>
          {errors.moduleId && <span className="error">{errors.moduleId}</span>}
        </div>

        <div className="formRow">
          <label className="label">Description</label>
          <textarea name="description" value={formData.description} onChange={handleChange} className="input dbColor" placeholder="Describe what this permission allows..." rows={4} disabled={isSubmitting} />
        </div>

        {errors.submit && <div style={{ width: "100%", display: "flex" }}><span className="error">{errors.submit}</span></div>}

        <div className="formRowSubmit">
          <button type="button" className="submit pbColor lColor1" onClick={handleSubmit} disabled={isSubmitting}>{isSubmitting ? (editingPermission ? "Updating..." : "Creating...") : (editingPermission ? "Update Permission" : "Create Permission")}</button>
          <button type="button" className="submit lColor1 cancel-button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
        </div>
      </form>
      <div onClick={() => params.setForm(false)}><Overlay /></div>
    </section>
  );
}

function Button({ params }: FormProps) {
  return <button onClick={() => params.setForm(true)} className="submit-btn">Create Permission</button>;
}

const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, transition: "all 0.3s ease-out" };
