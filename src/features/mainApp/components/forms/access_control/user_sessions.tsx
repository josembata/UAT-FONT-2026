import { useEffect, useMemo, useState } from "react";
import { ImStatsBars } from "react-icons/im";
import { FaCircle, FaSignOutAlt } from "react-icons/fa";
import useUsers, { type User } from "../../../hooks/access_control/useUsers";
import useUserSessions, { type SaveUserSessionDTO, type UserSession } from "../../../hooks/access_control/useUserSessions";
import type { PaginationState } from "../../../shared/utils/pagination";
import { CreateButton } from "../shared/CreateButton";
import { Badge, DataTable, Pagination, type Column } from "../DataTable";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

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

  const formRoute = useRouteDrivenForm();
  const [editingSession, setEditingSession] = useState<UserSession | null>(null);

  useEffect(() => {
    void Promise.allSettled([
      fetchUserSessions({ paged: true, page: 0, size: pagination.size }),
      fetchUsers(),
    ]);
  }, []);
  useEffect(() => {
    if (!formRoute.editId) return;
    const matchedSession = sessions.find((item) => String(item.id) === formRoute.editId);
    if (matchedSession) setEditingSession(matchedSession);
  }, [formRoute.editId, sessions]);

  const usersById = useMemo(() => {
    const map = new Map<number, User>();
    users.forEach((user) => map.set(user.id, user));
    return map;
  }, [users]);

  const handleOpenCreate = () => {
    setEditingSession(null);
    formRoute.openCreate();
  };

  const handleEdit = (item: UserSession) => {
    setEditingSession(item);
    formRoute.openEdit(item.id);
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
    formRoute.close();
    setEditingSession(null);
    return saved;
  };

  const handleClose = () => {
    formRoute.close();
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
          form: formRoute.isOpen,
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
        params={{ form: formRoute.isOpen, setForm: handleClose }}
        users={users}
        editingSession={editingSession}
        onSave={handleSave}
      />
    </div>
  );
}

