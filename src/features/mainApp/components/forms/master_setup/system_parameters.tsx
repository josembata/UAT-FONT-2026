import { useState, useEffect } from "react";
import Overlay from "../overlay";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import "../table.css";
import { RiDeleteBin5Line } from "react-icons/ri";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { ImStatsBars } from "react-icons/im";
import useSystemParameters from "../../../hooks/master_setup/useSystemParameters";
import type { SystemParameter, CreateParameterDTO } from "../../../hooks/master_setup/useSystemParameters";

interface FormProps {
  params: { form: boolean; setForm: (arg: boolean) => void };
}

interface DataProps {
  params: {
    parameters: SystemParameter[];
    loading: boolean;
    error: string | null;
    setForm: (arg: boolean) => void;
    form: boolean;
    onDelete: (id: number) => Promise<void>;
    onRefresh: () => Promise<unknown>;
    onEdit: (parameter: SystemParameter) => void;
    onOpenCreate: () => void;
  };
}

export default function SystemParametersForm() {
  const { parameters, loading, error, fetchParameters, createParameter, updateParameter, deleteParameter } = useSystemParameters();
  const [form, setForm] = useState(false);
  const [editingParam, setEditingParam] = useState<SystemParameter | null>(null);

  useEffect(() => {
    fetchParameters();
  }, []);

  const handleDelete = async (id: number) => {
    if (window.confirm("Are you sure you want to delete this parameter?")) {
      try {
        await deleteParameter(id);
      } catch {
        alert("Failed to delete parameter");
      }
    }
  };

  const handleOpenCreate = () => {
    setEditingParam(null);
    setForm(true);
  };

  const handleEdit = (parameter: SystemParameter) => {
    setEditingParam(parameter);
    setForm(true);
  };

  return (
    <div style={{ position: "relative" }}>
      <Data params={{ parameters, loading, error, form, setForm, onDelete: handleDelete, onRefresh: fetchParameters, onEdit: handleEdit, onOpenCreate: handleOpenCreate }} />
      <Form
        params={{ form, setForm }}
        onSave={async (dto) => {
          if (editingParam?.id) {
            return updateParameter(editingParam.id, dto);
          }
          return createParameter(dto);
        }}
        editingParam={editingParam}
        setEditingParam={setEditingParam}
      />
    </div>
  );
}

