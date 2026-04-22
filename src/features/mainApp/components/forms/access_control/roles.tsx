import { useState, useEffect } from "react";
import Overlay from "../overlay";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import { RiDeleteBin5Line } from "react-icons/ri";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { ImStatsBars } from "react-icons/im";
import "../table.css";
import useRoles from "../../../hooks/access_control/useRoles";
import type { Role, CreateRoleDTO } from "../../../hooks/access_control/useRoles";
import { api } from "../../../../../config/api";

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
  const [form, setForm] = useState<boolean>(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [filterStatus, setFilterStatus] = useState("all");

  useEffect(() => {
    fetchRoles();
  }, []);

  const handleDelete = async (id: number) => {
    if (window.confirm("Are you sure you want to delete this role?")) {
      await deleteRole(id);
    }
  };

  const handleEdit = (item: Role) => {
    setEditingRole(item);
    setForm(true);
  };

  const handleOpenCreate = () => {
    setEditingRole(null);
    setForm(true);
  };

  const handleCloseForm = () => {
    setEditingRole(null);
    setForm(false);
  };

  return (
    <div style={{ position: "relative" }}>
      <Data params={{ roles, loading, error, form, setForm: handleOpenCreate, filterStatus, setFilterStatus, onEdit: handleEdit, onDelete: handleDelete, onRefresh: fetchRoles }} />
      <Form params={{ form, setForm: handleCloseForm }} editingRole={editingRole} onCreate={createRole} onUpdate={updateRole} />
    </div>
  );
}