function Data({ params }: DataProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "inactive">("all");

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

  const normalizedRows = filteredData.map((row) => ({
    ...row,
    userNameLabel: resolveUserName(row),
    durationLabel: getDuration(row.loginTime, row.logoutTime),
    statusLabel: row.isActive ? "Active" : "Ended",
  }));

  const columns: Column<(typeof normalizedRows)[number]>[] = [
    { key: "userNameLabel", label: "User", sortable: true, width: "220px", render: (value) => <span style={{ fontWeight: 600, color: "var(--inv-ink-900)" }}>{value}</span> },
    { key: "loginTime", label: "Login Time", sortable: true, width: "160px", render: (value) => <span style={{ fontSize: 12, color: "var(--inv-ink-500)" }}>{formatDateTime(value)}</span> },
    { key: "logoutTime", label: "Logout Time", sortable: true, width: "160px", render: (value) => <span style={{ fontSize: 12, color: "var(--inv-ink-500)" }}>{formatDateTime(value)}</span> },
    { key: "durationLabel", label: "Duration", sortable: true, width: "150px" },
    { key: "ipAddress", label: "IP Address", width: "140px", render: (value) => value ? <code style={{ fontSize: 11 }}>{value}</code> : "—" },
    { key: "userAgent", label: "User Agent", render: (value) => truncateText(value, 28) },
    {
      key: "statusLabel",
      label: "Status",
      sortable: true,
      width: "130px",
      render: (_, row) => row.isActive
        ? <Badge variant="success"><span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><FaCircle style={{ fontSize: 8 }} />Active</span></Badge>
        : <Badge variant="default"><span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><FaCircle style={{ fontSize: 8 }} />Ended</span></Badge>,
    },
    {
      key: "id",
      label: "Control",
      width: "110px",
      render: (_, row) => row.isActive ? (
        <button
          type="button"
          className="inv-action-btn inv-action-btn-danger"
          style={{ height: 30, padding: "0 10px", fontSize: 11 }}
          onClick={() => void params.onForceLogout(row)}
        >
          <FaSignOutAlt />
          <span>Logout</span>
        </button>
      ) : "—",
    },
  ];

  const totalPages = Math.ceil(params.pagination.totalElements / params.pagination.size);

  return (
    <div className="inv-table-wrap inv-route-form-hidden">
      <div className="inv-toolbar">
        <div className="inv-toolbar-left">
          <div className="inv-toolbar-title">User Sessions</div>
          <div className="inv-toolbar-sub">Access Control</div>
        </div>
        <div className="inv-toolbar-right">
          <div className="inv-stats-pill">
            <ImStatsBars style={{ width: 13, height: 13 }} />
            <span>{visibleCount} / {totalCount}</span>
          </div>
          <div className="inv-search-wrap">
            <input
              className="inv-search"
              type="text"
              placeholder="Search sessions..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button
            type="button"
            className="inv-action-btn inv-action-btn-secondary"
            onClick={() => void params.onRefresh()}
            disabled={params.loading}
          >
            <span>{params.loading ? "Refreshing..." : "Refresh"}</span>
          </button>
          <Button params={{ form: params.form, setForm: params.setForm }} />
        </div>
      </div>

      <div style={{ display: "flex", gap: "10px", marginBottom: "15px", padding: "0 18px", flexWrap: "wrap" }}>
        <button
          type="button"
          onClick={() => setFilterStatus("all")}
          className="inv-action-btn inv-action-btn-primary"
          style={{ opacity: filterStatus === "all" ? 1 : 0.75 }}
        >
          All ({totalCount})
        </button>
        <button
          type="button"
          onClick={() => setFilterStatus("active")}
          className="inv-action-btn inv-action-btn-success"
          style={{ opacity: filterStatus === "active" ? 1 : 0.75 }}
        >
          Active ({activeCount})
        </button>
        <button
          type="button"
          onClick={() => setFilterStatus("inactive")}
          className="inv-action-btn inv-action-btn-danger"
          style={{ opacity: filterStatus === "inactive" ? 1 : 0.75 }}
        >
          Ended ({inactiveCount})
        </button>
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
        serialNumberStart={params.pagination.page * params.pagination.size + 1}
        loading={params.loading}
        onEdit={params.onEdit}
        onDelete={(row) => params.onDelete(row.id)}
        emptyMessage="No sessions found"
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

  if (!params.form) return null;
  return (
    <div className="inv-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) params.setForm(false); }}>
      <div className="inv-modal" onClick={(e) => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div>
              <div className="inv-modal-title">{editingSession ? "Edit Session" : "New Session"}</div>
              <div className="inv-modal-subtitle">Capture and control authenticated session activity.</div>
            </div>
          </div>
          <button className="inv-modal-close" onClick={() => params.setForm(false)}>×</button>
        </div>
        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title"><span className="inv-form-section-title-text">Session Details</span><div className="inv-form-section-line" /></div>
            <div className="inv-form-grid">
              <div className="inv-field">
                <label className="inv-label inv-label-req">User</label>
                <select name="userId" value={formData.userId} onChange={handleChange} className={`inv-select${errors.userId ? " inv-input-error" : ""}`} disabled={isSubmitting}>
                  <option value="">Select user</option>
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>{user.fullName || user.username}</option>
                  ))}
                </select>
                {errors.userId && <span className="inv-error-msg">{errors.userId}</span>}
              </div>
              <div className="inv-field">
                <label className="inv-label inv-label-req">Login Time</label>
                <input type="datetime-local" name="loginTime" value={formData.loginTime} onChange={handleChange} className={`inv-input${errors.loginTime ? " inv-input-error" : ""}`} disabled={isSubmitting} />
                {errors.loginTime && <span className="inv-error-msg">{errors.loginTime}</span>}
              </div>
              {!formData.isActive && (
                <div className="inv-field">
                  <label className="inv-label inv-label-req">Logout Time</label>
                  <input type="datetime-local" name="logoutTime" value={formData.logoutTime} onChange={handleChange} className={`inv-input${errors.logoutTime ? " inv-input-error" : ""}`} disabled={isSubmitting} />
                  {errors.logoutTime && <span className="inv-error-msg">{errors.logoutTime}</span>}
                </div>
              )}
              <div className="inv-field">
                <label className="inv-label">IP Address</label>
                <input name="ipAddress" value={formData.ipAddress} onChange={handleChange} className={`inv-input${errors.ipAddress ? " inv-input-error" : ""}`} placeholder="e.g., 192.168.1.10" maxLength={100} disabled={isSubmitting} />
                {errors.ipAddress && <span className="inv-error-msg">{errors.ipAddress}</span>}
              </div>
              <div className="inv-field inv-form-col-span-2">
                <label className="inv-label">User Agent</label>
                <textarea name="userAgent" rows={3} value={formData.userAgent} onChange={handleChange} className="inv-textarea" placeholder="Browser and device fingerprint" disabled={isSubmitting} />
              </div>
              <div className="inv-field inv-form-col-span-2">
                <label className="inv-label">Session Token</label>
                <input name="sessionToken" value={formData.sessionToken} onChange={handleChange} className="inv-input" placeholder="Unique session token" disabled={isSubmitting} />
              </div>
              <div className="inv-checkbox-group">
                <label className="inv-checkbox-label"><input type="checkbox" name="isActive" checked={formData.isActive} onChange={handleChange} disabled={isSubmitting} />Session currently active</label>
              </div>
            </div>
          </div>
          {errors.submit && <div className="inv-submit-error">{errors.submit}</div>}
        </div>
        <div className="inv-modal-footer">
          <button type="button" className="inv-btn-cancel" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
          <button type="button" className="inv-btn-submit" onClick={() => void handleSubmit()} disabled={isSubmitting}>
            <span className="inv-btn-submit-accent">+</span>
            {isSubmitting ? (editingSession ? "Updating..." : "Creating...") : (editingSession ? "Update Session" : "Create Session")}
          </button>
        </div>
      </div>
    </div>
  );
}

function Button({ params }: FormProps) {
  return <CreateButton onClick={() => params.setForm(true)}>New Session</CreateButton>;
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
