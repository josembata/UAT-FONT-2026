import { useEffect, useMemo, useState } from "react";
import { DataTable, TableContainer, SearchInput, Pagination, Badge, type Column } from "../DataTable";
import { CreateButton, RefreshButton } from "../CreateButton";
import Overlay from "../overlay";
import { FaArrowDownLong, FaArrowUpLong, FaPlus } from "react-icons/fa6";
import { ImStatsBars } from "react-icons/im";
import useRoles from "../../../hooks/access_control/useRoles";
import usePermissions from "../../../hooks/access_control/usePermissions";
import useRolePermissions, { type RolePermission, type SaveRolePermissionDTO } from "../../../hooks/access_control/useRolePermissions";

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
  const [form, setForm] = useState(false);
  const [editing, setEditing] = useState<RolePermission | null>(null);
  const [filterRole, setFilterRole] = useState("all");

  useEffect(() => {
    void Promise.allSettled([fetchRoles(), fetchPermissions(), fetchRolePermissions()]);
  }, []);

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete this role permission assignment?")) return;
    await deleteRolePermission(id);
  };

  const handleEdit = (row: RolePermission) => {
    setEditing(row);
    setForm(true);
  };

  const handleOpenCreate = () => {
    setEditing(null);
    setForm(true);
  };

  const handleClose = () => {
    setEditing(null);
    setForm(false);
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
          form,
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
        params={{ form, setForm: handleClose }}
        roles={roles}
        permissions={permissions}
        editing={editing}
        onSave={handleSave}
      />
    </div>
  );
}

