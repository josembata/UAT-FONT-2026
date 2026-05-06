import { useState, useEffect } from "react";
import { ImStatsBars } from "react-icons/im";
import { FaCalendarCheck, FaCalendarTimes } from "react-icons/fa";
import useBusinessCalendar from "../../../hooks/master_setup/useBusinessCalendar";
import type { BusinessCalendarEntry, CreateBusinessCalendarDTO } from "../../../hooks/master_setup/useBusinessCalendar";
import { Badge, DataTable, type Column } from "../DataTable";
import { CreateButton } from "../shared/CreateButton";
import { useRouteDrivenForm } from "../shared/useRouteDrivenForm";

interface FormProps {
  params: {
    form: boolean;
    setForm: (arg: boolean) => void;
  };
}

interface DataProps {
  params: {
    calendar: BusinessCalendarEntry[];
    loading: boolean;
    setForm: (arg: boolean) => void;
    form: boolean;
    filterType: string;
    setFilterType: (val: string) => void;
    onDelete: (id: number) => Promise<void>;
    onRefresh: () => Promise<void>;
    onEdit: (entry: BusinessCalendarEntry) => void;
    onOpenCreate: () => void;
  };
}

export default function BusinessCalendarForm() {
  const { 
    calendar, 
    loading, 
    fetchCalendar, 
    createEntry, 
    updateEntry,
    deleteEntry 
  } = useBusinessCalendar();

  const formRoute = useRouteDrivenForm();
  const [filterType, setFilterType] = useState<string>("all");
  const [editingEntry, setEditingEntry] = useState<BusinessCalendarEntry | null>(null);

  useEffect(() => {
    fetchCalendar();
  }, []);

  useEffect(() => {
    if (!formRoute.editId) return;
    const matched = calendar.find((item) => String(item.id) === formRoute.editId);
    if (matched) setEditingEntry(matched);
  }, [formRoute.editId, calendar]);

  const handleDelete = async (id: number) => {
    if (window.confirm("Are you sure you want to delete this calendar entry?")) {
      try {
        await deleteEntry(id);
      } catch (err) {
        alert("Failed to delete calendar entry");
      }
    }
  };

  const handleRefresh = async () => {
    await fetchCalendar();
  };

  const handleOpenCreate = () => {
    setEditingEntry(null);
    formRoute.openCreate();
  };

  const handleEdit = (entry: BusinessCalendarEntry) => {
    setEditingEntry(entry);
    formRoute.openEdit(entry.id);
  };

  const handleCloseForm = () => {
    setEditingEntry(null);
    formRoute.close();
  };

  if (loading && calendar.length === 0) {
    return (
      <div className="p-0">
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <p>Loading business calendar...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ position: "relative" }}>
      <Data 
        params={{ 
          calendar, 
          loading, 
          form: formRoute.isOpen, 
          setForm: formRoute.setOpen, 
          filterType, 
          setFilterType,
          onDelete: handleDelete,
          onRefresh: handleRefresh,
          onEdit: handleEdit,
          onOpenCreate: handleOpenCreate
        }} 
      />
      <Form 
        params={{ form: formRoute.isOpen, setForm: handleCloseForm }} 
        onSave={async (data) => {
          if (editingEntry?.id) {
            return updateEntry(editingEntry.id, data);
          }
          return createEntry(data);
        }}
        editingEntry={editingEntry}
        setEditingEntry={setEditingEntry}
      />
    </div>
  );
}

