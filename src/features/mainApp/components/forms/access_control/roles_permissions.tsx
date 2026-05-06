import { useEffect, useMemo, useState } from "react";
import { ImStatsBars } from "react-icons/im";
import useRoles from "../../../hooks/access_control/useRoles";
import usePermissions from "../../../hooks/access_control/usePermissions";
import useRolePermissions, { type RolePermission, type SaveRolePermissionDTO } from "../../../hooks/access_control/useRolePermissions";
import { CreateButton } from "../shared/CreateButton";
import { DataTable, type Column } from "../DataTable";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

interface FormProps {
  params: { form: boolean; setForm: (arg: boolean) => void };
}

interface DataProps {
  params: {
    rows: RolePermission[];
    loading: boolean;
    error: string | null;
    form: boolean;
    setForm: () => void;
    roles: Array<{ id: number; roleName: string; roleCode: string }>;
    filterRole: string;
    setFilterRole: (value: string) => void;
    onEdit: (row: RolePermission) => void;
    onDelete: (id: number) => Promise<void>;
    onRefresh: () => Promise<unknown>;
  };
}

export default function RolePermissionsForm() {
  const { roles, fetchRoles } = useRoles();
  const { permissions, fetchPermissions } = usePermissions();
  const { rolePermissions, loading, error, fetchRolePermissions, saveRolePermission, deleteRolePermission } = useRolePermissions();
  const formRoute = useRouteDrivenForm();
  const [editing, setEditing] = useState<RolePermission | null>(null);
  const [filterRole, setFilterRole] = useState("all");

  useEffect(() => {
    void Promise.allSettled([fetchRoles(), fetchPermissions(), fetchRolePermissions()]);
  }, []);
  useEffect(() => {
    if (!formRoute.editId) return;
    const matched = rolePermissions.find((item) => String(item.id) === formRoute.editId);
    if (matched) setEditing(matched);
  }, [formRoute.editId, rolePermissions]);

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete this role permission assignment?")) return;
    await deleteRolePermission(id);
  };

  const handleEdit = (row: RolePermission) => {
    setEditing(row);
    formRoute.openEdit(row.id);
  };

  const handleOpenCreate = () => {
    setEditing(null);
    formRoute.openCreate();
  };

  const handleClose = () => {
    setEditing(null);
    formRoute.close();
  };

  const handleSave = async (data: SaveRolePermissionDTO) => {
    const saved = await saveRolePermission(data);
    handleClose();
    return saved;
  };

  return (
    <div style={{ position: "relative" }}>
      <Data
        params={{
          rows: rolePermissions,
          loading,
          error,
          form: formRoute.isOpen,
          setForm: handleOpenCreate,
          roles,
          filterRole,
          setFilterRole,
          onEdit: handleEdit,
          onDelete: handleDelete,
          onRefresh: fetchRolePermissions,
        }}
      />
      <Form
        params={{ form: formRoute.isOpen, setForm: handleClose }}
        roles={roles}
        permissions={permissions}
        editing={editing}
        onSave={handleSave}
      />
    </div>
  );
}

