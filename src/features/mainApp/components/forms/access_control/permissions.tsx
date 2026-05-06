import { useState, useEffect } from "react";
import { ImStatsBars } from "react-icons/im";
import usePermissions from "../../../hooks/access_control/usePermissions";
import type { Permission, CreatePermissionDTO } from "../../../hooks/access_control/usePermissions";
import useSystemModules from "../../../hooks/master_setup/useSystemModules";
import { api } from "../../../../../config/api";
import { CreateButton } from "../shared/CreateButton";
import { DataTable, type Column } from "../DataTable";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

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
  const formRoute = useRouteDrivenForm();
  const [editingPermission, setEditingPermission] = useState<Permission | null>(null);
  const [filterModule, setFilterModule] = useState<string>("all");

  useEffect(() => {
    void Promise.allSettled([fetchPermissions(), fetchModules()]);
  }, []);
  useEffect(() => {
    if (!formRoute.editId) return;
    const matchedPermission = permissions.find((item) => String(item.id) === formRoute.editId);
    if (matchedPermission) setEditingPermission(matchedPermission);
  }, [formRoute.editId, permissions]);

  const handleDelete = async (id: number) => {
    if (window.confirm("Are you sure you want to delete this permission?")) {
      await deletePermission(id);
    }
  };

  const handleEdit = (item: Permission) => {
    setEditingPermission(item);
    formRoute.openEdit(item.id);
  };

  const handleOpenCreate = () => {
    setEditingPermission(null);
    formRoute.openCreate();
  };

  const handleCloseForm = () => {
    setEditingPermission(null);
    formRoute.close();
  };

  return (
    <div style={{ position: "relative" }}>
      <Data params={{ permissions, loading, error, form: formRoute.isOpen, setForm: handleOpenCreate, filterModule, setFilterModule, onEdit: handleEdit, onDelete: handleDelete }} />
      <Form params={{ form: formRoute.isOpen, setForm: handleCloseForm }} editingPermission={editingPermission} onCreate={createPermission} onUpdate={updatePermission} modules={modules.map((m) => ({ id: m.id, name: m.moduleName, code: m.moduleCode }))} />
    </div>
  );
}