// ===================== DATA TABLE =====================
function Data({ params }: DataProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedYear, setSelectedYear] = useState<string>("2026");

  const filteredData = params.calendar.filter((row) => {
    const matchesSearch = Object.values(row).some((value) =>
      value?.toString().toLowerCase().includes(searchTerm.toLowerCase())
    );
    
    const matchesFilter = params.filterType === "all" 
      ? true 
      : params.filterType === "business" 
        ? row.isBusinessDay 
        : !row.isBusinessDay;
    
      const matchesYear = row.businessDate.startsWith(selectedYear);
    
    return matchesSearch && matchesFilter && matchesYear;
  });

  const totalCount = params.calendar.filter(r => r.businessDate.startsWith(selectedYear)).length;
  const visibleCount = filteredData.length;
  const businessDaysCount = params.calendar.filter(r => r.isBusinessDay && r.businessDate.startsWith(selectedYear)).length;
  const holidaysCount = params.calendar.filter(r => !r.isBusinessDay && r.businessDate.startsWith(selectedYear)).length;

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const years = Array.from(new Set(params.calendar.map(r => r.businessDate.substring(0, 4)))).sort();

  const columns: Column<BusinessCalendarEntry>[] = [
    {
      key: "businessDate",
      label: "Date",
      sortable: true,
      width: "170px",
      render: (value) => <span style={{ fontWeight: 600, color: "var(--inv-ink-900)" }}>{formatDate(String(value))}</span>,
    },
    {
      key: "isBusinessDay",
      label: "Status",
      sortable: true,
      width: "150px",
      render: (value) => value
        ? <Badge variant="success"><span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><FaCalendarCheck />Business Day</span></Badge>
        : <Badge variant="danger"><span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><FaCalendarTimes />Non-Business</span></Badge>,
    },
    {
      key: "holidayName",
      label: "Holiday Name",
      sortable: true,
      width: "220px",
      render: (value) => value || "—",
    },
    {
      key: "remarks",
      label: "Remarks",
      sortable: true,
      render: (value) => value || "—",
    },
  ];

  return (
    <div className="inv-table-wrap inv-route-form-hidden">
      <div className="inv-toolbar">
        <div className="inv-toolbar-left">
          <div className="inv-toolbar-title">Business Calendar</div>
          <div className="inv-toolbar-sub">Master Setup</div>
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
              placeholder="Search calendar..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button 
            type="button"
            className="inv-action-btn inv-action-btn-secondary" 
            onClick={params.onRefresh}
            disabled={params.loading}
          >
            <span>{params.loading ? "Refreshing..." : "Refresh"}</span>
          </button>
          <CreateButton onClick={params.onOpenCreate}>Add Entry</CreateButton>
        </div>
      </div>

      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', 
        gap: '15px', 
        margin: '0 18px 20px',
      }}>
        <div style={{
          backgroundColor: '#f8fafc',
          padding: '15px',
          borderRadius: '8px',
          border: '1px solid #e2e8f0',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '5px' }}>Business Days</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#10b981' }}>
            {businessDaysCount}
          </div>
        </div>
        <div style={{
          backgroundColor: '#f8fafc',
          padding: '15px',
          borderRadius: '8px',
          border: '1px solid #e2e8f0',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '5px' }}>Holidays/Weekends</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#ef4444' }}>
            {holidaysCount}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '10px', marginBottom: '15px', padding: '0 18px', flexWrap: 'wrap' }}>
        <select
          className="inv-select"
          value={selectedYear}
          onChange={(e) => setSelectedYear(e.target.value)}
          style={{ padding: '6px 15px', fontSize: '13px', width: 'auto' }}
        >
          {years.length > 0 ? years.map(year => (
            <option key={year} value={year}>{year}</option>
          )) : <option value="2026">2026</option>}
        </select>

        <button 
          onClick={() => params.setFilterType("all")}
          type="button"
          className="inv-action-btn inv-action-btn-primary"
          style={{ opacity: params.filterType === "all" ? 1 : 0.75 }}
        >
          All Days
        </button>
        <button 
          type="button"
          onClick={() => params.setFilterType("business")}
          className="inv-action-btn inv-action-btn-success"
          style={{ opacity: params.filterType === "business" ? 1 : 0.75 }}
        >
          Business Days
        </button>
        <button 
          type="button"
          onClick={() => params.setFilterType("holiday")}
          className="inv-action-btn inv-action-btn-danger"
          style={{ opacity: params.filterType === "holiday" ? 1 : 0.75 }}
        >
          Non-Business Days
        </button>
      </div>

      {params.loading && (
        <div style={{ textAlign: 'center', padding: '10px', color: '#64748b' }}>
          Refreshing data...
        </div>
      )}

      <DataTable
        data={filteredData}
        columns={columns}
        rowKey="id"
        loading={params.loading}
        onEdit={params.onEdit}
        onDelete={(row) => params.onDelete(row.id)}
        emptyMessage="No calendar entries found"
      />
    </div>
  );
}

// ===================== FORM =====================
interface FormExtendedProps extends FormProps {
  onSave: (data: CreateBusinessCalendarDTO) => Promise<BusinessCalendarEntry>;
  editingEntry: BusinessCalendarEntry | null;
  setEditingEntry: (entry: BusinessCalendarEntry | null) => void;
}

