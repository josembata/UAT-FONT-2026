import { useEffect, useMemo, useState } from "react";
import { ImStatsBars } from "react-icons/im";
import { FaLock, FaLockOpen, FaUserCheck } from "react-icons/fa";
import useUsers, { type SaveUserDTO, type User } from "../../../hooks/access_control/useUsers";
import useRoles from "../../../hooks/access_control/useRoles";
import type { PaginationState } from "../../../shared/utils/pagination";
import { CreateButton } from "../shared/CreateButton";
import { Badge, DataTable, Pagination, type Column } from "../DataTable";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

interface FormProps {
  params: { form: boolean; setForm: (arg: boolean) => void };
}

interface DataProps {
  params: {
    rows: User[];
    pagination: PaginationState;
    loading: boolean;
    error: string | null;
    form: boolean;
    setForm: () => void;
    query: string;
    setQuery: (value: string) => void;
    filterStatus: "all" | "active" | "locked" | "inactive";
    setFilterStatus: (value: "all" | "active" | "locked" | "inactive") => void;
    onEdit: (item: User) => void;
    onDelete: (id: number) => Promise<void>;
    onApprove: (id: number) => Promise<void>;
    onLockToggle: (id: number, isLocked: boolean) => Promise<void>;
    onRefresh: () => Promise<unknown>;
    onPageChange: (page: number) => void;
    onPageSizeChange: (size: number) => void;
  };
}

