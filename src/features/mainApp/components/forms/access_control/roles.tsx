import { useState, useEffect } from "react";
import { ImStatsBars } from "react-icons/im";
import useRoles from "../../../hooks/access_control/useRoles";
import type { Role, CreateRoleDTO } from "../../../hooks/access_control/useRoles";
import { api } from "../../../../../config/api";
import { CreateButton } from "../shared/CreateButton";
import { Badge, DataTable, type Column } from "../DataTable";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

interface FormProps {
  params: { form: boolean; setForm: (arg: boolean) => void };
}

interface DataProps {
  params: {
    roles: Role[];
    loading: boolean;
    error: string | null;
    form: boolean;
    setForm: (arg: boolean) => void;
    filterStatus: string;
    setFilterStatus: (val: string) => void;
    onEdit: (item: Role) => void;
    onDelete: (id: number) => Promise<void>;
    onRefresh: () => Promise<unknown>;
  };
}

export default function RolesForm() {
  const { roles, loading, error, fetchRoles, createRole, updateRole, deleteRole } = useRoles();
  const formRoute = useRouteDrivenForm();
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [filterStatus, setFilterStatus] = useState("all");

  useEffect(() => {
    fetchRoles();
  }, []);
  useEffect(() => {
    if (!formRoute.editId) return;
    const matchedRole = roles.find((item) => String(item.id) === formRoute.editId);
    if (matchedRole) setEditingRole(matchedRole);
  }, [formRoute.editId, roles]);

  const handleDelete = async (id: number) => {
    if (window.confirm("Are you sure you want to delete this role?")) {
      await deleteRole(id);
    }
  };

  const handleEdit = (item: Role) => {
    setEditingRole(item);
    formRoute.openEdit(item.id);
  };

  const handleOpenCreate = () => {
    setEditingRole(null);
    formRoute.openCreate();
  };

  const handleCloseForm = () => {
    setEditingRole(null);
    formRoute.close();
  };

  return (
    <div style={{ position: "relative" }}>
      <Data params={{ roles, loading, error, form: formRoute.isOpen, setForm: handleOpenCreate, filterStatus, setFilterStatus, onEdit: handleEdit, onDelete: handleDelete, onRefresh: fetchRoles }} />
      <Form params={{ form: formRoute.isOpen, setForm: handleCloseForm }} editingRole={editingRole} onCreate={createRole} onUpdate={updateRole} />
    </div>
  );
}

