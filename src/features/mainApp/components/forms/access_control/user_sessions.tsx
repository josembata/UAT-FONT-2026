import { useEffect, useMemo, useState } from "react";
import Overlay from "../overlay";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import { RiDeleteBin5Line } from "react-icons/ri";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { ImStatsBars } from "react-icons/im";
import { FaCircle, FaPlus, FaSignOutAlt } from "react-icons/fa";
import "../table.css";
import useUsers, { type User } from "../../../hooks/access_control/useUsers";
import useUserSessions, { type SaveUserSessionDTO, type UserSession } from "../../../hooks/access_control/useUserSessions";
import ServerPaginationControls from "../../../shared/components/serverPaginationControls";
import type { PaginationState } from "../../../shared/utils/pagination";

interface FormProps {
  params: { form: boolean; setForm: (arg: boolean) => void };
}

interface DataProps {
  params: {
    rows: UserSession[];
    pagination: PaginationState;
    loading: boolean;
    error: string | null;
    form: boolean;
    setForm: () => void;
    onEdit: (item: UserSession) => void;
    onDelete: (id: number) => Promise<void>;
    onForceLogout: (item: UserSession) => Promise<void>;
    onRefresh: () => Promise<unknown>;
    usersById: Map<number, User>;
    onPageChange: (page: number) => void;
    onPageSizeChange: (size: number) => void;
  };
}

export default function UserSessionsForm() {
  const { sessions, pagination, loading, error, fetchUserSessions, saveUserSession, deleteUserSession } = useUserSessions();
  const { users, fetchUsers } = useUsers();

  const [form, setForm] = useState<boolean>(false);
  const [editingSession, setEditingSession] = useState<UserSession | null>(null);

  useEffect(() => {
    void Promise.allSettled([
      fetchUserSessions({ paged: true, page: 0, size: pagination.size }),
      fetchUsers(),
    ]);
  }, []);

  const usersById = useMemo(() => {
    const map = new Map<number, User>();
    users.forEach((user) => map.set(user.id, user));
    return map;
  }, [users]);

  const handleOpenCreate = () => {
    setEditingSession(null);
    setForm(true);
  };

  const handleEdit = (item: UserSession) => {
    setEditingSession(item);
    setForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete this session record?")) return;
    await deleteUserSession(id);
  };

  const handleForceLogout = async (item: UserSession) => {
    if (!item.isActive) return;
    if (!window.confirm("Force logout this active session?")) return;

    await saveUserSession({
      id: item.id,
      user: { id: item.user.id },
      loginTime: item.loginTime,
      logoutTime: toApiLocalDateTime(new Date()),
      ipAddress: item.ipAddress || undefined,
      userAgent: item.userAgent || undefined,
      sessionToken: item.sessionToken || undefined,
      isActive: false,
    });
  };

  const handleSave = async (payload: SaveUserSessionDTO) => {
    const saved = await saveUserSession(payload);
    setForm(false);
    setEditingSession(null);
    return saved;
  };

  const handleClose = () => {
    setForm(false);
    setEditingSession(null);
  };

  return (
    <div style={{ position: "relative" }}>
      <Data
        params={{
          rows: sessions,
          pagination,
          loading,
          error,
          form,
          setForm: handleOpenCreate,
          onEdit: handleEdit,
          onDelete: handleDelete,
          onForceLogout: handleForceLogout,
          onRefresh: () => fetchUserSessions({ paged: true, page: pagination.page, size: pagination.size }),
          usersById,
          onPageChange: (page) => void fetchUserSessions({ paged: true, page, size: pagination.size }),
          onPageSizeChange: (size) => void fetchUserSessions({ paged: true, page: 0, size }),
        }}
      />
      <Form
        params={{ form, setForm: handleClose }}
        users={users}
        editingSession={editingSession}
        onSave={handleSave}
      />
    </div>
  );
}

