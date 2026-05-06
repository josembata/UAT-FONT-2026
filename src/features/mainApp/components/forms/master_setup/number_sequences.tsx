import { useEffect, useState } from "react";
import { ImStatsBars } from "react-icons/im";
import useNumberSequences, {
  type NumberSequence,
  type SaveNumberSequenceDTO,
} from "../../../hooks/master_setup/useNumberSequences";
import type { PaginationState } from "../../../shared/utils/pagination";
import { DataTable, Pagination, type Column } from "../DataTable";
import { CreateButton } from "../shared/CreateButton";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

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

  const formRoute = useRouteDrivenForm();
  const [editingSequence, setEditingSequence] = useState<NumberSequence | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    void fetchNumberSequences({ paged: true, page: 0, size: pagination.size, q: query });
  }, []);

  useEffect(() => {
    void fetchNumberSequences({ paged: true, page: 0, size: pagination.size, q: query });
  }, [query]);

  useEffect(() => {
    if (!formRoute.editId) return;
    const matched = sequences.find((item) => String(item.id) === formRoute.editId);
    if (matched) setEditingSequence(matched);
  }, [formRoute.editId, sequences]);

  const handleOpenCreate = () => {
    setEditingSequence(null);
    formRoute.openCreate();
  };

  const handleEdit = (row: NumberSequence) => {
    setEditingSequence(row);
    formRoute.openEdit(row.id);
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
    formRoute.close();
  };

  return (
    <div style={{ position: "relative" }}>
      <Data
        params={{
          rows: sequences,
          pagination,
          loading,
          form: formRoute.isOpen,
          setForm: formRoute.setOpen,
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
        params={{ form: formRoute.isOpen, setForm: handleClose }}
        editingSequence={editingSequence}
        setEditingSequence={setEditingSequence}
        onSave={handleSave}
      />
    </div>
  );
}

function Data({ params }: DataProps) {
  const filteredData = params.rows;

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

  const columns: Column<NumberSequence>[] = [
    {
      key: "sequenceCode",
      label: "Code",
      sortable: true,
      width: "130px",
      render: (value) => <span style={{ fontFamily: "var(--inv-font-display)", fontWeight: 700, fontSize: 12, color: "var(--inv-ink-700)", letterSpacing: "0.04em" }}>{value}</span>,
    },
    {
      key: "sequenceName",
      label: "Sequence",
      sortable: true,
      width: "220px",
      render: (value) => <span style={{ fontWeight: 600, color: "var(--inv-ink-900)" }}>{value}</span>,
    },
    {
      key: "id",
      label: "Preview",
      render: (_, row) => (
        <span style={{ background: "#f1f5f9", padding: "2px 8px", borderRadius: 6, fontSize: 12, fontFamily: "monospace", color: "var(--inv-ink-700)" }}>
          {generatePreview(row)}
        </span>
      ),
    },
    { key: "currentValue", label: "Current", sortable: true, align: "right", width: "130px", render: (value) => Number(value).toLocaleString() },
    { key: "incrementBy", label: "Increment", sortable: true, align: "center", width: "110px" },
    { key: "padLength", label: "Pad", sortable: true, align: "center", width: "90px" },
    { key: "updatedAt", label: "Last Updated", sortable: true, width: "150px", render: (value) => <span style={{ fontSize: 12, color: "var(--inv-ink-500)" }}>{formatDate(value)}</span> },
  ];

  const totalPages = Math.ceil(params.pagination.totalElements / params.pagination.size);

  return (
    <div className="inv-table-wrap inv-route-form-hidden">
      <div className="inv-toolbar">
        <div className="inv-toolbar-left">
          <div className="inv-toolbar-title">Number Sequences</div>
          <div className="inv-toolbar-sub">Master Setup</div>
        </div>
        <div className="inv-toolbar-right">
          <div className="inv-stats-pill">
            <ImStatsBars style={{ width: 13, height: 13 }} />
            <span>{visibleCount} / {totalCount}</span>
          </div>
          <div className="inv-search-wrap">
            <input className="inv-search" type="text" placeholder="Search sequences..." value={params.query} onChange={(e) => params.setQuery(e.target.value)} />
          </div>
          <button
            type="button"
            className="inv-action-btn inv-action-btn-secondary"
            onClick={() => void params.onRefresh()}
            disabled={params.loading}
          >
            <span>{params.loading ? "Refreshing..." : "Refresh"}</span>
          </button>
          <CreateButton onClick={params.onOpenCreate}>Create Sequence</CreateButton>
        </div>
      </div>

      <DataTable
        data={filteredData}
        columns={columns}
        rowKey="id"
        serialNumberStart={params.pagination.page * params.pagination.size + 1}
        loading={params.loading}
        onEdit={params.onEdit}
        onDelete={(row) => params.onDelete(row.id)}
        emptyMessage="No sequences found"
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

  if (!params.form) return null;
  return (
    <div className="inv-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) { setEditingSequence(null); params.setForm(false); } }}>
      <div className="inv-modal" onClick={(e) => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div>
              <div className="inv-modal-title">{editingSequence ? "Edit Number Sequence" : "New Number Sequence"}</div>
              <div className="inv-modal-subtitle">Control prefixes, counters, increments, and formatting rules.</div>
            </div>
          </div>
          <button className="inv-modal-close" onClick={() => { setEditingSequence(null); params.setForm(false); }}>×</button>
        </div>
        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title"><span className="inv-form-section-title-text">Sequence Setup</span><div className="inv-form-section-line" /></div>
            <div className="inv-form-grid">
              <div className="inv-field">
                <label className="inv-label inv-label-req">Sequence Code</label>
                <input className={`inv-input${errors.sequenceCode ? " inv-input-error" : ""}`} name="sequenceCode" value={formData.sequenceCode} onChange={handleChange} placeholder="e.g., INV" maxLength={50} style={{ textTransform: "uppercase" }} disabled={isSubmitting} />
                {errors.sequenceCode && <span className="inv-error-msg">{errors.sequenceCode}</span>}
              </div>
              <div className="inv-field">
                <label className="inv-label inv-label-req">Sequence Name</label>
                <input className={`inv-input${errors.sequenceName ? " inv-input-error" : ""}`} name="sequenceName" value={formData.sequenceName} onChange={handleChange} placeholder="e.g., Invoice Number" maxLength={150} disabled={isSubmitting} />
                {errors.sequenceName && <span className="inv-error-msg">{errors.sequenceName}</span>}
              </div>
              <div className="inv-field">
                <label className="inv-label">Prefix</label>
                <input className={`inv-input${errors.prefix ? " inv-input-error" : ""}`} name="prefix" value={formData.prefix} onChange={handleChange} placeholder="e.g., INV-" maxLength={20} disabled={isSubmitting} />
                {errors.prefix && <span className="inv-error-msg">{errors.prefix}</span>}
              </div>
              <div className="inv-field">
                <label className="inv-label">Suffix</label>
                <input className={`inv-input${errors.suffix ? " inv-input-error" : ""}`} name="suffix" value={formData.suffix} onChange={handleChange} placeholder="e.g., -24" maxLength={20} disabled={isSubmitting} />
                {errors.suffix && <span className="inv-error-msg">{errors.suffix}</span>}
              </div>
              <div className="inv-field">
                <label className="inv-label">Current Value</label>
                <input className={`inv-input${errors.currentValue ? " inv-input-error" : ""}`} type="number" name="currentValue" value={formData.currentValue} onChange={handleChange} min="0" disabled={isSubmitting} />
                {errors.currentValue && <span className="inv-error-msg">{errors.currentValue}</span>}
              </div>
              <div className="inv-field">
                <label className="inv-label">Increment By</label>
                <input className={`inv-input${errors.incrementBy ? " inv-input-error" : ""}`} type="number" name="incrementBy" value={formData.incrementBy} onChange={handleChange} min="1" disabled={isSubmitting} />
                {errors.incrementBy && <span className="inv-error-msg">{errors.incrementBy}</span>}
              </div>
              <div className="inv-field">
                <label className="inv-label">Pad Length</label>
                <select className={`inv-select${errors.padLength ? " inv-input-error" : ""}`} name="padLength" value={formData.padLength} onChange={handleChange} disabled={isSubmitting}>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
                {errors.padLength && <span className="inv-error-msg">{errors.padLength}</span>}
              </div>
              <div className="inv-checkbox-group">
                <div className="inv-label" style={{ marginBottom: "8px" }}>Next Number Preview</div>
                <div style={{ fontSize: "20px", fontWeight: 700, fontFamily: "var(--inv-font-display)", color: "var(--inv-ink-900)" }}>
                  {generatePreview() || "-"}
                </div>
              </div>
            </div>
          </div>
          {errors.submit && <div className="inv-submit-error">{errors.submit}</div>}
        </div>
        <div className="inv-modal-footer">
          <button type="button" className="inv-btn-cancel" onClick={() => { setEditingSequence(null); params.setForm(false); }} disabled={isSubmitting}>Cancel</button>
          <button type="button" className="inv-btn-submit" onClick={() => void handleSubmit()} disabled={isSubmitting}>
            <span className="inv-btn-submit-accent">+</span>
            {isSubmitting ? "Saving..." : editingSequence ? "Update Sequence" : "Create Sequence"}
          </button>
        </div>
      </div>
    </div>
  );
}
