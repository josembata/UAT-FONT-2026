import { useState, useEffect } from "react";
import { ImStatsBars } from "react-icons/im";
import useCountries from "../../../hooks/master_setup/useCountries";
import type { Country, CreateCountryDTO } from "../../../hooks/master_setup/useCountries";
import type { PaginationState } from "../../../shared/utils/pagination";
import { DataTable, Pagination, Badge, type Column } from "../DataTable";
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
    countries: Country[];
    pagination: PaginationState;
    loading: boolean;
    setForm: (arg: boolean) => void;
    form: boolean;
    filterStatus: "all" | "active" | "inactive";
    setFilterStatus: (val: "all" | "active" | "inactive") => void;
    query: string;
    setQuery: (value: string) => void;
    onDelete: (id: number) => Promise<void>;
    onRefresh: () => Promise<void>;
    onEdit: (country: Country) => void;
    onOpenCreate: () => void;
    onPageChange: (page: number) => void;
    onPageSizeChange: (size: number) => void;
  };
}

export default function CountriesForm() {
  const { 
    countries, 
    pagination,
    loading, 
    fetchCountries, 
    createCountry, 
    updateCountry,
    deleteCountry 
  } = useCountries();

  const formRoute = useRouteDrivenForm();
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "inactive">("all");
  const [query, setQuery] = useState("");
  const [editingCountry, setEditingCountry] = useState<Country | null>(null);

  useEffect(() => {
    void fetchCountries({ paged: true, page: 0, size: pagination.size, q: query, status: filterStatus });
  }, []);

  useEffect(() => {
    void fetchCountries({ paged: true, page: 0, size: pagination.size, q: query, status: filterStatus });
  }, [query, filterStatus]);

  useEffect(() => {
    if (!formRoute.editId) return;
    const matched = countries.find((item) => String(item.id) === formRoute.editId);
    if (matched) setEditingCountry(matched);
  }, [formRoute.editId, countries]);

  const handleDelete = async (id: number) => {
    if (window.confirm("Are you sure you want to delete this country?")) {
      try {
        await deleteCountry(id);
      } catch (err) {
        alert("Failed to delete country");
      }
    }
  };

  const handleRefresh = async () => {
    await fetchCountries({ paged: true, page: pagination.page, size: pagination.size, q: query, status: filterStatus });
  };

  const handleOpenCreate = () => {
    setEditingCountry(null);
    formRoute.openCreate();
  };

  const handleEdit = (country: Country) => {
    setEditingCountry(country);
    formRoute.openEdit(country.id);
  };

  const handleCloseForm = () => {
    setEditingCountry(null);
    formRoute.close();
  };

  return (
    <div style={{ position: 'relative' }}>
      <Data 
        params={{ 
          countries, 
          pagination,
          loading, 
          form: formRoute.isOpen, 
          setForm: formRoute.setOpen, 
          filterStatus, 
          setFilterStatus,
          query,
          setQuery,
          onDelete: handleDelete,
          onRefresh: handleRefresh,
          onEdit: handleEdit,
          onOpenCreate: handleOpenCreate,
          onPageChange: (page) => void fetchCountries({ paged: true, page, size: pagination.size, q: query, status: filterStatus }),
          onPageSizeChange: (size) => void fetchCountries({ paged: true, page: 0, size, q: query, status: filterStatus })
        }} 
      />
      <Form 
        params={{ form: formRoute.isOpen, setForm: handleCloseForm }} 
        onSave={async (data) => {
          if (editingCountry?.id) {
            return updateCountry(editingCountry.id, data);
          }
          return createCountry(data);
        }}
        editingCountry={editingCountry}
        setEditingCountry={setEditingCountry}
      />
    </div>
  );
}