function Data({ params }: DataProps) {
  const [sortField, setSortField] = useState<"role" | "module" | "permission" | "summary">("role");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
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

    const summaryCode = (row: RolePermission) => {
      const values = [
        row.canCreate && "C",
        row.canView && "R",
        row.canEdit && "U",
        row.canDelete && "D",
        row.canApprove && "A",
      ].filter(Boolean);
      return values.join("");
    };

    return [...filtered].sort((left, right) => {
      const leftRole = left.role?.roleName || left.role?.roleCode || "";
      const rightRole = right.role?.roleName || right.role?.roleCode || "";
      const leftModule = left.permission?.module?.moduleName || "";
      const rightModule = right.permission?.module?.moduleName || "";
      const leftPermission = left.permission?.permissionName || left.permission?.permissionCode || "";
      const rightPermission = right.permission?.permissionName || right.permission?.permissionCode || "";
      const leftSummary = summaryCode(left);
      const rightSummary = summaryCode(right);

      let a = "";
      let b = "";
      if (sortField === "role") {
        a = leftRole;
        b = rightRole;
      } else if (sortField === "module") {
        a = leftModule;
        b = rightModule;
      } else if (sortField === "permission") {
        a = leftPermission;
        b = rightPermission;
      } else {
        a = leftSummary;
        b = rightSummary;
      }

      return sortDirection === "asc" ? a.localeCompare(b) : b.localeCompare(a);
    });
  }, [params.rows, params.filterRole, searchTerm, sortField, sortDirection]);

  const total = params.rows.length;
  const visible = sortedFiltered.length;
  const rolesCovered = new Set(params.rows.map((row) => row.role?.id).filter(Boolean)).size;
  const permissionsCovered = new Set(params.rows.map((row) => row.permission?.id).filter(Boolean)).size;

  const SortIcon = ({ field }: { field: "role" | "module" | "permission" | "summary" }) => {
    if (sortField !== field) return <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} />;
    return sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;
  };

  const changeSort = (field: "role" | "module" | "permission" | "summary") => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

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

  return (
    <div className="p-0">
      <div className="top-sub-container-left">
        <h2 className="heading">
          <span>Role Permissions</span>
          <span className="gradient-line"></span>
          <span className="data-stats">
            <ImStatsBars style={{ fontSize: "15px" }} />
            <span>{visible} of {total} Assignments</span>
          </span>
        </h2>

        <div className="top-sub-container-right" style={{ gap: "10px", flexWrap: "wrap" }}>
          <button type="button" onClick={params.setForm} className="submit-btn"><FaPlus style={{ marginRight: "8px" }} />Assign Permission</button>
          <button className="submit-btn" onClick={() => void params.onRefresh()} style={{ backgroundColor: "#64748b" }} disabled={params.loading}>{params.loading ? "Refreshing..." : "Refresh"}</button>
          <div className="table-search"><input type="text" placeholder="Search role/module/permission..." value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} /></div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px", marginBottom: "18px" }}>
        <SummaryCard label="Assignments" value={String(total)} color="#0f172a" />
        <SummaryCard label="Roles Covered" value={String(rolesCovered)} color="#1d4ed8" />
        <SummaryCard label="Permissions Used" value={String(permissionsCovered)} color="#6d28d9" />
      </div>

      <div style={{ marginBottom: "15px", maxWidth: "280px" }}>
        <label className="label">Filter Role</label>
        <select className="select dbColor" value={params.filterRole} onChange={(event) => params.setFilterRole(event.target.value)}>
          <option value="all">All Roles</option>
          {params.roles.map((role) => <option key={role.id} value={role.id}>{role.roleName || role.roleCode}</option>)}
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
            <th className="round-top-left-corner" onClick={() => changeSort("role")}>Role <SortIcon field="role" /></th>
            <th onClick={() => changeSort("module")}>Module <SortIcon field="module" /></th>
            <th onClick={() => changeSort("permission")}>Permission <SortIcon field="permission" /></th>
            <th style={{ textAlign: "center" }}>C</th>
            <th style={{ textAlign: "center" }}>R</th>
            <th style={{ textAlign: "center" }}>U</th>
            <th style={{ textAlign: "center" }}>D</th>
            <th style={{ textAlign: "center" }}>A</th>
            <th onClick={() => changeSort("summary")}>Summary <SortIcon field="summary" /></th>
            <th className="round-top-right-corner">Actions</th>
          </tr>
        </thead>
        <tbody>
          {sortedFiltered.map((row) => (
            <tr key={row.id} className="td-row">
              <td><strong>{row.role?.roleName || row.role?.roleCode || `Role ${row.role?.id}`}</strong></td>
              <td>{row.permission?.module?.moduleName || "-"}</td>
              <td>{row.permission?.permissionName || row.permission?.permissionCode || `Permission ${row.permission?.id}`}</td>
              <td style={{ textAlign: "center" }}>{renderFlag(Boolean(row.canCreate))}</td>
              <td style={{ textAlign: "center" }}>{renderFlag(Boolean(row.canView))}</td>
              <td style={{ textAlign: "center" }}>{renderFlag(Boolean(row.canEdit))}</td>
              <td style={{ textAlign: "center" }}>{renderFlag(Boolean(row.canDelete))}</td>
              <td style={{ textAlign: "center" }}>{renderFlag(Boolean(row.canApprove))}</td>
              <td><code style={{ backgroundColor: "#f1f5f9", border: "1px solid #cbd5e1", borderRadius: "6px", padding: "2px 8px", fontSize: "12px" }}>{summaryCode(row)}</code></td>
              <td>
                <div className="actions-column">
                  <span className="action-button" title="Edit" onClick={() => params.onEdit(row)} style={{ cursor: "pointer", color: "#2563eb" }}><HiOutlinePencilSquare /></span>
                  <span className="action-button" title="Delete" onClick={() => void params.onDelete(row.id)} style={{ cursor: "pointer", color: "#ef4444" }}><RiDeleteBin5Line /></span>
                </div>
              </td>
            </tr>
          ))}
          {sortedFiltered.length === 0 && <tr><td colSpan={10} className="no-results">{params.loading ? "Loading..." : "No role permission assignments found"}</td></tr>}
        </tbody>
      </table>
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

  return (
    <section style={params.form ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" } : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }}>
      <form className="form" onSubmit={(event) => event.preventDefault()}>
        <h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>{editing ? "Edit Role Permission" : "Assign Permission To Role"}</h3>

        <div className="formRow">
          <label className="label">Role *</label>
          <select name="roleId" value={formData.roleId} onChange={handleChange} className="select dbColor" disabled={isSubmitting}>
            <option value="">Select Role</option>
            {roles.map((role) => <option key={role.id} value={role.id}>{role.roleName || role.roleCode}</option>)}
          </select>
        </div>
        {errors.roleId && <span className="error">{errors.roleId}</span>}

        <div className="formRow">
          <label className="label">Permission *</label>
          <select name="permissionId" value={formData.permissionId} onChange={handleChange} className="select dbColor" disabled={isSubmitting}>
            <option value="">Select Permission</option>
            {Object.entries(groupedPermissions).map(([moduleName, items]) => (
              <optgroup key={moduleName} label={moduleName}>
                {items.map((permission) => <option key={permission.id} value={permission.id}>{permission.permissionName || permission.permissionCode}</option>)}
              </optgroup>
            ))}
          </select>
        </div>
        {errors.permissionId && <span className="error">{errors.permissionId}</span>}

        <div style={{ backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "12px", marginTop: "10px" }}>
          <div style={{ marginBottom: "8px", fontWeight: 600, color: "#0f172a" }}>Permission Flags</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(120px, 1fr))", gap: "10px" }}>
            <label className="label" style={{ display: "flex", gap: "8px", alignItems: "center" }}><input type="checkbox" name="canCreate" checked={formData.canCreate} onChange={handleChange} />Create</label>
            <label className="label" style={{ display: "flex", gap: "8px", alignItems: "center" }}><input type="checkbox" name="canView" checked={formData.canView} onChange={handleChange} />View</label>
            <label className="label" style={{ display: "flex", gap: "8px", alignItems: "center" }}><input type="checkbox" name="canEdit" checked={formData.canEdit} onChange={handleChange} />Edit</label>
            <label className="label" style={{ display: "flex", gap: "8px", alignItems: "center" }}><input type="checkbox" name="canDelete" checked={formData.canDelete} onChange={handleChange} />Delete</label>
            <label className="label" style={{ display: "flex", gap: "8px", alignItems: "center" }}><input type="checkbox" name="canApprove" checked={formData.canApprove} onChange={handleChange} />Approve</label>
          </div>
          {errors.permissions && <span className="error">{errors.permissions}</span>}
        </div>

        {errors.submit && <span className="error">{errors.submit}</span>}

        <div className="formRowSubmit">
          <button type="button" className="submit pbColor lColor1" onClick={() => void handleSubmit()} disabled={isSubmitting}>{isSubmitting ? "Saving..." : editing ? "Update Assignment" : "Assign Permission"}</button>
          <button type="button" className="submit lColor1 cancel-button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
        </div>
      </form>
      <div onClick={() => params.setForm(false)}><Overlay /></div>
    </section>
  );
}

const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, transition: "all 0.3s ease-out" };