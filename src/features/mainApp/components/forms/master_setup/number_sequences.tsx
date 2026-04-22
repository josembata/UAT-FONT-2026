import { useEffect, useState } from "react";
import Overlay from "../overlay";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import { RiDeleteBin5Line } from "react-icons/ri";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { ImStatsBars } from "react-icons/im";
import "../table.css";
import useNumberSequences, {
  type NumberSequence,
  type SaveNumberSequenceDTO,
} from "../../../hooks/master_setup/useNumberSequences";
import ServerPaginationControls from "../../../shared/components/serverPaginationControls";
import type { PaginationState } from "../../../shared/utils/pagination";

interface FormProps {
  params: { form: boolean; setForm: (arg: boolean) => void };
}

interface DataProps {
  params: {
    rows: NumberSequence[];
    pagination: PaginationState;
    loading: boolean;
    form: boolean;
    setForm: (arg: boolean) => void;
    query: string;
    setQuery: (value: string) => void;
    onOpenCreate: () => void;
    onEdit: (row: NumberSequence) => void;
    onDelete: (id: number) => Promise<void>;
    onRefresh: () => Promise<unknown>;
    onPageChange: (page: number) => void;
    onPageSizeChange: (size: number) => void;
  };
}

export default function NumberSequencesForm() {
  const {
    sequences,
    pagination,
    loading,
    fetchNumberSequences,
    createNumberSequence,
    updateNumberSequence,
    deleteNumberSequence,
  } = useNumberSequences();

  const [form, setForm] = useState(false);
  const [editingSequence, setEditingSequence] = useState<NumberSequence | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    void fetchNumberSequences({ paged: true, page: 0, size: pagination.size, q: query });
  }, []);

  useEffect(() => {
    void fetchNumberSequences({ paged: true, page: 0, size: pagination.size, q: query });
  }, [query]);

  const handleOpenCreate = () => {
    setEditingSequence(null);
    setForm(true);
  };

  const handleEdit = (row: NumberSequence) => {
    setEditingSequence(row);
    setForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this sequence?")) return;
    await deleteNumberSequence(id);
  };

  const handleSave = async (data: SaveNumberSequenceDTO) => {
    if (editingSequence?.id) {
      return updateNumberSequence(editingSequence.id, data);
    }
    return createNumberSequence(data);
  };

  const handleClose = () => {
    setEditingSequence(null);
    setForm(false);
  };

  return (
    <div style={{ position: "relative" }}>
      <Data
        params={{
          rows: sequences,
          pagination,
          loading,
          form,
          setForm,
          query,
          setQuery,
          onOpenCreate: handleOpenCreate,
          onEdit: handleEdit,
          onDelete: handleDelete,
          onRefresh: () => fetchNumberSequences({ paged: true, page: pagination.page, size: pagination.size, q: query }),
          onPageChange: (page) => void fetchNumberSequences({ paged: true, page, size: pagination.size, q: query }),
          onPageSizeChange: (size) => void fetchNumberSequences({ paged: true, page: 0, size, q: query }),
        }}
      />
      <Form
        params={{ form, setForm: handleClose }}
        editingSequence={editingSequence}
        setEditingSequence={setEditingSequence}
        onSave={handleSave}
      />
    </div>
  );
}