function Data({ params }: DataProps) {
  const [searchTerm, setSearchTerm] = useState("");

  const sortedFiltered = useMemo(() => {
    const filtered = params.rows.filter((row) => {
      const roleName = row.role?.roleName || row.role?.roleCode || "";
      const permissionName = row.permission?.permissionName || row.permission?.permissionCode || "";
      const moduleName = row.permission?.module?.moduleName || "-";
      const matchesSearch = [roleName, permissionName, moduleName].some((value) => value.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesRole = params.filterRole === "all" || String(row.role?.id) === params.filterRole;
      return matchesSearch && matchesRole;
    });

    return filtered;
  }, [params.rows, params.filterRole, searchTerm]);

  const total = params.rows.length;
  const visible = sortedFiltered.length;
  const rolesCovered = new Set(params.rows.map((row) => row.role?.id).filter(Boolean)).size;
  const permissionsCovered = new Set(params.rows.map((row) => row.permission?.id).filter(Boolean)).size;

  const renderFlag = (flag: boolean) => (
    <span style={{
      display: "inline-flex",
      width: "22px",
      height: "22px",
      borderRadius: "999px",
      alignItems: "center",
      justifyContent: "center",
      fontSize: "12px",
      fontWeight: 700,
      backgroundColor: flag ? "#dcfce7" : "#fee2e2",
      color: flag ? "#166534" : "#991b1b",
    }}>
      {flag ? "Y" : "N"}
    </span>
  );

  const summaryCode = (row: RolePermission) => [
    row.canCreate && "C",
    row.canView && "R",
    row.canEdit && "U",
    row.canDelete && "D",
    row.canApprove && "A",
  ].filter(Boolean).join("") || "-";

  const normalizedRows = sortedFiltered.map((row) => ({
    ...row,
    roleNameLabel: row.role?.roleName || row.role?.roleCode || `Role ${row.role?.id}`,
    moduleNameLabel: row.permission?.module?.moduleName || "-",
    permissionNameLabel: row.permission?.permissionName || row.permission?.permissionCode || `Permission ${row.permission?.id}`,
    summaryLabel: summaryCode(row),
  }));

  const columns: Column<(typeof normalizedRows)[number]>[] = [
    { key: "roleNameLabel", label: "Role", sortable: true, width: "210px", render: (value) => <span style={{ fontWeight: 600, color: "var(--inv-ink-900)" }}>{value}</span> },
    { key: "moduleNameLabel", label: "Module", sortable: true, width: "180px" },
    { key: "permissionNameLabel", label: "Permission", sortable: true, width: "230px" },
    { key: "canCreate", label: "C", align: "center", render: (value) => renderFlag(Boolean(value)) },
    { key: "canView", label: "R", align: "center", render: (value) => renderFlag(Boolean(value)) },
    { key: "canEdit", label: "U", align: "center", render: (value) => renderFlag(Boolean(value)) },
    { key: "canDelete", label: "D", align: "center", render: (value) => renderFlag(Boolean(value)) },
    { key: "canApprove", label: "A", align: "center", render: (value) => renderFlag(Boolean(value)) },
    { key: "summaryLabel", label: "Summary", sortable: true, width: "120px", render: (value) => <span style={{ backgroundColor: "#f1f5f9", border: "1px solid #cbd5e1", borderRadius: 6, padding: "2px 8px", fontSize: 12, fontFamily: "monospace" }}>{value}</span> },
  ];

  return (
    <div className="inv-table-wrap inv-route-form-hidden">
      <div className="inv-toolbar">
        <div className="inv-toolbar-left">
          <div className="inv-toolbar-title">Role Permissions</div>
          <div className="inv-toolbar-sub">Access Control</div>
        </div>
        <div className="inv-toolbar-right">
          <div className="inv-stats-pill">
            <ImStatsBars style={{ width: 13, height: 13 }} />
            <span>{visible} / {total}</span>
          </div>
          <div className="inv-search-wrap">
            <input className="inv-search" type="text" placeholder="Search role, module, permission..." value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} />
          </div>
          <button type="button" className="inv-action-btn inv-action-btn-secondary" onClick={() => void params.onRefresh()} disabled={params.loading}>
            <span>{params.loading ? "Refreshing..." : "Refresh"}</span>
          </button>
          <CreateButton onClick={params.setForm}>Assign Permission</CreateButton>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px", margin: "0 18px 18px" }}>
        <SummaryCard label="Assignments" value={String(total)} color="#0f172a" />
        <SummaryCard label="Roles Covered" value={String(rolesCovered)} color="#1d4ed8" />
        <SummaryCard label="Permissions Used" value={String(permissionsCovered)} color="#6d28d9" />
      </div>

      <div style={{ margin: "0 18px 15px", maxWidth: "280px" }}>
        <label className="inv-label">Filter Role</label>
        <select className="inv-select" value={params.filterRole} onChange={(event) => params.setFilterRole(event.target.value)}>
          <option value="all">All Roles</option>
          {params.roles.map((role) => <option key={role.id} value={role.id}>{role.roleName || role.roleCode}</option>)}
        </select>
      </div>

      {params.error && (
        <div style={{ margin: "0 18px 12px", color: "#b91c1c", backgroundColor: "#fee2e2", border: "1px solid #fecaca", borderRadius: "8px", padding: "8px 10px" }}>
          {params.error}
        </div>
      )}

      <DataTable
        data={normalizedRows}
        columns={columns}
        rowKey="id"
        loading={params.loading}
        onEdit={params.onEdit}
        onDelete={(row) => params.onDelete(row.id)}
        emptyMessage="No role permission assignments found"
      />
    </div>
  );
}

function SummaryCard({ label, value, color }: { label: string; value: string; color: string }) {
  return <div style={{ backgroundColor: "#f8fafc", padding: "14px", borderRadius: "10px", border: "1px solid #e2e8f0" }}><div style={{ fontSize: "12px", color: "#64748b", marginBottom: "5px" }}>{label}</div><div style={{ fontSize: "22px", fontWeight: 700, color }}>{value}</div></div>;
}

interface FormExtraProps extends FormProps {
  roles: Array<{ id: number; roleName: string; roleCode: string }>;
  permissions: Array<{ id: number; permissionName: string; permissionCode: string; module?: { moduleName?: string } | null }>;
  editing: RolePermission | null;
  onSave: (data: SaveRolePermissionDTO) => Promise<RolePermission>;
}