function Data({ params }: DataProps) {
  const [searchTerm, setSearchTerm] = useState("");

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

  const totalCount = normalized.length;
  const visibleCount = filteredData.length;
  const uniqueModules = Array.from(new Map(normalized.filter((p) => p.moduleId).map((p) => [p.moduleId, { id: p.moduleId as number, name: p.moduleName }])).values());

  const columns: Column<(typeof filteredData)[number]>[] = [
    {
      key: "permissionCode",
      label: "Code",
      sortable: true,
      width: "140px",
      render: (value) => <span style={{ fontFamily: "var(--inv-font-display)", fontWeight: 700, fontSize: 12, color: "var(--inv-ink-700)", letterSpacing: "0.04em" }}>{value}</span>,
    },
    {
      key: "permissionName",
      label: "Permission",
      sortable: true,
      width: "240px",
      render: (value) => <span style={{ fontWeight: 600, color: "var(--inv-ink-900)" }}>{value}</span>,
    },
    { key: "moduleName", label: "Module", sortable: true, width: "190px" },
    {
      key: "description",
      label: "Description",
      sortable: true,
      render: (value) => value ? <span title={value}>{String(value).length > 64 ? `${String(value).slice(0, 64)}...` : value}</span> : "—",
    },
  ];

  return (
    <div className="inv-table-wrap inv-route-form-hidden">
      <div className="inv-toolbar">
        <div className="inv-toolbar-left">
          <div className="inv-toolbar-title">Permissions</div>
          <div className="inv-toolbar-sub">Access Control</div>
        </div>
        <div className="inv-toolbar-right">
          <div className="inv-stats-pill">
            <ImStatsBars style={{ width: 13, height: 13 }} />
            <span>{visibleCount} / {totalCount}</span>
          </div>
          <div className="inv-search-wrap">
            <input className="inv-search" type="text" placeholder="Search permissions..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </div>
          <Button params={{ form: params.form, setForm: params.setForm }} />
        </div>
      </div>
      <div style={{ display: "flex", gap: "10px", marginBottom: "15px", padding: "0 18px" }}>
        <select className="inv-select" value={params.filterModule} onChange={(e) => params.setFilterModule(e.target.value)} style={{ width: "auto", minWidth: 200 }}>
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

      <DataTable
        data={filteredData}
        columns={columns}
        rowKey="id"
        loading={params.loading}
        onEdit={params.onEdit}
        onDelete={(row) => params.onDelete(row.id)}
        emptyMessage="No permissions found"
      />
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

  if (!params.form) return null;
  return (
    <div className="inv-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) params.setForm(false); }}>
      <div className="inv-modal" onClick={(e) => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div>
              <div className="inv-modal-title">{editingPermission ? "Edit Permission" : "New Permission"}</div>
              <div className="inv-modal-subtitle">Define module-level access capabilities.</div>
            </div>
          </div>
          <button className="inv-modal-close" onClick={() => params.setForm(false)}>×</button>
        </div>
        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title"><span className="inv-form-section-title-text">Permission Setup</span><div className="inv-form-section-line" /></div>
            <div className="inv-form-grid">
              <div className="inv-field">
                <label className="inv-label inv-label-req">Permission Code</label>
                <div className="inv-code-wrap">
                  <input name="permissionCode" value={formData.permissionCode} onChange={handleChange} className={`inv-input${errors.permissionCode ? " inv-input-error" : ""}`} placeholder="e.g. VIEW_FUNDS" maxLength={100} style={{ textTransform: "uppercase" }} disabled={isSubmitting || isGeneratingCode} />
                  <button type="button" className="inv-btn-generate" onClick={() => void handleGeneratePermissionCode()} disabled={isSubmitting || isGeneratingCode}>{isGeneratingCode ? "…" : "Generate"}</button>
                </div>
                {errors.permissionCode && <span className="inv-error-msg">{errors.permissionCode}</span>}
              </div>
              <div className="inv-field">
                <label className="inv-label inv-label-req">Permission Name</label>
                <input name="permissionName" value={formData.permissionName} onChange={handleChange} className={`inv-input${errors.permissionName ? " inv-input-error" : ""}`} placeholder="e.g. View Funds" maxLength={150} disabled={isSubmitting} />
                {errors.permissionName && <span className="inv-error-msg">{errors.permissionName}</span>}
              </div>
              <div className="inv-field">
                <label className="inv-label inv-label-req">Module</label>
                <select name="moduleId" value={formData.moduleId} onChange={handleChange} className={`inv-select${errors.moduleId ? " inv-input-error" : ""}`} disabled={isSubmitting}>
                  <option value="">Select Module</option>
                  {modules.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.code})</option>)}
                </select>
                {errors.moduleId && <span className="inv-error-msg">{errors.moduleId}</span>}
              </div>
              <div className="inv-field inv-form-col-span-2">
                <label className="inv-label">Description</label>
                <textarea name="description" value={formData.description} onChange={handleChange} className="inv-textarea" placeholder="Describe what this permission allows..." rows={4} disabled={isSubmitting} />
              </div>
            </div>
          </div>
          {errors.submit && <div className="inv-submit-error">{errors.submit}</div>}
        </div>
        <div className="inv-modal-footer">
          <button type="button" className="inv-btn-cancel" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
          <button type="button" className="inv-btn-submit" onClick={handleSubmit} disabled={isSubmitting}>
            <span className="inv-btn-submit-accent">+</span>
            {isSubmitting ? (editingPermission ? "Updating..." : "Creating...") : (editingPermission ? "Update Permission" : "Create Permission")}
          </button>
        </div>
      </div>
    </div>
  );
}

function Button({ params }: FormProps) {
  return <CreateButton onClick={() => params.setForm(true)}>New Permission</CreateButton>;
}