// ===================== DATA =====================
function Data({ params }: DataProps) {
  const [sortField, setSortField] = useState<keyof SystemParameter>("parameterName");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [searchTerm, setSearchTerm] = useState("");

  const handleSortClick = (field: keyof SystemParameter) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const SortIcon = ({ field }: { field: keyof SystemParameter }) => {
    if (sortField !== field) return <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} />;
    return sortDirection === "asc"
      ? <FaArrowUpLong style={{ marginLeft: 5 }} />
      : <FaArrowDownLong style={{ marginLeft: 5 }} />;
  };

  const filteredData = params.parameters.filter(row => {
    return Object.entries(row).some(([, val]) => {
      if (val === null) return false;
      return val.toString().toLowerCase().includes(searchTerm.toLowerCase());
    });
  });

  const totalCount = params.parameters.length;
  const visibleCount = filteredData.length;

  const sortedData = [...filteredData].sort((a, b) => {
    const aValue = a[sortField];
    const bValue = b[sortField];
    
    if (typeof aValue === "string" && typeof bValue === "string") {
      return sortDirection === "asc" ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
    }
    if (typeof aValue === "number" && typeof bValue === "number") {
      return sortDirection === "asc" ? aValue - bValue : bValue - aValue;
    }
    return 0;
  });

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const truncateText = (text: string | null, maxLength: number = 40) => {
    if (!text) return "-";
    return text.length > maxLength ? text.substring(0, maxLength) + "..." : text;
  };

  return (
    <div className="table-container">
      {/* Header */}
      <div className="top-sub-container-left">
        <h2 className="heading">
          <span>System Parameters</span>
          <span className="gradient-line"></span>
          <span className="data-stats">
            <ImStatsBars style={{ fontSize: "15px" }} />
            <span>{visibleCount} of {totalCount} Parameters</span>
          </span>
        </h2>

        <div className="top-sub-container-right">
          <button type="button" onClick={params.onOpenCreate} className="submit-btn">
            New Parameter
          </button>

          <div className="table-search">
            <input
              type="text"
              placeholder="Search parameters..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <table className="table">
        <thead>
          <tr className="th-row">
            <th className="round-top-left-corner" onClick={() => handleSortClick("parameterCode")}>
              Code <SortIcon field="parameterCode" />
            </th>
            <th onClick={() => handleSortClick("parameterName")}>
              Name <SortIcon field="parameterName" />
            </th>
            <th onClick={() => handleSortClick("parameterValue")}>
              Value <SortIcon field="parameterValue" />
            </th>
            <th onClick={() => handleSortClick("description")}>
              Description <SortIcon field="description" />
            </th>
            <th onClick={() => handleSortClick("updatedAt")}>
              Updated At <SortIcon field="updatedAt" />
            </th>
            <th className="round-top-right-corner">Actions</th>
          </tr>
        </thead>

        <tbody>
          {sortedData.map((row) => (
            <tr key={row.id} className="td-row">
              <td><strong>{row.parameterCode}</strong></td>
              <td>{row.parameterName}</td>
              <td>
                <code style={{ 
                  background: '#f1f5f9', 
                  padding: '2px 8px', 
                  borderRadius: '4px',
                  fontSize: '12px'
                }}>
                  {truncateText(row.parameterValue, 30)}
                </code>
              </td>
              <td title={row.description || undefined}>{truncateText(row.description, 35)}</td>
              <td style={{ fontSize: '12px' }}>{row.updatedAt ? formatDateTime(row.updatedAt) : "-"}</td>
              <td>
                <div className="actions-column">
                  <span className="action-button" title="Delete" onClick={() => params.onDelete(row.id)} style={{ cursor: 'pointer' }}><RiDeleteBin5Line /></span>
                  <span className="action-button" title="Edit" onClick={() => params.onEdit(row)} style={{ cursor: 'pointer' }}><HiOutlinePencilSquare /></span>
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

// ===================== FORM =====================
interface FormExtendedProps extends FormProps {
  onSave: (data: CreateParameterDTO) => Promise<SystemParameter>;
  editingParam: SystemParameter | null;
  setEditingParam: (p: SystemParameter | null) => void;
}

function Form({ params, onSave, editingParam, setEditingParam }: FormExtendedProps) {
  const [formData, setFormData] = useState({
    parameterCode: editingParam?.parameterCode || "",
    parameterName: editingParam?.parameterName || "",
    parameterValue: editingParam?.parameterValue || "",
    description: editingParam?.description || "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editingParam) {
      setFormData({
        parameterCode: editingParam.parameterCode,
        parameterName: editingParam.parameterName,
        parameterValue: editingParam.parameterValue,
        description: editingParam.description || "",
      });
      return;
    }

    if (params.form) {
      setFormData({ parameterCode: "", parameterName: "", parameterValue: "", description: "" });
    }
  }, [editingParam, params.form]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const validate = () => {
    const newErrors: any = {};
    
    if (!formData.parameterCode.trim()) {
      newErrors.parameterCode = "Parameter code is required";
    } else if (formData.parameterCode.length < 3) {
      newErrors.parameterCode = "Must be at least 3 characters";
    } else if (formData.parameterCode.length > 100) {
      newErrors.parameterCode = "Maximum 100 characters";
    } else if (!/^[A-Z0-9_]+$/.test(formData.parameterCode)) {
      newErrors.parameterCode = "Only uppercase letters, numbers, and underscores";
    }
    
    if (!formData.parameterName.trim()) {
      newErrors.parameterName = "Parameter name is required";
    } else if (formData.parameterName.length > 150) {
      newErrors.parameterName = "Maximum 150 characters";
    }
    
    if (!formData.parameterValue.trim()) {
      newErrors.parameterValue = "Parameter value is required";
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
      const dto: CreateParameterDTO = {
        parameterCode: formData.parameterCode,
        parameterName: formData.parameterName,
        parameterValue: formData.parameterValue,
        description: formData.description || undefined,
      };
      await onSave(dto);
      setFormData({ parameterCode: "", parameterName: "", parameterValue: "", description: "" });
      setEditingParam(null);
      params.setForm(false);
    } catch {
      setErrors({ submit: "Failed to save parameter. Please try again." });
      return;
    } finally {
      setIsSubmitting(false);
    }
    setErrors({});
  };

  return (
    <section style={params.form ? { ...showTransitionAnime, display:"flex", justifyContent:"center", alignItems:"center", width:"100vw", height:"100vh", backgroundColor:"rgba(0,0,0,0.5)", zIndex:1 } : { ...hideTransitionAnime, height:"0px", overflow:"hidden", zIndex:-2 }}>
      <form className="form" onSubmit={(e)=>e.preventDefault()}>
        <h3 style={{ marginBottom: '20px', textAlign: 'center', color: '#333' }}>
          System Parameter
        </h3>

        <div className="formRow">
          <label className="label">Parameter Code *</label>
          <input 
            className="input dbColor" 
            name="parameterCode" 
            value={formData.parameterCode} 
            onChange={handleChange}
            placeholder="e.g., DEFAULT_CURRENCY"
            maxLength={100}
            style={{ textTransform: 'uppercase' }}
          />
        </div>
        <div style={{ width: "100%", display: 'flex' }}>
          {errors.parameterCode && <span className="error">{errors.parameterCode}</span>}
        </div>

        <div className="formRow">
          <label className="label">Parameter Name *</label>
          <input 
            className="input dbColor" 
            name="parameterName" 
            value={formData.parameterName} 
            onChange={handleChange}
            placeholder="e.g., Default Currency"
            maxLength={150}
          />
        </div>
        <div style={{ width: "100%", display: 'flex' }}>
          {errors.parameterName && <span className="error">{errors.parameterName}</span>}
        </div>

        <div className="formRow">
          <label className="label">Parameter Value *</label>
          <textarea 
            className="input dbColor" 
            rows={3} 
            name="parameterValue" 
            value={formData.parameterValue} 
            onChange={handleChange}
            placeholder="Enter the parameter value..."
          />
        </div>
        <div style={{ width: "100%", display: 'flex' }}>
          {errors.parameterValue && <span className="error">{errors.parameterValue}</span>}
        </div>

        <div className="formRow">
          <label className="label">Description</label>
          <textarea 
            className="input dbColor" 
            rows={3} 
            name="description" 
            value={formData.description} 
            onChange={handleChange}
            placeholder="Describe what this parameter controls..."
          />
        </div>

        <div className="formRowSubmit">
          {errors.submit && <div style={{ width: "100%", marginBottom: "10px" }}><span className="error">{errors.submit}</span></div>}
          <button type="button" className="submit pbColor lColor1" onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : (editingParam ? "Update Parameter" : "Save Parameter")}
          </button>
          <button type="button" className="submit lColor1 cancel-button" onClick={() => { setEditingParam(null); params.setForm(false); }} disabled={isSubmitting}>
            Cancel
          </button>
        </div>
      </form>

      <div onClick={() => { setEditingParam(null); params.setForm(false); }}><Overlay /></div>
    </section>
  );
}

const showTransitionAnime: React.CSSProperties = { position:"fixed", top:"0px", left:"0px", opacity:1, transition:"all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position:"fixed", top:"500px", left:"50px", opacity:0, transition:"all 0.3s ease-out" };