function Data({ params }: DataProps) {
  const [sortField, setSortField] = useState<keyof NumberSequence>("sequenceName");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const handleSortClick = (field: keyof NumberSequence) => {
    if (sortField === field) setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const SortIcon = ({ field }: { field: keyof NumberSequence }) => {
    if (sortField !== field) return <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} />;
    return sortDirection === "asc" ? <FaArrowUpLong style={{ marginLeft: 5 }} /> : <FaArrowDownLong style={{ marginLeft: 5 }} />;
  };

  const filteredData = params.rows;

  const sortedData = [...filteredData].sort((a, b) => {
    const aVal = a[sortField];
    const bVal = b[sortField];
    if (typeof aVal === "string" && typeof bVal === "string") {
      return sortDirection === "asc" ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
    }
    if (typeof aVal === "number" && typeof bVal === "number") {
      return sortDirection === "asc" ? aVal - bVal : bVal - aVal;
    }
    return 0;
  });

  const totalCount = params.pagination.totalElements;
  const visibleCount = filteredData.length;

  const generatePreview = (row: NumberSequence) => {
    const paddedNumber = row.currentValue.toString().padStart(row.padLength, "0");
    return `${row.prefix || ""}${paddedNumber}${row.suffix || ""}`;
  };

  const formatDate = (dateString: string) => {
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
          <span>Number Sequences</span>
          <span className="gradient-line"></span>
          <span className="data-stats">
            <ImStatsBars style={{ fontSize: 15 }} />
            <span>{visibleCount} on this page of {totalCount} Sequences</span>
          </span>
        </h2>
        <div className="top-sub-container-right">
          <button onClick={params.onOpenCreate} className="submit-btn" type="button">
            Create Sequence
          </button>
          <button
            className="submit-btn"
            onClick={() => void params.onRefresh()}
            style={{ marginLeft: "10px", backgroundColor: "#64748b" }}
            disabled={params.loading}
            type="button"
          >
            {params.loading ? "Refreshing..." : "Refresh"}
          </button>
          <div className="table-search">
            <input type="text" placeholder="Search sequences..." value={params.query} onChange={(e) => params.setQuery(e.target.value)} />
          </div>
        </div>
      </div>

      <table className="table" data-pagination-mode="server">
        <thead>
          <tr className="th-row">
            <th className="round-top-left-corner" onClick={() => handleSortClick("sequenceCode")}>Code <SortIcon field="sequenceCode" /></th>
            <th onClick={() => handleSortClick("sequenceName")}>Name <SortIcon field="sequenceName" /></th>
            <th>Preview</th>
            <th onClick={() => handleSortClick("currentValue")}>Current <SortIcon field="currentValue" /></th>
            <th onClick={() => handleSortClick("incrementBy")}>Increment <SortIcon field="incrementBy" /></th>
            <th onClick={() => handleSortClick("padLength")}>Pad <SortIcon field="padLength" /></th>
            <th onClick={() => handleSortClick("updatedAt")}>Last Updated <SortIcon field="updatedAt" /></th>
            <th className="round-top-right-corner">Actions</th>
          </tr>
        </thead>
        <tbody>
          {sortedData.map((row) => (
            <tr key={row.id} className="td-row">
              <td><strong>{row.sequenceCode}</strong></td>
              <td>{row.sequenceName}</td>
              <td>
                <code
                  style={{
                    background: "#f1f5f9",
                    padding: "2px 8px",
                    borderRadius: "4px",
                    fontSize: "12px",
                    fontFamily: "monospace",
                  }}
                >
                  {generatePreview(row)}
                </code>
              </td>
              <td>{row.currentValue.toLocaleString()}</td>
              <td>{row.incrementBy}</td>
              <td>{row.padLength}</td>
              <td style={{ fontSize: "12px" }}>{formatDate(row.updatedAt)}</td>
              <td>
                <div className="actions-column">
                  <span className="action-button" title="Delete" onClick={() => void params.onDelete(row.id)} style={{ cursor: "pointer" }}><RiDeleteBin5Line /></span>
                  <span className="action-button" title="Edit" onClick={() => params.onEdit(row)} style={{ cursor: "pointer" }}><HiOutlinePencilSquare /></span>
                </div>
              </td>
            </tr>
          ))}
          {sortedData.length === 0 && <tr><td colSpan={8} className="no-results">No results found</td></tr>}
        </tbody>
      </table>
      <ServerPaginationControls pagination={params.pagination} disabled={params.loading} onPageChange={params.onPageChange} onPageSizeChange={params.onPageSizeChange} />
    </div>
  );
}

interface FormExtendedProps extends FormProps {
  editingSequence: NumberSequence | null;
  setEditingSequence: (row: NumberSequence | null) => void;
  onSave: (data: SaveNumberSequenceDTO) => Promise<NumberSequence>;
}

