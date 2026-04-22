import { useState, useEffect } from "react";
import Overlay from "../overlay";
import { FaArrowDownLong, FaArrowUpLong } from "react-icons/fa6";
import "../table.css";
import { RiDeleteBin5Line } from "react-icons/ri";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { ImStatsBars } from "react-icons/im";
import { FaCalendarCheck, FaCalendarTimes } from "react-icons/fa";
import useBusinessCalendar from "../../../hooks/master_setup/useBusinessCalendar";
import type { BusinessCalendarEntry, CreateBusinessCalendarDTO } from "../../../hooks/master_setup/useBusinessCalendar";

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

  const [form, setForm] = useState<boolean>(false);
  const [filterType, setFilterType] = useState<string>("all");
  const [editingEntry, setEditingEntry] = useState<BusinessCalendarEntry | null>(null);

  useEffect(() => {
    fetchCalendar();
  }, []);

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
    setForm(true);
  };

  const handleEdit = (entry: BusinessCalendarEntry) => {
    setEditingEntry(entry);
    setForm(true);
  };

  if (loading && calendar.length === 0) {
    return (
      <div className="table-container">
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
          form, 
          setForm, 
          filterType, 
          setFilterType,
          onDelete: handleDelete,
          onRefresh: handleRefresh,
          onEdit: handleEdit,
          onOpenCreate: handleOpenCreate
        }} 
      />
      <Form 
        params={{ form, setForm }} 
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
  const [sortField, setSortField] = useState<keyof BusinessCalendarEntry>("businessDate");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedYear, setSelectedYear] = useState<string>("2026");

  const handleSortClick = (field: keyof BusinessCalendarEntry) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const SortIcon = ({ field }: { field: keyof BusinessCalendarEntry }) => {
    if (sortField !== field)
      return <FaArrowDownLong style={{ opacity: 0.3, marginLeft: 5 }} />;
    return sortDirection === "asc"
      ? <FaArrowUpLong style={{ marginLeft: 5 }} />
      : <FaArrowDownLong style={{ marginLeft: 5 }} />;
  };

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

  const sortedData = [...filteredData].sort((a, b) => {
    const aValue = a[sortField];
    const bValue = b[sortField];

    if (typeof aValue === "string" && typeof bValue === "string") {
      return sortDirection === "asc"
        ? aValue.localeCompare(bValue)
        : bValue.localeCompare(aValue);
    }

    if (typeof aValue === "boolean" && typeof bValue === "boolean") {
      return sortDirection === "asc"
        ? Number(aValue) - Number(bValue)
        : Number(bValue) - Number(aValue);
    }

    return 0;
  });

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

  return (
    <div className="table-container">
      <div className="top-sub-container-left">
        <h2 className="heading">
          <span>Business Calendar</span>
          <span className="gradient-line"></span>
          <span className="data-stats">
            <ImStatsBars style={{ fontSize: "15px" }} />
            <span>{visibleCount} of {totalCount} Days</span>
          </span>
        </h2>

        <div className="top-sub-container-right">
          <button onClick={params.onOpenCreate} className="submit-btn" type="button">
            Add Entry
          </button>
          
          <button 
            className="submit-btn" 
            onClick={params.onRefresh}
            style={{ marginLeft: '10px', backgroundColor: '#64748b' }}
            disabled={params.loading}
          >
            {params.loading ? 'Refreshing...' : '🔄 Refresh'}
          </button>

          <div className="table-search">
            <input
              type="text"
              placeholder="Search calendar..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', 
        gap: '15px', 
        marginBottom: '20px',
        padding: '0 5px'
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

      <div style={{ display: 'flex', gap: '10px', marginBottom: '15px', padding: '0 5px', flexWrap: 'wrap' }}>
        <select
          className="select dbColor"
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
          className={params.filterType === "all" ? "submit pbColor lColor1" : "submit"}
          style={{ padding: '6px 15px', fontSize: '13px' }}
        >
          All Days
        </button>
        <button 
          onClick={() => params.setFilterType("business")}
          className={params.filterType === "business" ? "submit pbColor lColor1" : "submit"}
          style={{ padding: '6px 15px', fontSize: '13px' }}
        >
          Business Days
        </button>
        <button 
          onClick={() => params.setFilterType("holiday")}
          className={params.filterType === "holiday" ? "submit pbColor lColor1" : "submit"}
          style={{ padding: '6px 15px', fontSize: '13px' }}
        >
          Non-Business Days
        </button>
      </div>

      {params.loading && (
        <div style={{ textAlign: 'center', padding: '10px', color: '#64748b' }}>
          Refreshing data...
        </div>
      )}

      <table className="table">
        <thead>
          <tr className="th-row">
            <th className="round-top-left-corner" onClick={() => handleSortClick("businessDate")}>
              Date <SortIcon field="businessDate" />
            </th>
            <th onClick={() => handleSortClick("isBusinessDay")}>
              Status <SortIcon field="isBusinessDay" />
            </th>
            <th onClick={() => handleSortClick("holidayName")}>
              Holiday Name <SortIcon field="holidayName" />
            </th>
            <th onClick={() => handleSortClick("remarks")}>
              Remarks <SortIcon field="remarks" />
            </th>
            <th className="round-top-right-corner">Actions</th>
          </tr>
        </thead>

        <tbody>
          {sortedData.map((row) => (
            <tr key={row.id} className="td-row">
              <td><strong>{formatDate(row.businessDate)}</strong></td>
              <td>
                <span className={row.isBusinessDay ? "is-active" : "is-deactive"} style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  {row.isBusinessDay ? <FaCalendarCheck /> : <FaCalendarTimes />}
                  {row.isBusinessDay ? "Business Day" : "Non-Business"}
                </span>
              </td>
              <td>{row.holidayName || "-"}</td>
              <td>{row.remarks || "-"}</td>
              <td>
                <div className="actions-column">
                  <span 
                    className="action-button" 
                    title="Delete"
                    onClick={() => params.onDelete(row.id)}
                    style={{ cursor: 'pointer' }}
                  >
                    <RiDeleteBin5Line />
                  </span>
                  <span className="action-button" title="Edit" onClick={() => params.onEdit(row)} style={{ cursor: 'pointer' }}>
                    <HiOutlinePencilSquare />
                  </span>
                </div>
              </td>
            </tr>
          ))}

          {sortedData.length === 0 && !params.loading && (
            <tr>
              <td colSpan={5} className="no-results">No results found</td>
            </tr>
          )}
        </tbody>
      </table>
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

  return (
    <section style={
      params.form
        ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", width: "100vw", height: "100vh", backgroundColor: "rgba(0,0,0,0.5)", zIndex: 1 }
        : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }
    }>
      <form className="form" onSubmit={(e) => e.preventDefault()}>
        <h3 style={{ marginBottom: '20px', textAlign: 'center', color: '#333' }}>
          {editingEntry ? 'Edit Calendar Entry' : 'Add Calendar Entry'}
        </h3>

        <div className="formRow">
          <label className="label">Business Date *</label>
          <input 
            type="date" 
            name="businessDate" 
            value={formData.businessDate} 
            onChange={handleChange} 
            className="input dbColor"
            disabled={isSubmitting}
          />
        </div>
        <div style={{ width: "100%", display: 'flex' }}>
          {errors.businessDate && <span className="error">{errors.businessDate}</span>}
        </div>

        <div className="formRow">
          <label className="label">Is Business Day</label>
          <input 
            type="checkbox" 
            name="isBusinessDay" 
            checked={formData.isBusinessDay} 
            onChange={handleChange}
            className="checkbox"
            disabled={isSubmitting}
          />
        </div>

        <div className="formRow">
          <label className="label">Holiday Name {!formData.isBusinessDay && '*'}</label>
          <input 
            name="holidayName" 
            value={formData.holidayName} 
            onChange={handleChange} 
            className="input dbColor"
            placeholder={!formData.isBusinessDay ? "e.g., Christmas Day" : "Optional"}
            maxLength={200}
            disabled={formData.isBusinessDay || isSubmitting}
          />
        </div>
        <div style={{ width: "100%", display: 'flex' }}>
          {errors.holidayName && <span className="error">{errors.holidayName}</span>}
        </div>

        <div className="formRow">
          <label className="label">Remarks</label>
          <textarea
            name="remarks"
            value={formData.remarks}
            onChange={handleChange}
            className="input dbColor"
            rows={3}
            placeholder="Additional notes..."
            disabled={isSubmitting}
          />
        </div>

        {errors.submit && (
          <div style={{ width: "100%", display: 'flex', marginBottom: '10px' }}>
            <span className="error">{errors.submit}</span>
          </div>
        )}

        <div className="formRowSubmit">
          <button 
            type="button" 
            className="submit pbColor lColor1" 
            onClick={handleSubmit}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Saving...' : (editingEntry ? 'Update Entry' : 'Save Entry')}
          </button>

          <button 
            type="button" 
            className="submit lColor1 cancel-button" 
            onClick={() => { setEditingEntry(null); params.setForm(false); }}
            disabled={isSubmitting}
          >
            Cancel
          </button>
        </div>
      </form>

      <div onClick={() => { setEditingEntry(null); params.setForm(false); }}>
        <Overlay />
      </div>
    </section>
  );
}

const showTransitionAnime: React.CSSProperties = {
  position: "fixed",
  top: "0px",
  left: "0px",
  opacity: 1,
  transition: "all 0.3s ease-out",
};

const hideTransitionAnime: React.CSSProperties = {
  position: "fixed",
  top: "500px",
  left: "50px",
  opacity: 0,
  transition: "all 0.3s ease-out",
};