function Data({ params }: DataProps) {
  const columns: Column<Country>[] = [
    { key: 'isoCode2', label: 'ISO 2', sortable: true, width: '100px', render: (value) => <span className="font-semibold text-gray-900">{value}</span> },
    { key: 'isoCode3', label: 'ISO 3', sortable: true, width: '100px' },
    { key: 'countryName', label: 'Country Name', sortable: true },
    { key: 'nationalityName', label: 'Nationality', sortable: true },
    { key: 'isActive', label: 'Status', sortable: true, width: '120px', render: (value) => <Badge variant={value ? 'success' : 'danger'}>{value ? 'Active' : 'Inactive'}</Badge> },
  ];

  const totalPages = Math.ceil(params.pagination.totalElements / params.pagination.size);
  return (
    <div className="inv-table-wrap inv-route-form-hidden">
      <div className="inv-toolbar">
        <div className="inv-toolbar-left">
          <div className="inv-toolbar-title">Countries</div>
          <div className="inv-toolbar-sub">Master Setup</div>
        </div>
        <div className="inv-toolbar-right">
          <div className="inv-stats-pill">
            <ImStatsBars style={{ width: 13, height: 13 }} />
            <span>{params.countries.length} / {params.pagination.totalElements}</span>
          </div>
          <div className="inv-search-wrap">
            <input className="inv-search" value={params.query} onChange={(e) => params.setQuery(e.target.value)} placeholder="Search countries..." />
          </div>
          <button type="button" className="inv-action-btn inv-action-btn-secondary" onClick={() => void params.onRefresh()} disabled={params.loading}>
            <span>{params.loading ? "Refreshing..." : "Refresh"}</span>
          </button>
          <CreateButton onClick={params.onOpenCreate}>Create Country</CreateButton>
        </div>
      </div>
      <div style={{ display: "flex", gap: "10px", marginBottom: "15px", padding: "0 18px", flexWrap: "wrap" }}>
        <button type="button" onClick={() => params.setFilterStatus("all")} className="inv-action-btn inv-action-btn-primary" style={{ opacity: params.filterStatus === "all" ? 1 : 0.75 }}>All</button>
        <button type="button" onClick={() => params.setFilterStatus("active")} className="inv-action-btn inv-action-btn-success" style={{ opacity: params.filterStatus === "active" ? 1 : 0.75 }}>Active</button>
        <button type="button" onClick={() => params.setFilterStatus("inactive")} className="inv-action-btn inv-action-btn-danger" style={{ opacity: params.filterStatus === "inactive" ? 1 : 0.75 }}>Inactive</button>
      </div>
      <DataTable
        data={params.countries}
        columns={columns}
        rowKey="id"
        serialNumberStart={params.pagination.page * params.pagination.size + 1}
        loading={params.loading}
        onEdit={params.onEdit}
        onDelete={(row) => params.onDelete(row.id)}
        emptyMessage="No countries found"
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
  onSave: (data: CreateCountryDTO) => Promise<Country>;
  editingCountry: Country | null;
  setEditingCountry: (country: Country | null) => void;
}

function Form({ params, onSave, editingCountry, setEditingCountry }: FormExtendedProps) {
  const [formData, setFormData] = useState({
    isoCode2: editingCountry?.isoCode2 || "",
    isoCode3: editingCountry?.isoCode3 || "",
    countryName: editingCountry?.countryName || "",
    nationalityName: editingCountry?.nationalityName || "",
    isActive: editingCountry?.isActive ?? true
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editingCountry) {
      setFormData({
        isoCode2: editingCountry.isoCode2,
        isoCode3: editingCountry.isoCode3 || "",
        countryName: editingCountry.countryName,
        nationalityName: editingCountry.nationalityName || "",
        isActive: editingCountry.isActive
      });
      return;
    }

    if (params.form) {
      setFormData({
        isoCode2: "",
        isoCode3: "",
        countryName: "",
        nationalityName: "",
        isActive: true
      });
    }
  }, [editingCountry, params.form]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === "checkbox" ? checked : value
    });
  };

  const handleSubmit = async () => {
    setErrors({});

    setIsSubmitting(true);

    try {
      const countryData: CreateCountryDTO = {
        isoCode2: formData.isoCode2,
        isoCode3: formData.isoCode3 || undefined,
        countryName: formData.countryName,
        nationalityName: formData.nationalityName || undefined,
        isActive: formData.isActive
      };

      await onSave(countryData);

      setFormData({
        isoCode2: "",
        isoCode3: "",
        countryName: "",
        nationalityName: "",
        isActive: true
      });
      setErrors({});
      setEditingCountry(null);
      params.setForm(false);
    } catch (err) {
      setErrors({ submit: editingCountry ? 'Failed to update country. Please try again.' : 'Failed to create country. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!params.form) return null;
  return (
    <div className="inv-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) { setEditingCountry(null); params.setForm(false); } }}>
      <div className="inv-modal" onClick={(e) => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div className="inv-modal-header-left">
            <div>
              <div className="inv-modal-title">{editingCountry ? "Edit Country" : "New Country"}</div>
              <div className="inv-modal-subtitle">Register country identifiers, naming, and active status.</div>
            </div>
          </div>
          <button className="inv-modal-close" onClick={() => { setEditingCountry(null); params.setForm(false); }}>×</button>
        </div>
        <div className="inv-modal-body">
          <div className="inv-form-section">
            <div className="inv-form-section-title"><span className="inv-form-section-title-text">Country Setup</span><div className="inv-form-section-line" /></div>
            <div className="inv-form-grid">
              <div className="inv-field">
                <label className="inv-label inv-label-req">ISO Code 2</label>
                <input className={`inv-input${errors.isoCode2 ? " inv-input-error" : ""}`} name="isoCode2" value={formData.isoCode2} onChange={handleChange} maxLength={2} placeholder="e.g., US" style={{ textTransform: "uppercase" }} disabled={isSubmitting} />
                {errors.isoCode2 && <span className="inv-error-msg">{errors.isoCode2}</span>}
              </div>
              <div className="inv-field">
                <label className="inv-label">ISO Code 3</label>
                <input className={`inv-input${errors.isoCode3 ? " inv-input-error" : ""}`} name="isoCode3" value={formData.isoCode3} onChange={handleChange} maxLength={3} placeholder="e.g., USA" style={{ textTransform: "uppercase" }} disabled={isSubmitting} />
                {errors.isoCode3 && <span className="inv-error-msg">{errors.isoCode3}</span>}
              </div>
              <div className="inv-field">
                <label className="inv-label inv-label-req">Country Name</label>
                <input className={`inv-input${errors.countryName ? " inv-input-error" : ""}`} name="countryName" value={formData.countryName} onChange={handleChange} placeholder="e.g., United States" disabled={isSubmitting} />
                {errors.countryName && <span className="inv-error-msg">{errors.countryName}</span>}
              </div>
              <div className="inv-field">
                <label className="inv-label">Nationality</label>
                <input className={`inv-input${errors.nationalityName ? " inv-input-error" : ""}`} name="nationalityName" value={formData.nationalityName} onChange={handleChange} placeholder="e.g., American" disabled={isSubmitting} />
                {errors.nationalityName && <span className="inv-error-msg">{errors.nationalityName}</span>}
              </div>
              <div className="inv-checkbox-group">
                <label className="inv-checkbox-label"><input type="checkbox" name="isActive" checked={formData.isActive} onChange={handleChange} disabled={isSubmitting} />Country is active</label>
              </div>
            </div>
          </div>
          {errors.submit && <div className="inv-submit-error">{errors.submit}</div>}
        </div>
        <div className="inv-modal-footer">
          <button type="button" className="inv-btn-cancel" onClick={() => { setEditingCountry(null); params.setForm(false); }} disabled={isSubmitting}>Cancel</button>
          <button type="button" className="inv-btn-submit" onClick={handleSubmit} disabled={isSubmitting}>
            <span className="inv-btn-submit-accent">+</span>
            {isSubmitting ? "Saving..." : (editingCountry ? "Update Country" : "Create Country")}
          </button>
        </div>
      </div>
    </div>
  );
}