function Form({ params, editingSequence, setEditingSequence, onSave }: FormExtendedProps) {
  const [formData, setFormData] = useState({
    sequenceCode: "",
    sequenceName: "",
    prefix: "",
    suffix: "",
    currentValue: "0",
    incrementBy: "1",
    padLength: "5",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editingSequence) {
      setFormData({
        sequenceCode: editingSequence.sequenceCode,
        sequenceName: editingSequence.sequenceName,
        prefix: editingSequence.prefix || "",
        suffix: editingSequence.suffix || "",
        currentValue: String(editingSequence.currentValue),
        incrementBy: String(editingSequence.incrementBy),
        padLength: String(editingSequence.padLength),
      });
      return;
    }

    if (params.form) {
      setFormData({
        sequenceCode: "",
        sequenceName: "",
        prefix: "",
        suffix: "",
        currentValue: "0",
        incrementBy: "1",
        padLength: "5",
      });
    }
  }, [editingSequence, params.form]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const validate = () => {
    const nextErrors: Record<string, string> = {};

    if (!formData.sequenceCode.trim()) {
      nextErrors.sequenceCode = "Sequence code is required";
    } else if (formData.sequenceCode.length > 50) {
      nextErrors.sequenceCode = "Maximum 50 characters";
    }

    if (!formData.sequenceName.trim()) {
      nextErrors.sequenceName = "Sequence name is required";
    } else if (formData.sequenceName.length > 150) {
      nextErrors.sequenceName = "Maximum 150 characters";
    }

    if (formData.prefix.length > 20) {
      nextErrors.prefix = "Maximum 20 characters";
    }

    if (formData.suffix.length > 20) {
      nextErrors.suffix = "Maximum 20 characters";
    }

    const currentValue = parseInt(formData.currentValue, 10);
    if (Number.isNaN(currentValue) || currentValue < 0) {
      nextErrors.currentValue = "Must be 0 or greater";
    }

    const incrementBy = parseInt(formData.incrementBy, 10);
    if (Number.isNaN(incrementBy) || incrementBy <= 0) {
      nextErrors.incrementBy = "Must be greater than 0";
    }

    const padLength = parseInt(formData.padLength, 10);
    if (Number.isNaN(padLength) || padLength < 1 || padLength > 20) {
      nextErrors.padLength = "Must be between 1 and 20";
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
      await onSave({
        sequenceCode: formData.sequenceCode,
        sequenceName: formData.sequenceName,
        prefix: formData.prefix || undefined,
        suffix: formData.suffix || undefined,
        currentValue: parseInt(formData.currentValue, 10),
        incrementBy: parseInt(formData.incrementBy, 10),
        padLength: parseInt(formData.padLength, 10),
      });

      setErrors({});
      setEditingSequence(null);
      params.setForm(false);
    } catch {
      setErrors({ submit: editingSequence ? "Failed to update sequence. Please try again." : "Failed to create sequence. Please try again." });
    } finally {
      setIsSubmitting(false);
    }
  };

  const generatePreview = () => {
    const currentValue = parseInt(formData.currentValue, 10) || 0;
    const padLength = parseInt(formData.padLength, 10) || 5;
    const paddedNumber = currentValue.toString().padStart(padLength, "0");
    return `${formData.prefix}${paddedNumber}${formData.suffix}`;
  };

  return (
    <section style={params.form ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", width: "100vw", height: "100vh", backgroundColor: "rgba(0,0,0,0.5)", zIndex: 1 } : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }}>
      <form className="form" onSubmit={(e) => e.preventDefault()}>
        <h3 style={{ marginBottom: "20px", textAlign: "center", color: "#333" }}>
          {editingSequence ? "Edit Number Sequence" : "Create Number Sequence"}
        </h3>

        <div className="formRow">
          <label className="label">Sequence Code *</label>
          <input
            className="input dbColor"
            name="sequenceCode"
            value={formData.sequenceCode}
            onChange={handleChange}
            placeholder="e.g., INV"
            maxLength={50}
            style={{ textTransform: "uppercase" }}
            disabled={isSubmitting}
          />
        </div>
        <div style={{ width: "100%", display: "flex" }}>
          {errors.sequenceCode && <span className="error">{errors.sequenceCode}</span>}
        </div>

        <div className="formRow">
          <label className="label">Sequence Name *</label>
          <input
            className="input dbColor"
            name="sequenceName"
            value={formData.sequenceName}
            onChange={handleChange}
            placeholder="e.g., Invoice Number"
            maxLength={150}
            disabled={isSubmitting}
          />
        </div>
        <div style={{ width: "100%", display: "flex" }}>
          {errors.sequenceName && <span className="error">{errors.sequenceName}</span>}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
          <div>
            <div className="formRow">
              <label className="label">Prefix</label>
              <input className="input dbColor" name="prefix" value={formData.prefix} onChange={handleChange} placeholder="e.g., INV-" maxLength={20} disabled={isSubmitting} />
            </div>
            <div style={{ width: "100%", display: "flex" }}>
              {errors.prefix && <span className="error">{errors.prefix}</span>}
            </div>
          </div>
          <div>
            <div className="formRow">
              <label className="label">Suffix</label>
              <input className="input dbColor" name="suffix" value={formData.suffix} onChange={handleChange} placeholder="e.g., -24" maxLength={20} disabled={isSubmitting} />
            </div>
            <div style={{ width: "100%", display: "flex" }}>
              {errors.suffix && <span className="error">{errors.suffix}</span>}
            </div>
          </div>
        </div>

        <div className="formRow">
          <label className="label">Current Value</label>
          <input className="input dbColor" type="number" name="currentValue" value={formData.currentValue} onChange={handleChange} min="0" disabled={isSubmitting} />
        </div>
        <div style={{ width: "100%", display: "flex" }}>
          {errors.currentValue && <span className="error">{errors.currentValue}</span>}
        </div>

        <div className="formRow">
          <label className="label">Increment By</label>
          <input className="input dbColor" type="number" name="incrementBy" value={formData.incrementBy} onChange={handleChange} min="1" disabled={isSubmitting} />
        </div>
        <div style={{ width: "100%", display: "flex" }}>
          {errors.incrementBy && <span className="error">{errors.incrementBy}</span>}
        </div>

        <div className="formRow">
          <label className="label">Pad Length</label>
          <select className="select dbColor" name="padLength" value={formData.padLength} onChange={handleChange} disabled={isSubmitting}>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </div>
        <div style={{ width: "100%", display: "flex" }}>
          {errors.padLength && <span className="error">{errors.padLength}</span>}
        </div>

        <div style={{ backgroundColor: "#f8fafc", padding: "15px", borderRadius: "8px", marginTop: "10px", textAlign: "center" }}>
          <small style={{ color: "#64748b" }}>Next Number Preview:</small>
          <div style={{ fontSize: "20px", fontWeight: "bold", marginTop: "5px", fontFamily: "monospace" }}>
            {generatePreview() || "-"}
          </div>
        </div>

        {errors.submit && (
          <div style={{ width: "100%", marginTop: "10px" }}>
            <span className="error">{errors.submit}</span>
          </div>
        )}

        <div className="formRowSubmit">
          <button type="button" className="submit pbColor lColor1" onClick={() => void handleSubmit()} disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : editingSequence ? "Update Sequence" : "Create Sequence"}
          </button>
          <button type="button" className="submit lColor1 cancel-button" onClick={() => { setEditingSequence(null); params.setForm(false); }} disabled={isSubmitting}>Cancel</button>
        </div>
      </form>
      <div onClick={() => { setEditingSequence(null); params.setForm(false); }}><Overlay /></div>
    </section>
  );
}

const showTransitionAnime: React.CSSProperties = { position: "fixed", top: "0px", left: "0px", opacity: 1, pointerEvents: "auto", transition: "all 0.3s ease-out" };
const hideTransitionAnime: React.CSSProperties = { position: "fixed", top: "500px", left: "50px", opacity: 0, pointerEvents: "none", transition: "all 0.3s ease-out" };