function Data({ params }: DataProps) {
  const [searchTerm, setSearchTerm] = useState("");

  const filteredData = params.roles.filter((row) => {
    const matchesSearch = Object.values(row).some((value) => value?.toString().toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesFilter = params.filterStatus === "all" ? true : params.filterStatus === "active" ? row.isActive : !row.isActive;
    return matchesSearch && matchesFilter;
  });

  const totalCount = params.roles.length;
  const visibleCount = filteredData.length;
  const activeCount = params.roles.filter((r) => r.isActive).length;
  const inactiveCount = totalCount - activeCount;

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const columns: Column<Role>[] = [
    {
      key: "roleCode",
      label: "Code",
      sortable: true,
      width: "130px",
      render: (value) => <span style={{ fontFamily: "var(--inv-font-display)", fontWeight: 700, fontSize: 12, color: "var(--inv-ink-700)", letterSpacing: "0.04em" }}>{value}</span>,
    },
    {
      key: "roleName",
      label: "Role Name",
      sortable: true,
      width: "220px",
      render: (value) => <span style={{ fontWeight: 600, color: "var(--inv-ink-900)" }}>{value}</span>,
    },
    {
      key: "description",
      label: "Description",
      sortable: true,
      render: (value) => value ? <span title={value}>{String(value).length > 64 ? `${String(value).slice(0, 64)}...` : value}</span> : "—",
    },
    {
      key: "isActive",
      label: "Status",
      sortable: true,
      width: "120px",
      render: (value) => <Badge variant={value ? "success" : "danger"}>{value ? "Active" : "Inactive"}</Badge>,
    },
    {
      key: "updatedAt",
      label: "Last Updated",
      sortable: true,
      width: "150px",
      render: (value) => <span style={{ fontSize: 12, color: "var(--inv-ink-500)" }}>{formatDate(value)}</span>,
    },
  ];

  return (
    <div className="inv-table-wrap inv-route-form-hidden">
      <div className="inv-toolbar">
        <div className="inv-toolbar-left">
          <div className="inv-toolbar-title">Roles</div>
          <div className="inv-toolbar-sub">Access Control</div>
        </div>
        <div className="inv-toolbar-right">
          <div className="inv-stats-pill">
            <ImStatsBars style={{ width: 13, height: 13 }} />
            <span>{visibleCount} / {totalCount}</span>
          </div>
          <div className="inv-search-wrap">
            <input className="inv-search" type="text" placeholder="Search roles..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </div>
          <button type="button" className="inv-action-btn inv-action-btn-secondary" onClick={() => void params.onRefresh()}>
            <span>Refresh</span>
          </button>
          <Button params={{ form: params.form, setForm: params.setForm }} />
        </div>
      </div>
      <div style={{ display: "flex", gap: "10px", marginBottom: "15px", padding: "0 18px", flexWrap: "wrap" }}>
        <button onClick={() => params.setFilterStatus("all")} className="inv-action-btn inv-action-btn-primary" style={{ opacity: params.filterStatus === "all" ? 1 : 0.75 }}>
          All ({totalCount})
        </button>
        <button onClick={() => params.setFilterStatus("active")} className="inv-action-btn inv-action-btn-success" style={{ opacity: params.filterStatus === "active" ? 1 : 0.75 }}>
          Active ({activeCount})
        </button>
        <button onClick={() => params.setFilterStatus("inactive")} className="inv-action-btn inv-action-btn-danger" style={{ opacity: params.filterStatus === "inactive" ? 1 : 0.75 }}>
          Inactive ({inactiveCount})
        </button>
      </div>

      <DataTable
        data={filteredData}
        columns={columns}
        rowKey="id"
        loading={params.loading}
        onEdit={params.onEdit}
        onDelete={(row) => params.onDelete(row.id)}
        emptyMessage="No roles found"
      />
    </div>
  );
}

interface FormExtendedProps extends FormProps {
  editingRole: Role | null;
  onCreate: (data: CreateRoleDTO) => Promise<Role>;
  onUpdate: (id: number, data: Partial<CreateRoleDTO>) => Promise<Role>;
}

function Form({ params, editingRole, onCreate, onUpdate }: FormExtendedProps) {
  const [formData, setFormData] = useState({
    roleCode: "",
    roleName: "",
    description: "",
    isActive: true,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);

  useEffect(() => {
    if (editingRole) {
      setFormData({
        roleCode: editingRole.roleCode || "",
        roleName: editingRole.roleName || "",
        description: editingRole.description || "",
        isActive: !!editingRole.isActive,
      });
      setErrors({});
      return;
    }

    if (params.form) {
      setFormData({ roleCode: "", roleName: "", description: "", isActive: true });
      setErrors({});
    }
  }, [editingRole, params.form]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setFormData({ ...formData, [name]: type === "checkbox" ? checked : value });
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.roleCode.trim()) {
      newErrors.roleCode = "Role code is required";
    } else if (formData.roleCode.length < 2) {
      newErrors.roleCode = "Must be at least 2 characters";
    } else if (formData.roleCode.length > 50) {
      newErrors.roleCode = "Maximum 50 characters";
    }

    if (!formData.roleName.trim()) {
      newErrors.roleName = "Role name is required";
    } else if (formData.roleName.length > 100) {
      newErrors.roleName = "Maximum 100 characters";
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
        roleCode: formData.roleCode,
        roleName: formData.roleName,
        description: formData.description || undefined,
        isActive: formData.isActive,
      };

      if (editingRole) {
        await onUpdate(editingRole.id, payload);
      } else {
        await onCreate(payload);
      }

      setFormData({ roleCode: "", roleName: "", description: "", isActive: true });
      setErrors({});
      params.setForm(false);
    } catch {
      setErrors({ submit: editingRole ? "Failed to update role" : "Failed to create role" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGenerateRoleCode = async () => {
    setIsGeneratingCode(true);
    try {
      const response = await api.post<{ value?: string }>("/foundation/number-sequences/generate/ROLE");
      const generatedCode = response.data?.value?.trim() || "";
      if (!generatedCode) {
        setErrors((prev) => ({ ...prev, submit: "Failed to generate role code" }));
        return;
      }

      setFormData((prev) => ({ ...prev, roleCode: generatedCode }));
      setErrors((prev) => ({ ...prev, roleCode: "", submit: "" }));
    } catch {
      setErrors((prev) => ({ ...prev, submit: "Failed to generate role code" }));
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
              <div className="inv-modal-title">{editingRole ? "Edit Role" : "New Role"}</div>
              <div className="inv-modal-subtitle">Define role identity and activation state.</div>
            </div>
          </div>
          <button className="inv-modal-close" onClick={() => params.setForm(false)}>×</button>
        </div>
        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title"><span className="inv-form-section-title-text">Role Setup</span><div className="inv-form-section-line" /></div>
            <div className="inv-form-grid">
              <div className="inv-field">
                <label className="inv-label inv-label-req">Role Code</label>
                <div className="inv-code-wrap">
                  <input name="roleCode" value={formData.roleCode} onChange={handleChange} className={`inv-input${errors.roleCode ? " inv-input-error" : ""}`} placeholder="e.g. ADMIN" maxLength={50} style={{ textTransform: "uppercase" }} disabled={isSubmitting || isGeneratingCode} />
                  <button type="button" className="inv-btn-generate" onClick={() => void handleGenerateRoleCode()} disabled={isSubmitting || isGeneratingCode}>{isGeneratingCode ? "…" : "Generate"}</button>
                </div>
                {errors.roleCode && <span className="inv-error-msg">{errors.roleCode}</span>}
              </div>
              <div className="inv-field">
                <label className="inv-label inv-label-req">Role Name</label>
                <input name="roleName" value={formData.roleName} onChange={handleChange} className={`inv-input${errors.roleName ? " inv-input-error" : ""}`} placeholder="e.g. Administrator" maxLength={100} disabled={isSubmitting} />
                {errors.roleName && <span className="inv-error-msg">{errors.roleName}</span>}
              </div>
              <div className="inv-field inv-form-col-span-2">
                <label className="inv-label">Description</label>
                <textarea name="description" value={formData.description} onChange={handleChange} className="inv-textarea" placeholder="Describe the role's responsibilities..." rows={4} disabled={isSubmitting} />
              </div>
              <div className="inv-checkbox-group">
                <label className="inv-checkbox-label"><input name="isActive" type="checkbox" checked={formData.isActive} onChange={handleChange} disabled={isSubmitting} />Active Role</label>
              </div>
            </div>
          </div>
          {errors.submit && <div className="inv-submit-error">{errors.submit}</div>}
        </div>
        <div className="inv-modal-footer">
          <button type="button" className="inv-btn-cancel" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
          <button type="button" className="inv-btn-submit" onClick={handleSubmit} disabled={isSubmitting}>
            <span className="inv-btn-submit-accent">+</span>
            {isSubmitting ? (editingRole ? "Updating..." : "Creating...") : (editingRole ? "Update Role" : "Create Role")}
          </button>
        </div>
      </div>
    </div>
  );
}

function Button({ params }: FormProps) {
  return <CreateButton onClick={() => params.setForm(true)}>New Role</CreateButton>;
}