function Data({ params }: DataProps) {
  const [sortField, setSortField] = useState<"user" | "loginTime" | "logoutTime" | "status">("loginTime");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "inactive">("all");

  const handleSortClick = (field: "user" | "loginTime" | "logoutTime" | "status") => {
    if (sortField === field) setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const SortIcon = ({ field }: { field: "user" | "loginTime" | "logoutTime" | "status" }) => {
    if (sortField !== field) return <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} />;
    return sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;
  };

  const resolveUserName = (row: UserSession) => {
    const linkedUser = params.usersById.get(row.user.id);
    if (linkedUser?.fullName) return linkedUser.fullName;
    if (row.user.fullName) return row.user.fullName;
    if (linkedUser?.username) return linkedUser.username;
    if (row.user.username) return row.user.username;
    return `User ${row.user.id}`;
  };

  const filteredData = useMemo(() => {
    return params.rows.filter((row) => {
      const userName = resolveUserName(row);
      const haystack = [
        userName,
        row.loginTime,
        row.logoutTime || "",
        row.ipAddress || "",
        row.userAgent || "",
        row.sessionToken || "",
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch = haystack.includes(searchTerm.toLowerCase());
      const matchesFilter =
        filterStatus === "all" ? true :
        filterStatus === "active" ? row.isActive :
        !row.isActive;

      return matchesSearch && matchesFilter;
    });
  }, [params.rows, searchTerm, filterStatus]);

  const sortedData = useMemo(() => {
    return [...filteredData].sort((a, b) => {
      const aUser = resolveUserName(a);
      const bUser = resolveUserName(b);
      const aLogin = a.loginTime || "";
      const bLogin = b.loginTime || "";
      const aLogout = a.logoutTime || "";
      const bLogout = b.logoutTime || "";
      const aStatus = a.isActive ? "active" : "inactive";
      const bStatus = b.isActive ? "active" : "inactive";

      let left = "";
      let right = "";
      if (sortField === "user") {
        left = aUser;
        right = bUser;
      } else if (sortField === "loginTime") {
        left = aLogin;
        right = bLogin;
      } else if (sortField === "logoutTime") {
        left = aLogout;
        right = bLogout;
      } else {
        left = aStatus;
        right = bStatus;
      }

      return sortDirection === "asc" ? left.localeCompare(right) : right.localeCompare(left);
    });
  }, [filteredData, sortField, sortDirection]);

  const totalCount = params.pagination.totalElements;
  const visibleCount = filteredData.length;
  const activeCount = params.rows.filter((s) => s.isActive).length;
  const inactiveCount = totalCount - activeCount;

  const formatDateTime = (dateString?: string | null) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getDuration = (login: string, logout?: string | null) => {
    const loginDate = new Date(login);
    const endDate = logout ? new Date(logout) : new Date();
    const diffMinutes = Math.max(0, Math.round((endDate.getTime() - loginDate.getTime()) / 60000));
    if (!logout) {
      if (diffMinutes < 60) return `${diffMinutes} min (active)`;
      const hours = Math.floor(diffMinutes / 60);
      const mins = diffMinutes % 60;
      return `${hours}h ${mins}m (active)`;
    }

    if (diffMinutes < 60) return `${diffMinutes} min`;
    const hours = Math.floor(diffMinutes / 60);
    const mins = diffMinutes % 60;
    return `${hours}h ${mins}m`;
  };

  const truncateText = (text?: string | null, maxLength: number = 32) => {
    if (!text) return "-";
    return text.length > maxLength ? `${text.slice(0, maxLength)}...` : text;
  };

  return (
    <div className="table-container">
      <div className="top-sub-container-left">
        <h2 className="heading">
          <span>User Sessions</span>
          <span className="gradient-line"></span>
          <span className="data-stats">
            <ImStatsBars style={{ fontSize: "15px" }} />
            <span>{visibleCount} on this page of {totalCount} Sessions</span>
          </span>
        </h2>

        <div className="top-sub-container-right">
          <Button params={{ form: params.form, setForm: params.setForm }} />
          <button
            className="submit-btn"
            onClick={() => void params.onRefresh()}
            style={{ marginLeft: "10px", backgroundColor: "#64748b" }}
            disabled={params.loading}
          >
            {params.loading ? "Refreshing..." : "Refresh"}
          </button>
          <div className="table-search">
            <input
              type="text"
              placeholder="Search sessions..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div style={{ display: "flex", gap: "10px", marginBottom: "15px", padding: "0 5px" }}>
        <button
          onClick={() => setFilterStatus("all")}
          className={filterStatus === "all" ? "submit pbColor lColor1" : "submit"}
          style={{ padding: "6px 15px", fontSize: "13px" }}
        >
          All ({totalCount})
        </button>
        <button
          onClick={() => setFilterStatus("active")}
          className={filterStatus === "active" ? "submit pbColor lColor1" : "submit"}
          style={{ padding: "6px 15px", fontSize: "13px" }}
        >
          Active ({activeCount})
        </button>
        <button
          onClick={() => setFilterStatus("inactive")}
          className={filterStatus === "inactive" ? "submit pbColor lColor1" : "submit"}
          style={{ padding: "6px 15px", fontSize: "13px" }}
        >
          Ended ({inactiveCount})
        </button>
      </div>

      {params.error && (
        <div
          style={{
            marginBottom: "12px",
            color: "#b91c1c",
            backgroundColor: "#fee2e2",
            border: "1px solid #fecaca",
            borderRadius: "8px",
            padding: "8px 10px",
          }}
        >
          {params.error}
        </div>
      )}

      <table className="table" data-pagination-mode="server">
        <thead>
          <tr className="th-row">
            <th className="round-top-left-corner" onClick={() => handleSortClick("user")}>User <SortIcon field="user" /></th>
            <th onClick={() => handleSortClick("loginTime")}>Login Time <SortIcon field="loginTime" /></th>
            <th onClick={() => handleSortClick("logoutTime")}>Logout Time <SortIcon field="logoutTime" /></th>
            <th>Duration</th>
            <th>IP Address</th>
            <th>User Agent</th>
            <th onClick={() => handleSortClick("status")}>Status <SortIcon field="status" /></th>
            <th className="round-top-right-corner">Actions</th>
          </tr>
        </thead>
        <tbody>
          {sortedData.map((row) => (
            <tr key={row.id} className="td-row">
              <td><strong>{resolveUserName(row)}</strong></td>
              <td style={{ fontSize: "12px" }}>{formatDateTime(row.loginTime)}</td>
              <td style={{ fontSize: "12px" }}>{formatDateTime(row.logoutTime || null)}</td>
              <td>{getDuration(row.loginTime, row.logoutTime)}</td>
              <td><code style={{ fontSize: "11px" }}>{row.ipAddress || "-"}</code></td>
              <td title={row.userAgent || undefined}>{truncateText(row.userAgent, 25)}</td>
              <td>
                <span className={row.isActive ? "is-active" : "is-deactive"} style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                  <FaCircle style={{ fontSize: "8px" }} />
                  {row.isActive ? "Active" : "Ended"}
                </span>
              </td>
              <td>
                <div className="actions-column">
                  {row.isActive && (
                    <span
                      className="action-button"
                      title="Force Logout"
                      style={{ color: "#ef4444", cursor: "pointer" }}
                      onClick={() => void params.onForceLogout(row)}
                    >
                      <FaSignOutAlt />
                    </span>
                  )}
                  <span
                    className="action-button"
                    title="Edit"
                    style={{ color: "#2563eb", cursor: "pointer" }}
                    onClick={() => params.onEdit(row)}
                  >
                    <HiOutlinePencilSquare />
                  </span>
                  <span
                    className="action-button"
                    title="Delete"
                    style={{ color: "#ef4444", cursor: "pointer" }}
                    onClick={() => void params.onDelete(row.id)}
                  >
                    <RiDeleteBin5Line />
                  </span>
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
  users: User[];
  editingSession: UserSession | null;
  onSave: (payload: SaveUserSessionDTO) => Promise<UserSession>;
}

function Form({ params, users, editingSession, onSave }: FormExtraProps) {
  const [formData, setFormData] = useState({
    userId: "",
    loginTime: "",
    logoutTime: "",
    ipAddress: "",
    userAgent: "",
    sessionToken: "",
    isActive: true,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editingSession) {
      setFormData({
        userId: String(editingSession.user.id),
        loginTime: toDateTimeLocal(editingSession.loginTime),
        logoutTime: toDateTimeLocal(editingSession.logoutTime || null),
        ipAddress: editingSession.ipAddress || "",
        userAgent: editingSession.userAgent || "",
        sessionToken: editingSession.sessionToken || "",
        isActive: !!editingSession.isActive,
      });
      setErrors({});
      return;
    }

    if (params.form) {
      setFormData({
        userId: "",
        loginTime: toDateTimeLocal(new Date().toISOString()),
        logoutTime: "",
        ipAddress: "",
        userAgent: "",
        sessionToken: "",
        isActive: true,
      });
      setErrors({});
    }
  }, [editingSession, params.form]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    const checked = type === "checkbox" ? (e.target as HTMLInputElement).checked : false;
    setFormData((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  };

  const validate = () => {
    const nextErrors: Record<string, string> = {};

    if (!formData.userId) nextErrors.userId = "User is required";
    if (!formData.loginTime) nextErrors.loginTime = "Login time is required";
    if (formData.ipAddress && formData.ipAddress.length > 100) nextErrors.ipAddress = "Maximum 100 characters";

    if (!formData.isActive && !formData.logoutTime) {
      nextErrors.logoutTime = "Logout time is required when session is ended";
    }

    if (formData.loginTime && formData.logoutTime) {
      const login = new Date(formData.loginTime).getTime();
      const logout = new Date(formData.logoutTime).getTime();
      if (logout < login) {
        nextErrors.logoutTime = "Logout time cannot be before login time";
      }
    }

    return nextErrors;
  };

  const handleSubmit = async () => {
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      const logoutTime = formData.isActive ? null : (formData.logoutTime ? toApiLocalDateTime(formData.logoutTime) : null);
      await onSave({
        id: editingSession?.id,
        user: { id: Number(formData.userId) },
        loginTime: toApiLocalDateTime(formData.loginTime),
        logoutTime,
        ipAddress: formData.ipAddress.trim() || undefined,
        userAgent: formData.userAgent.trim() || undefined,
        sessionToken: formData.sessionToken.trim() || undefined,
        isActive: formData.isActive,
      });
      params.setForm(false);
    } catch {
      setErrors({ submit: editingSession ? "Failed to update session" : "Failed to create session" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      style={
        params.form
          ? {
              ...showTransitionAnime,
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              width: "100vw",
              height: "100vh",
              zIndex: 1,
              backgroundColor: "rgba(0,0,0,0.5)",
            }
          : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }
      }
    >
      <form className="form" onSubmit={(e) => e.preventDefault()}>
        <h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>
          {editingSession ? "Edit Session" : "Create Session"}
        </h3>

        <div className="formRow">
          <label className="label">User *</label>
          <select name="userId" value={formData.userId} onChange={handleChange} className="select dbColor" disabled={isSubmitting}>
            <option value="">Select user</option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>{user.fullName || user.username}</option>
            ))}
          </select>
        </div>
        {errors.userId && <div style={{ width: "100%", display: "flex" }}><span className="error">{errors.userId}</span></div>}

        <div className="formRow">
          <label className="label">Login Time *</label>
          <input
            type="datetime-local"
            name="loginTime"
            value={formData.loginTime}
            onChange={handleChange}
            className="input dbColor"
            disabled={isSubmitting}
          />
        </div>
        {errors.loginTime && <div style={{ width: "100%", display: "flex" }}><span className="error">{errors.loginTime}</span></div>}

        <div className="formRow">
          <label className="label">Is Active</label>
          <input
            type="checkbox"
            name="isActive"
            checked={formData.isActive}
            onChange={handleChange}
            className="checkbox"
            disabled={isSubmitting}
          />
        </div>

        {!formData.isActive && (
          <>
            <div className="formRow">
              <label className="label">Logout Time *</label>
              <input
                type="datetime-local"
                name="logoutTime"
                value={formData.logoutTime}
                onChange={handleChange}
                className="input dbColor"
                disabled={isSubmitting}
              />
            </div>
            {errors.logoutTime && <div style={{ width: "100%", display: "flex" }}><span className="error">{errors.logoutTime}</span></div>}
          </>
        )}

        <div className="formRow">
          <label className="label">IP Address</label>
          <input
            name="ipAddress"
            value={formData.ipAddress}
            onChange={handleChange}
            className="input dbColor"
            placeholder="e.g., 192.168.1.10"
            maxLength={100}
            disabled={isSubmitting}
          />
        </div>
        {errors.ipAddress && <div style={{ width: "100%", display: "flex" }}><span className="error">{errors.ipAddress}</span></div>}

        <div className="formRow">
          <label className="label">User Agent</label>
          <textarea
            name="userAgent"
            rows={3}
            value={formData.userAgent}
            onChange={handleChange}
            className="input dbColor"
            placeholder="Browser/device information"
            disabled={isSubmitting}
          />
        </div>

        <div className="formRow">
          <label className="label">Session Token</label>
          <input
            name="sessionToken"
            value={formData.sessionToken}
            onChange={handleChange}
            className="input dbColor"
            placeholder="Unique token"
            disabled={isSubmitting}
          />
        </div>

        {errors.submit && <div style={{ width: "100%", display: "flex" }}><span className="error">{errors.submit}</span></div>}

        <div className="formRowSubmit">
          <button type="button" className="submit pbColor lColor1" onClick={() => void handleSubmit()} disabled={isSubmitting}>
            {isSubmitting ? (editingSession ? "Updating..." : "Creating...") : (editingSession ? "Update Session" : "Create Session")}
          </button>
          <button type="button" className="submit lColor1 cancel-button" onClick={() => params.setForm(false)} disabled={isSubmitting}>
            Cancel
          </button>
        </div>
      </form>
      <div onClick={() => params.setForm(false)}><Overlay /></div>
    </section>
  );
}

function Button({ params }: FormProps) {
  return <button onClick={() => params.setForm(true)} className="submit-btn"><FaPlus style={{ marginRight: "8px" }} />Create Session</button>;
}

function toDateTimeLocal(value?: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

function toApiLocalDateTime(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";

  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, pointerEvents: "auto", transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, pointerEvents: "none", transition: "all 0.3s ease-out" };