function Form({ params, onSave, editingEntry, setEditingEntry }: FormExtendedProps) {
  const [formData, setFormData] = useState({
    businessDate: editingEntry?.businessDate || "",
    isBusinessDay: editingEntry?.isBusinessDay ?? true,
    holidayName: editingEntry?.holidayName || "",
    remarks: editingEntry?.remarks || ""
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editingEntry) {
      setFormData({
        businessDate: editingEntry.businessDate,
        isBusinessDay: editingEntry.isBusinessDay,
        holidayName: editingEntry.holidayName || "",
        remarks: editingEntry.remarks || ""
      });
      return;
    }

    if (params.form) {
      setFormData({
        businessDate: "",
        isBusinessDay: true,
        holidayName: "",
        remarks: ""
      });
    }
  }, [editingEntry, params.form]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setFormData({
      ...formData,
      [name]: type === "checkbox" ? checked : value
    });
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.businessDate) {
      newErrors.businessDate = "Date is required";
    }

    if (!formData.isBusinessDay && !formData.holidayName.trim()) {
      newErrors.holidayName = "Holiday name is required for non-business days";
    } else if (formData.holidayName && formData.holidayName.length > 200) {
      newErrors.holidayName = "Maximum 200 characters";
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
      const entryData: CreateBusinessCalendarDTO = {
        businessDate: formData.businessDate,
        isBusinessDay: formData.isBusinessDay,
        holidayName: formData.holidayName || undefined,
        remarks: formData.remarks || undefined
      };

      await onSave(entryData);

      setFormData({
        businessDate: "",
        isBusinessDay: true,
        holidayName: "",
        remarks: ""
      });
      setErrors({});
      setEditingEntry(null);
      params.setForm(false);
    } catch (err) {
      setErrors({ submit: editingEntry ? 'Failed to update entry. Please try again.' : 'Failed to save entry. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!params.form) return null;
  return (
    <div className="inv-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) { setEditingEntry(null); params.setForm(false); } }}>
      <div className="inv-modal" onClick={(e) => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div>
              <div className="inv-modal-title">{editingEntry ? "Edit Calendar Entry" : "New Calendar Entry"}</div>
              <div className="inv-modal-subtitle">Define business days, holidays, and calendar remarks.</div>
            </div>
          </div>
          <button className="inv-modal-close" onClick={() => { setEditingEntry(null); params.setForm(false); }}>×</button>
        </div>
        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title"><span className="inv-form-section-title-text">Calendar Setup</span><div className="inv-form-section-line" /></div>
            <div className="inv-form-grid">
              <div className="inv-field">
                <label className="inv-label inv-label-req">Business Date</label>
                <input type="date" name="businessDate" value={formData.businessDate} onChange={handleChange} className={`inv-input${errors.businessDate ? " inv-input-error" : ""}`} disabled={isSubmitting} />
                {errors.businessDate && <span className="inv-error-msg">{errors.businessDate}</span>}
              </div>
              <div className="inv-checkbox-group">
                <label className="inv-checkbox-label"><input type="checkbox" name="isBusinessDay" checked={formData.isBusinessDay} onChange={handleChange} disabled={isSubmitting} />Marked as business day</label>
              </div>
              <div className="inv-field">
                <label className="inv-label">{`Holiday Name${!formData.isBusinessDay ? " *" : ""}`}</label>
                <input name="holidayName" value={formData.holidayName} onChange={handleChange} className={`inv-input${errors.holidayName ? " inv-input-error" : ""}`} placeholder={!formData.isBusinessDay ? "e.g., Christmas Day" : "Optional"} maxLength={200} disabled={formData.isBusinessDay || isSubmitting} />
                {errors.holidayName && <span className="inv-error-msg">{errors.holidayName}</span>}
              </div>
              <div className="inv-field inv-form-col-span-2">
                <label className="inv-label">Remarks</label>
                <textarea name="remarks" value={formData.remarks} onChange={handleChange} className="inv-textarea" rows={3} placeholder="Additional notes..." disabled={isSubmitting} />
              </div>
            </div>
          </div>
          {errors.submit && <div className="inv-submit-error">{errors.submit}</div>}
        </div>
        <div className="inv-modal-footer">
          <button type="button" className="inv-btn-cancel" onClick={() => { setEditingEntry(null); params.setForm(false); }} disabled={isSubmitting}>Cancel</button>
          <button type="button" className="inv-btn-submit" onClick={handleSubmit} disabled={isSubmitting}>
            <span className="inv-btn-submit-accent">+</span>
            {isSubmitting ? "Saving..." : (editingEntry ? "Update Entry" : "Save Entry")}
          </button>
        </div>
      </div>
    </div>
  );
}
