import { useEffect, useMemo, useState } from "react";
import Overlay from "../overlay";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import { RiDeleteBin5Line } from "react-icons/ri";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { ImStatsBars } from "react-icons/im";
import { FaLock, FaLockOpen, FaPlus, FaUserCheck } from "react-icons/fa";
import "../table.css";
import useUsers, { type SaveUserDTO, type User } from "../../../hooks/access_control/useUsers";
import useRoles from "../../../hooks/access_control/useRoles";
import ServerPaginationControls from "../../../shared/components/serverPaginationControls";
import type { PaginationState } from "../../../shared/utils/pagination";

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
  const [form, setForm] = useState<boolean>(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [query, setQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "locked" | "inactive">("all");

  useEffect(() => {
    void fetchRoles();
  }, []);

  useEffect(() => {
    void fetchUsers({ paged: true, page: 0, size: pagination.size, q: query, status: filterStatus });
  }, [query, filterStatus]);

  const handleOpenCreate = () => {
    setEditingUser(null);
    setForm(true);
  };

  const handleEdit = (item: User) => {
    setEditingUser(item);
    setForm(true);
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
    setForm(false);
    setEditingUser(null);
    return saved;
  };

  const handleClose = () => {
    setForm(false);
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
          form,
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
      <Form params={{ form, setForm: handleClose }} roles={roles} editingUser={editingUser} onSave={handleSave} />
    </div>
  );
}

function Data({ params }: DataProps) {
  const [sortField, setSortField] = useState<"username" | "fullName" | "email" | "role" | "status" | "lastLogin">("username");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const handleSortClick = (field: "username" | "fullName" | "email" | "role" | "status" | "lastLogin") => {
    if (sortField === field) setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    else { setSortField(field); setSortDirection("asc"); }
  };

  const SortIcon = ({ field }: { field: "username" | "fullName" | "email" | "role" | "status" | "lastLogin" }) => {
    if (sortField !== field) return <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} />;
    return sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;
  };

  const filteredData = params.rows;

  const sortedData = useMemo(() => {
    return [...filteredData].sort((a, b) => {
      const aRole = a.role?.roleName || a.role?.roleCode || "";
      const bRole = b.role?.roleName || b.role?.roleCode || "";
      const aStatus = `${a.isActive}-${a.isLocked}`;
      const bStatus = `${b.isActive}-${b.isLocked}`;
      const aLastLogin = a.lastLoginAt || "";
      const bLastLogin = b.lastLoginAt || "";

      let aValue = "";
      let bValue = "";
      if (sortField === "username") {
        aValue = a.username;
        bValue = b.username;
      } else if (sortField === "fullName") {
        aValue = a.fullName;
        bValue = b.fullName;
      } else if (sortField === "email") {
        aValue = a.email;
        bValue = b.email;
      } else if (sortField === "role") {
        aValue = aRole;
        bValue = bRole;
      } else if (sortField === "status") {
        aValue = aStatus;
        bValue = bStatus;
      } else {
        aValue = aLastLogin;
        bValue = bLastLogin;
      }

      return sortDirection === "asc" ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
    });
  }, [filteredData, sortField, sortDirection]);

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

  return (
    <div className="table-container">
      <div className="top-sub-container-left">
        <h2 className="heading">
          <span>Users</span>
          <span className="gradient-line"></span>
          <span className="data-stats">
            <ImStatsBars style={{ fontSize: "15px" }} />
            <span>{visibleCount} on this page of {totalCount} Users</span>
          </span>
        </h2>

        <div className="top-sub-container-right">
          <Button params={{ form: params.form, setForm: params.setForm }} />
          <button className="submit-btn" onClick={() => void params.onRefresh()} style={{ marginLeft: "10px", backgroundColor: "#64748b" }} disabled={params.loading}>{params.loading ? "Refreshing..." : "Refresh"}</button>
          <div className="table-search">
            <input
              type="text"
              placeholder="Search users..."
              value={params.query}
              onChange={(e) => params.setQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '15px', padding: '0 5px' }}>
        <button 
          onClick={() => params.setFilterStatus("all")}
          className={params.filterStatus === "all" ? "submit pbColor lColor1" : "submit"}
          style={{ padding: '6px 15px', fontSize: '13px' }}
        >
          All
        </button>
        <button 
          onClick={() => params.setFilterStatus("active")}
          className={params.filterStatus === "active" ? "submit pbColor lColor1" : "submit"}
          style={{ padding: '6px 15px', fontSize: '13px' }}
        >
          Active
        </button>
        <button 
          onClick={() => params.setFilterStatus("locked")}
          className={params.filterStatus === "locked" ? "submit pbColor lColor1" : "submit"}
          style={{ padding: '6px 15px', fontSize: '13px' }}
        >
          Locked
        </button>
        <button 
          onClick={() => params.setFilterStatus("inactive")}
          className={params.filterStatus === "inactive" ? "submit pbColor lColor1" : "submit"}
          style={{ padding: '6px 15px', fontSize: '13px' }}
        >
          Inactive
        </button>
      </div>

      {params.error && <div style={{ marginBottom: "12px", color: "#b91c1c", backgroundColor: "#fee2e2", border: "1px solid #fecaca", borderRadius: "8px", padding: "8px 10px" }}>{params.error}</div>}

      <table className="table" data-pagination-mode="server">
        <thead>
          <tr className="th-row">
            <th className="round-top-left-corner" onClick={() => handleSortClick("username")}>Username <SortIcon field="username" /></th>
            <th onClick={() => handleSortClick("fullName")}>Full Name <SortIcon field="fullName" /></th>
            <th onClick={() => handleSortClick("email")}>Email <SortIcon field="email" /></th>
            <th>Phone</th>
            <th onClick={() => handleSortClick("role")}>Role <SortIcon field="role" /></th>
            <th onClick={() => handleSortClick("status")}>Status <SortIcon field="status" /></th>
            <th onClick={() => handleSortClick("lastLogin")}>Last Login <SortIcon field="lastLogin" /></th>
            <th className="round-top-right-corner">Actions</th>
          </tr>
        </thead>
        <tbody>
          {sortedData.map((row) => (
            <tr key={row.id} className="td-row">
              <td><strong>{row.username}</strong></td>
              <td>{row.fullName}</td>
              <td>{row.email}</td>
              <td>{row.phoneNumber || "-"}</td>
              <td>{row.role?.roleName || row.role?.roleCode || `Role ${row.role?.id}`}</td>
              <td>
                <span className={row.isActive ? "is-active" : "is-deactive"}>
                  {row.isLocked ? "Locked" : row.isActive ? "Active" : "Inactive"}
                </span>
              </td>
              <td style={{ fontSize: "12px" }}>{formatDateTime(row.lastLoginAt || null)}</td>
              <td>
                <div className="actions-column">
                  {!row.isActive && <span className="action-button" title="Approve" onClick={() => void params.onApprove(row.id)} style={{ cursor: "pointer", color: "#16a34a" }}><FaUserCheck /></span>}
                  <span className="action-button" title={row.isLocked ? "Unlock" : "Lock"} onClick={() => void params.onLockToggle(row.id, row.isLocked)} style={{ cursor: "pointer", color: row.isLocked ? "#16a34a" : "#f59e0b" }}>{row.isLocked ? <FaLockOpen /> : <FaLock />}</span>
                  <span className="action-button" title="Edit" onClick={() => params.onEdit(row)} style={{ cursor: "pointer", color: "#2563eb" }}><HiOutlinePencilSquare /></span>
                  <span className="action-button" title="Delete" onClick={() => void params.onDelete(row.id)} style={{ cursor: "pointer", color: "#ef4444" }}><RiDeleteBin5Line /></span>
                </div>
              </td>
            </tr>
          ))}
          {sortedData.length === 0 && (
            <tr>
              <td colSpan={8} className="no-results">No results found</td>
            </tr>
          )}
        </tbody>
      </table>
      <ServerPaginationControls pagination={params.pagination} disabled={params.loading} onPageChange={params.onPageChange} onPageSizeChange={params.onPageSizeChange} />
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

  return (
    <section
      style={
        params.form
          ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" }
          : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }
      }
    >
      <form className="form" onSubmit={(e) => e.preventDefault()}>
        <h3 style={{ marginBottom: '20px', textAlign: 'center', color: '#333' }}>
          {editingUser ? 'Edit User' : 'Create New User'}
        </h3>

        <div className="formRow">
          <label className="label">Username *</label>
          <input name="username" className="dbColor input" value={formData.username} onChange={handleChange} placeholder="johndoe" disabled={isSubmitting} />
        </div>
        <div style={{ width: "100%", display: 'flex' }}>
          {errors.username && <span className="error">{errors.username}</span>}
        </div>

        <div className="formRow">
          <label className="label">Full Name *</label>
          <input name="fullName" className="dbColor input" value={formData.fullName} onChange={handleChange} placeholder="John Doe" disabled={isSubmitting} />
        </div>
        <div style={{ width: "100%", display: 'flex' }}>
          {errors.fullName && <span className="error">{errors.fullName}</span>}
        </div>

        <div className="formRow">
          <label className="label">Email *</label>
          <input name="email" type="email" className="dbColor input" value={formData.email} onChange={handleChange} placeholder="john@example.com" disabled={isSubmitting} />
        </div>
        <div style={{ width: "100%", display: 'flex' }}>
          {errors.email && <span className="error">{errors.email}</span>}
        </div>

        <div className="formRow">
          <label className="label">Phone Number</label>
          <input name="phoneNumber" className="dbColor input" value={formData.phoneNumber} onChange={handleChange} placeholder="+255XXXXXXXXX" disabled={isSubmitting} />
        </div>

        {!editingUser && (
          <>
            <div className="formRow">
              <label className="label">Password *</label>
              <input name="password" type="password" className="dbColor input" value={formData.password} onChange={handleChange} placeholder="••••••••" disabled={isSubmitting} />
            </div>
            <div style={{ width: "100%", display: 'flex' }}>
              {errors.password && <span className="error">{errors.password}</span>}
            </div>

            <div className="formRow">
              <label className="label">Confirm Password *</label>
              <input name="confirmPassword" type="password" className="dbColor input" value={formData.confirmPassword} onChange={handleChange} placeholder="••••••••" disabled={isSubmitting} />
            </div>
            <div style={{ width: "100%", display: 'flex' }}>
              {errors.confirmPassword && <span className="error">{errors.confirmPassword}</span>}
            </div>
          </>
        )}

        <div className="formRow">
          <label className="label">Role *</label>
          <select name="roleId" value={formData.roleId} onChange={handleChange} className="select dbColor">
            <option value="">Select Role</option>
            {roles.map((r) => <option key={r.id} value={r.id}>{r.roleName || r.roleCode}</option>)}
          </select>
        </div>
        <div style={{ width: "100%", display: 'flex' }}>
          {errors.roleId && <span className="error">{errors.roleId}</span>}
        </div>

        <div className="formRow">
          <label className="label">Is Locked</label>
          <input type="checkbox" name="isLocked" checked={formData.isLocked} onChange={handleChange} className="checkbox" disabled={isSubmitting} />
        </div>

        {errors.submit && <div style={{ width: "100%", display: 'flex' }}><span className="error">{errors.submit}</span></div>}

        <div className="formRowSubmit">
          <button type="button" className="submit pbColor lColor1" onClick={() => void handleSubmit()} disabled={isSubmitting}>
            {isSubmitting ? (editingUser ? 'Updating...' : 'Creating...') : (editingUser ? 'Update User' : 'Create User')}
          </button>
          <button type="button" className="submit lColor1 cancel-button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
        </div>
      </form>
      <div onClick={() => params.setForm(false)}><Overlay /></div>
    </section>
  );
}

// ==================== BUTTON ====================
function Button({ params }: FormProps) {
  return <button onClick={() => params.setForm(true)} className="submit-btn"><FaPlus style={{ marginRight: "8px" }} />Create User</button>;
}

const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, pointerEvents: "auto", transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, pointerEvents: "none", transition: "all 0.3s ease-out" };