function Data({ params }: DataProps) {
  const [sortField, setSortField] = useState<keyof Role>("roleName");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [searchTerm, setSearchTerm] = useState("");

  const handleSortClick = (field: keyof Role) => {
    if (sortField === field) setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const SortIcon = ({ field }: { field: keyof Role }) => {
    if (sortField !== field) return <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} />;
    return sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;
  };

  const filteredData = params.roles.filter((row) => {
    const matchesSearch = Object.values(row).some((value) => value?.toString().toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesFilter = params.filterStatus === "all" ? true : params.filterStatus === "active" ? row.isActive : !row.isActive;
    return matchesSearch && matchesFilter;
  });

  const sortedData = [...filteredData].sort((a, b) => {
    const aValue = a[sortField];
    const bValue = b[sortField];

    if (typeof aValue === "string" && typeof bValue === "string") {
      return sortDirection === "asc" ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
    }
    if (typeof aValue === "boolean" && typeof bValue === "boolean") {
      return sortDirection === "asc" ? Number(aValue) - Number(bValue) : Number(bValue) - Number(aValue);
    }
    return 0;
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

  return (
    <div className="table-container">
      <div className="top-sub-container-left">
        <h2 className="heading">
          <span>Roles</span>
          <span className="gradient-line"></span>
          <span className="data-stats">
            <ImStatsBars style={{ fontSize: "15px" }} />
            <span>{visibleCount} of {totalCount} Roles</span>
          </span>
        </h2>

        <div className="top-sub-container-right">
          <Button params={{ form: params.form, setForm: params.setForm }} />
          <button className="submit-btn" onClick={params.onRefresh} style={{ marginLeft: "10px", backgroundColor: "#64748b" }}>
            Refresh
          </button>
          <div className="table-search">
            <input type="text" placeholder="Search roles..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </div>
        </div>
      </div>
      <div style={{ display: "flex", gap: "10px", marginBottom: "15px", padding: "0 5px" }}>
        <button onClick={() => params.setFilterStatus("all")} className={params.filterStatus === "all" ? "submit pbColor lColor1" : "submit"} style={{ padding: "6px 15px", fontSize: "13px" }}>
          All ({totalCount})
        </button>
        <button onClick={() => params.setFilterStatus("active")} className={params.filterStatus === "active" ? "submit pbColor lColor1" : "submit"} style={{ padding: "6px 15px", fontSize: "13px" }}>
          Active ({activeCount})
        </button>
        <button onClick={() => params.setFilterStatus("inactive")} className={params.filterStatus === "inactive" ? "submit pbColor lColor1" : "submit"} style={{ padding: "6px 15px", fontSize: "13px" }}>
          Inactive ({inactiveCount})
        </button>
      </div>

      <table className="table">
        <thead>
          <tr className="th-row">
            <th className="round-top-left-corner" onClick={() => handleSortClick("roleCode")}>Code <SortIcon field="roleCode" /></th>
            <th onClick={() => handleSortClick("roleName")}>Name <SortIcon field="roleName" /></th>
            <th onClick={() => handleSortClick("description")}>Description <SortIcon field="description" /></th>
            <th onClick={() => handleSortClick("isActive")}>Status <SortIcon field="isActive" /></th>
            <th onClick={() => handleSortClick("updatedAt")}>Last Updated <SortIcon field="updatedAt" /></th>
            <th className="round-top-right-corner">Actions</th>
          </tr>
        </thead>
        <tbody>
          {sortedData.map((row) => (
            <tr key={row.id} className="td-row">
              <td><strong>{row.roleCode}</strong></td>
              <td>{row.roleName}</td>
              <td title={row.description || undefined}>{row.description ? (row.description.length > 40 ? row.description.substring(0, 40) + "..." : row.description) : "-"}</td>
              <td>
                <span className={row.isActive ? "is-active" : "is-deactive"}>{row.isActive ? "Active" : "Inactive"}</span>
              </td>
              <td style={{ fontSize: "12px" }}>{formatDate(row.updatedAt)}</td>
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
              <td colSpan={6} className="no-results">No results found</td>
            </tr>
          )}
        </tbody>
      </table>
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

  return (
    <section
      style={
        params.form
          ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" }
          : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }
      }
    >
      <form className="form" onSubmit={(e) => e.preventDefault()}>
        <h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>{editingRole ? "Edit Role" : "Create New Role"}</h3>

        <div className="formRow">
          <label className="label">Role Code *</label>
          <div style={{ display: "flex", gap: "8px", width: "100%" }}>
            <input name="roleCode" value={formData.roleCode} onChange={handleChange} className="input dbColor" placeholder="e.g., ADMIN" maxLength={50} style={{ textTransform: "uppercase" }} disabled={isSubmitting || isGeneratingCode} />
            <button type="button" className="submit pbColor lColor1" onClick={() => void handleGenerateRoleCode()} disabled={isSubmitting || isGeneratingCode} style={{ minWidth: "140px" }}>
              {isGeneratingCode ? "Generating..." : "Generate Code"}
            </button>
          </div>
        </div>
        <div style={{ width: "100%", display: "flex" }}>
          {errors.roleCode && <span className="error">{errors.roleCode}</span>}
        </div>

        <div className="formRow">
          <label className="label">Role Name *</label>
          <input name="roleName" value={formData.roleName} onChange={handleChange} className="input dbColor" placeholder="e.g., Administrator" maxLength={100} disabled={isSubmitting} />
        </div>
        <div style={{ width: "100%", display: "flex" }}>
          {errors.roleName && <span className="error">{errors.roleName}</span>}
        </div>

        <div className="formRow">
          <label className="label">Description</label>
          <textarea name="description" value={formData.description} onChange={handleChange} className="input dbColor" placeholder="Describe the role's responsibilities..." rows={4} disabled={isSubmitting} />
        </div>

        <div className="formRow">
          <label className="label">Is Active</label>
          <input name="isActive" type="checkbox" checked={formData.isActive} onChange={handleChange} className="checkbox" disabled={isSubmitting} />
        </div>

        {errors.submit && <div style={{ width: "100%", display: "flex" }}><span className="error">{errors.submit}</span></div>}

        <div className="formRowSubmit">
          <button type="button" className="submit pbColor lColor1" onClick={handleSubmit} disabled={isSubmitting}>{isSubmitting ? (editingRole ? "Updating..." : "Creating...") : (editingRole ? "Update Role" : "Create Role")}</button>
          <button type="button" className="submit lColor1 cancel-button" onClick={() => params.setForm(false)} disabled={isSubmitting}>Cancel</button>
        </div>
      </form>
      <div onClick={() => params.setForm(false)}><Overlay /></div>
    </section>
  );
}

function Button({ params }: FormProps) {
  return (
    <button onClick={() => params.setForm(true)} className="submit-btn">
      Create Role
    </button>
  );
}

const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, transition: "all 0.3s ease-out" };