export default function UsersForm() {
  const { users, loading, error, pagination, fetchUsers, saveUser, approveUser, lockUser, unlockUser, deleteUser } = useUsers();
  const { roles, fetchRoles } = useRoles();
  const formRoute = useRouteDrivenForm();
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [query, setQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "locked" | "inactive">("all");

  useEffect(() => {
    void fetchRoles();
  }, []);

  useEffect(() => {
    void fetchUsers({ paged: true, page: 0, size: pagination.size, q: query, status: filterStatus });
  }, [query, filterStatus]);
  useEffect(() => {
    if (!formRoute.editId) return;
    const matchedUser = users.find((item) => String(item.id) === formRoute.editId);
    if (matchedUser) setEditingUser(matchedUser);
  }, [formRoute.editId, users]);

  const handleOpenCreate = () => {
    setEditingUser(null);
    formRoute.openCreate();
  };

  const handleEdit = (item: User) => {
    setEditingUser(item);
    formRoute.openEdit(item.id);
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete this user?")) return;
    await deleteUser(id);
  };

  const handleApprove = async (id: number) => {
    await approveUser(id);
  };

  const handleLockToggle = async (id: number, isLocked: boolean) => {
    if (isLocked) {
      await unlockUser(id);
    } else {
      await lockUser(id);
    }
  };

  const handleSave = async (payload: SaveUserDTO) => {
    const saved = await saveUser(payload);
    formRoute.close();
    setEditingUser(null);
    return saved;
  };

  const handleClose = () => {
    formRoute.close();
    setEditingUser(null);
  };

  return (
    <div style={{ position: "relative" }}>
      <Data
        params={{
          rows: users,
          pagination,
          loading,
          error,
          form: formRoute.isOpen,
          setForm: handleOpenCreate,
          query,
          setQuery,
          filterStatus,
          setFilterStatus,
          onEdit: handleEdit,
          onDelete: handleDelete,
          onApprove: handleApprove,
          onLockToggle: handleLockToggle,
          onRefresh: () => fetchUsers({ paged: true, page: pagination.page, size: pagination.size, q: query, status: filterStatus }),
          onPageChange: (page) => void fetchUsers({ paged: true, page, size: pagination.size, q: query, status: filterStatus }),
          onPageSizeChange: (size) => void fetchUsers({ paged: true, page: 0, size, q: query, status: filterStatus }),
        }}
      />
      <Form params={{ form: formRoute.isOpen, setForm: handleClose }} roles={roles} editingUser={editingUser} onSave={handleSave} />
    </div>
  );
}

function Data({ params }: DataProps) {
  const filteredData = params.rows;

  const totalCount = params.pagination.totalElements;
  const visibleCount = params.rows.length;

  const formatDateTime = (dateString: string | null) => {
    if (!dateString) return "Never";
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const normalizedRows = useMemo(() => filteredData.map((row) => ({
    ...row,
    roleNameLabel: row.role?.roleName || row.role?.roleCode || `Role ${row.role?.id}`,
    statusLabel: row.isLocked ? "Locked" : row.isActive ? "Active" : "Inactive",
  })), [filteredData]);

  const columns: Column<(typeof normalizedRows)[number]>[] = [
    { key: "username", label: "Username", sortable: true, width: "160px", render: (value) => <span style={{ fontWeight: 600, color: "var(--inv-ink-900)" }}>{value}</span> },
    { key: "fullName", label: "Full Name", sortable: true, width: "220px" },
    { key: "email", label: "Email", sortable: true, width: "240px", render: (value) => <span style={{ fontSize: 12, color: "var(--inv-ink-500)" }}>{value}</span> },
    { key: "phoneNumber", label: "Phone", width: "150px", render: (value) => value || "—" },
    { key: "roleNameLabel", label: "Role", sortable: true, width: "170px" },
    {
      key: "statusLabel",
      label: "Status",
      sortable: true,
      width: "130px",
      render: (_, row) => row.isLocked
        ? <Badge variant="warning">Locked</Badge>
        : row.isActive ? <Badge variant="success">Active</Badge> : <Badge variant="default">Inactive</Badge>,
    },
    { key: "lastLoginAt", label: "Last Login", sortable: true, width: "160px", render: (value) => <span style={{ fontSize: 12, color: "var(--inv-ink-500)" }}>{formatDateTime(value || null)}</span> },
    {
      key: "id",
      label: "Control",
      width: "120px",
      render: (_, row) => (
        <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
          {!row.isActive && (
            <button type="button" className="inv-action-btn inv-action-btn-success" style={{ height: 30, padding: "0 10px", fontSize: 11 }} onClick={() => void params.onApprove(row.id)}>
              <FaUserCheck />
              <span>Approve</span>
            </button>
          )}
          <button type="button" className={row.isLocked ? "inv-action-btn inv-action-btn-success" : "inv-action-btn inv-action-btn-secondary"} style={{ height: 30, padding: "0 10px", fontSize: 11 }} onClick={() => void params.onLockToggle(row.id, row.isLocked)}>
            {row.isLocked ? <FaLockOpen /> : <FaLock />}
            <span>{row.isLocked ? "Unlock" : "Lock"}</span>
          </button>
        </div>
      ),
    },
  ];

  const totalPages = Math.ceil(params.pagination.totalElements / params.pagination.size);

  return (
    <div className="inv-table-wrap inv-route-form-hidden">
      <div className="inv-toolbar">
        <div className="inv-toolbar-left">
          <div className="inv-toolbar-title">Users</div>
          <div className="inv-toolbar-sub">Access Control</div>
        </div>
        <div className="inv-toolbar-right">
          <div className="inv-stats-pill">
            <ImStatsBars style={{ width: 13, height: 13 }} />
            <span>{visibleCount} / {totalCount}</span>
          </div>
          <div className="inv-search-wrap">
            <input className="inv-search" type="text" placeholder="Search users..." value={params.query} onChange={(e) => params.setQuery(e.target.value)} />
          </div>
          <button type="button" className="inv-action-btn inv-action-btn-secondary" onClick={() => void params.onRefresh()} disabled={params.loading}><span>{params.loading ? "Refreshing..." : "Refresh"}</span></button>
          <Button params={{ form: params.form, setForm: params.setForm }} />
        </div>
      </div>

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '15px', padding: '0 5px' }}>
        <button 
          onClick={() => params.setFilterStatus("all")}
          className="inv-action-btn inv-action-btn-primary"
          style={{ opacity: params.filterStatus === "all" ? 1 : 0.75 }}
        >
          All
        </button>
        <button 
          onClick={() => params.setFilterStatus("active")}
          className="inv-action-btn inv-action-btn-success"
          style={{ opacity: params.filterStatus === "active" ? 1 : 0.75 }}
        >
          Active
        </button>
        <button 
          onClick={() => params.setFilterStatus("locked")}
          className="inv-action-btn inv-action-btn-secondary"
          style={{ opacity: params.filterStatus === "locked" ? 1 : 0.75 }}
        >
          Locked
        </button>
        <button 
          onClick={() => params.setFilterStatus("inactive")}
          className="inv-action-btn inv-action-btn-danger"
          style={{ opacity: params.filterStatus === "inactive" ? 1 : 0.75 }}
        >
          Inactive
        </button>
      </div>

      {params.error && <div style={{ marginBottom: "12px", color: "#b91c1c", backgroundColor: "#fee2e2", border: "1px solid #fecaca", borderRadius: "8px", padding: "8px 10px" }}>{params.error}</div>}

      <DataTable
        data={normalizedRows}
        columns={columns}
        rowKey="id"
        serialNumberStart={params.pagination.page * params.pagination.size + 1}
        loading={params.loading}
        onEdit={params.onEdit}
        onDelete={(row) => params.onDelete(row.id)}
        emptyMessage="No users found"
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

interface FormExtraProps extends FormProps {
  roles: Array<{ id: number; roleName: string; roleCode: string }>;
  editingUser: User | null;
  onSave: (payload: SaveUserDTO) => Promise<User>;
}

function Form({ params, roles, editingUser, onSave }: FormExtraProps) {
  const [formData, setFormData] = useState({
    username: "",
    fullName: "",
    email: "",
    phoneNumber: "",
    password: "",
    confirmPassword: "",
    roleId: "",
    isLocked: false,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editingUser) {
      setFormData({
        username: editingUser.username || "",
        fullName: editingUser.fullName || "",
        email: editingUser.email || "",
        phoneNumber: editingUser.phoneNumber || "",
        password: "",
        confirmPassword: "",
        roleId: editingUser.role?.id ? String(editingUser.role.id) : "",
        isLocked: !!editingUser.isLocked,
      });
      setErrors({});
      return;
    }

    if (params.form) {
      setFormData({ username: "", fullName: "", email: "", phoneNumber: "", password: "", confirmPassword: "", roleId: "", isLocked: false });
      setErrors({});
    }
  }, [editingUser, params.form]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const checked = type === "checkbox" ? (e.target as HTMLInputElement).checked : false;
    setFormData((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    
    if (!formData.username.trim()) newErrors.username = "Username required";
    else if (formData.username.length < 3) newErrors.username = "Username must be at least 3 characters";
    
    if (!formData.fullName.trim()) newErrors.fullName = "Full Name required";
    
    if (!formData.email.trim()) newErrors.email = "Email required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = "Invalid email format";
    
    if (!editingUser && !formData.password) newErrors.password = "Password required";
    else if (!editingUser && formData.password.length < 6) newErrors.password = "Password must be at least 6 characters";
    
    if ((formData.password || formData.confirmPassword) && formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }
    
    if (!formData.roleId) newErrors.roleId = "Role required";
    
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
      await onSave({
        id: editingUser?.id,
        username: formData.username.trim(),
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        phoneNumber: formData.phoneNumber.trim() || undefined,
        passwordHash: formData.password.trim() ? formData.password : undefined,
        role: { id: Number(formData.roleId) },
        isLocked: formData.isLocked,
      });
      params.setForm(false);
    } catch {
      setErrors({ submit: editingUser ? "Failed to update user" : "Failed to create user" });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!params.form) return null;
  return (
    <div className="inv-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) params.setForm(false); }}>
      <div className="inv-modal" onClick={(e) => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div>
              <div className="inv-modal-title">{editingUser ? "Edit User" : "New User"}</div>
              <div className="inv-modal-subtitle">Create credentials and role assignments for access control.</div>
            </div>
          </div>
          <button className="inv-modal-close" onClick={() => params.setForm(false)}>×</button>
        </div>
        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title"><span className="inv-form-section-title-text">User Identity</span><div className="inv-form-section-line" /></div>
            <div className="inv-form-grid">
              <div className="inv-field">
                <label className="inv-label inv-label-req">Username</label>
                <input name="username" className={`inv-input${errors.username ? " inv-input-error" : ""}`} value={formData.username} onChange={handleChange} placeholder="johndoe" disabled={isSubmitting} />
                {errors.username && <span className="inv-error-msg">{errors.username}</span>}
              </div>
              <div className="inv-field">
                <label className="inv-label inv-label-req">Full Name</label>
                <input name="fullName" className={`inv-input${errors.fullName ? " inv-input-error" : ""}`} value={formData.fullName} onChange={handleChange} placeholder="John Doe" disabled={isSubmitting} />
                {errors.fullName && <span className="inv-error-msg">{errors.fullName}</span>}
              </div>
              <div className="inv-field">
                <label className="inv-label inv-label-req">Email</label>
                <input name="email" type="email" className={`inv-input${errors.email ? " inv-input-error" : ""}`} value={formData.email} onChange={handleChange} placeholder="john@example.com" disabled={isSubmitting} />
                {errors.email && <span className="inv-error-msg">{errors.email}</span>}
              </div>
              <div className="inv-field">
                <label className="inv-label">Phone Number</label>
                <input name="phoneNumber" className="inv-input" value={formData.phoneNumber} onChange={handleChange} placeholder="+255XXXXXXXXX" disabled={isSubmitting} />
              </div>
              {!editingUser && (
                <>
                  <div className="inv-field">
                    <label className="inv-label inv-label-req">Password</label>
                    <input name="password" type="password" className={`inv-input${errors.password ? " inv-input-error" : ""}`} value={formData.password} onChange={handleChange} placeholder="••••••••" disabled={isSubmitting} />
                    {errors.password && <span className="inv-error-msg">{errors.password}</span>}
                  </div>
                  <div className="inv-field">
                    <label className="inv-label inv-label-req">Confirm Password</label>
                    <input name="confirmPassword" type="password" className={`inv-input${errors.confirmPassword ? " inv-input-error" : ""}`} value={formData.confirmPassword} onChange={handleChange} placeholder="••••••••" disabled={isSubmitting} />
                    {errors.confirmPassword && <span className="inv-error-msg">{errors.confirmPassword}</span>}
                  </div>
                </>
              )}
              <div className="inv-field">
                <label className="inv-label inv-label-req">Role</label>
                <select name="roleId" value={formData.roleId} onChange={handleChange} className={`inv-select${errors.roleId ? " inv-input-error" : ""}`}>
                  <option value="">Select Role</option>
                  {roles.map((r) => <option key={r.id} value={r.id}>{r.roleName || r.roleCode}</option>)}
                </select>
                {errors.roleId && <span className="inv-error-msg">{errors.roleId}</span>}
              </div>
              <div className="inv-checkbox-group">
                <label className="inv-checkbox-label"><input type="checkbox" name="isLocked" checked={formData.isLocked} onChange={handleChange} disabled={isSubmitting} />Lock account immediately</label>
              </div>
            </div>
          </div>
          {errors.submit && <div className="inv-submit-error">{errors.submit}</div>}
        </div>
        <div className="inv-modal-footer">
          <button type="button" className="inv-btn-cancel" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
          <button type="button" className="inv-btn-submit" onClick={() => void handleSubmit()} disabled={isSubmitting}>
            <span className="inv-btn-submit-accent">+</span>
            {isSubmitting ? (editingUser ? 'Updating...' : 'Creating...') : (editingUser ? 'Update User' : 'Create User')}
          </button>
        </div>
      </div>
    </div>
  );
}

// ==================== BUTTON ====================
function Button({ params }: FormProps) {
  return <CreateButton onClick={() => params.setForm(true)}>New User</CreateButton>;
}