function Form({ params, roles, permissions, editing, onSave }: FormExtraProps) {
  const [formData, setFormData] = useState({
    roleId: "",
    permissionId: "",
    canCreate: false,
    canView: false,
    canEdit: false,
    canDelete: false,
    canApprove: false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editing) {
      setFormData({
        roleId: String(editing.role?.id || ""),
        permissionId: String(editing.permission?.id || ""),
        canCreate: Boolean(editing.canCreate),
        canView: Boolean(editing.canView),
        canEdit: Boolean(editing.canEdit),
        canDelete: Boolean(editing.canDelete),
        canApprove: Boolean(editing.canApprove),
      });
      setErrors({});
      return;
    }

    if (params.form) {
      setFormData({ roleId: "", permissionId: "", canCreate: false, canView: false, canEdit: false, canDelete: false, canApprove: false });
      setErrors({});
    }
  }, [editing, params.form]);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = event.target;
    const checked = (event.target as HTMLInputElement).checked;
    setFormData((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (!formData.roleId) next.roleId = "Role is required";
    if (!formData.permissionId) next.permissionId = "Permission is required";
    if (!formData.canCreate && !formData.canView && !formData.canEdit && !formData.canDelete && !formData.canApprove) {
      next.permissions = "At least one permission flag must be enabled";
    }
    return next;
  };

  const handleSubmit = async () => {
    const next = validate();
    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    setIsSubmitting(true);
    try {
      await onSave({
        id: editing?.id,
        role: { id: Number(formData.roleId) },
        permission: { id: Number(formData.permissionId) },
        canCreate: formData.canCreate,
        canView: formData.canView,
        canEdit: formData.canEdit,
        canDelete: formData.canDelete,
        canApprove: formData.canApprove,
      });
      params.setForm(false);
    } catch {
      setErrors({ submit: "Failed to save role permission" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const groupedPermissions = permissions.reduce((acc, permission) => {
    const moduleName = permission.module?.moduleName || "Other";
    if (!acc[moduleName]) acc[moduleName] = [];
    acc[moduleName].push(permission);
    return acc;
  }, {} as Record<string, typeof permissions>);

  if (!params.form) return null;
  return (
    <div className="inv-modal-backdrop" onClick={(event) => { if (event.target === event.currentTarget) params.setForm(false); }}>
      <div className="inv-modal" onClick={(event) => event.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div>
              <div className="inv-modal-title">{editing ? "Edit Role Permission" : "Assign Permission"}</div>
              <div className="inv-modal-subtitle">Map a role to a system permission and define access rights.</div>
            </div>
          </div>
          <button className="inv-modal-close" onClick={() => params.setForm(false)}>×</button>
        </div>
        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title"><span className="inv-form-section-title-text">Assignment Setup</span><div className="inv-form-section-line" /></div>
            <div className="inv-form-grid">
              <div className="inv-field">
                <label className="inv-label inv-label-req">Role</label>
                <select name="roleId" value={formData.roleId} onChange={handleChange} className={`inv-select${errors.roleId ? " inv-input-error" : ""}`} disabled={isSubmitting}>
                  <option value="">Select Role</option>
                  {roles.map((role) => <option key={role.id} value={role.id}>{role.roleName || role.roleCode}</option>)}
                </select>
                {errors.roleId && <span className="inv-error-msg">{errors.roleId}</span>}
              </div>
              <div className="inv-field">
                <label className="inv-label inv-label-req">Permission</label>
                <select name="permissionId" value={formData.permissionId} onChange={handleChange} className={`inv-select${errors.permissionId ? " inv-input-error" : ""}`} disabled={isSubmitting}>
                  <option value="">Select Permission</option>
                  {Object.entries(groupedPermissions).map(([moduleName, items]) => (
                    <optgroup key={moduleName} label={moduleName}>
                      {items.map((permission) => <option key={permission.id} value={permission.id}>{permission.permissionName || permission.permissionCode}</option>)}
                    </optgroup>
                  ))}
                </select>
                {errors.permissionId && <span className="inv-error-msg">{errors.permissionId}</span>}
              </div>
              <div className="inv-checkbox-group inv-form-col-span-2">
                <div className="inv-label inv-label-req" style={{ marginBottom: "10px" }}>Permission Flags</div>
                <div className="inv-mobile-checkbox-grid" style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(160px, 1fr))", gap: "12px" }}>
                  <label className="inv-checkbox-label"><input type="checkbox" name="canCreate" checked={formData.canCreate} onChange={handleChange} />Create</label>
                  <label className="inv-checkbox-label"><input type="checkbox" name="canView" checked={formData.canView} onChange={handleChange} />View</label>
                  <label className="inv-checkbox-label"><input type="checkbox" name="canEdit" checked={formData.canEdit} onChange={handleChange} />Edit</label>
                  <label className="inv-checkbox-label"><input type="checkbox" name="canDelete" checked={formData.canDelete} onChange={handleChange} />Delete</label>
                  <label className="inv-checkbox-label"><input type="checkbox" name="canApprove" checked={formData.canApprove} onChange={handleChange} />Approve</label>
                </div>
                {errors.permissions && <span className="inv-error-msg">{errors.permissions}</span>}
              </div>
            </div>
          </div>
          {errors.submit && <div className="inv-submit-error">{errors.submit}</div>}
        </div>
        <div className="inv-modal-footer">
          <button type="button" className="inv-btn-cancel" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
          <button type="button" className="inv-btn-submit" onClick={() => void handleSubmit()} disabled={isSubmitting}>
            <span className="inv-btn-submit-accent">+</span>
            {isSubmitting ? "Saving..." : editing ? "Update Assignment" : "Assign Permission"}
          </button>
        </div>
      </div>
    </div>
  );
}
