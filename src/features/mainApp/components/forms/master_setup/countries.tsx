import { useState, useEffect } from "react";
import Overlay from "../overlay";
import { ImStatsBars } from "react-icons/im";
import useCountries from "../../../hooks/master_setup/useCountries";
import type { Country, CreateCountryDTO } from "../../../hooks/master_setup/useCountries";
import ServerPaginationControls from "../../../shared/components/serverPaginationControls";
import type { PaginationState } from "../../../shared/utils/pagination";
import { DataTable, TableContainer, SearchInput, Badge, type Column } from "../DataTable";
import { CreateButton, RefreshButton } from "../CreateButton";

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

const showTransitionAnime: React.CSSProperties = {
  position: "fixed",
  top: "0px",
  left: "0px",
  opacity: 1,
  pointerEvents: "auto",
  transition: "all 0.3s ease-out",
  boxShadow: '1px 2px 20px',
};

const hideTransitionAnime: React.CSSProperties = {
  position: "fixed",
  top: "500px",
  left: "50px",
  opacity: 0,
  pointerEvents: "none",
  transition: "all 0.3s ease-out",
};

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

  const [form, setForm] = useState<boolean>(false);
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "inactive">("all");
  const [query, setQuery] = useState("");
  const [editingCountry, setEditingCountry] = useState<Country | null>(null);

  useEffect(() => {
    void fetchCountries({ paged: true, page: 0, size: pagination.size, q: query, status: filterStatus });
  }, []);

  useEffect(() => {
    void fetchCountries({ paged: true, page: 0, size: pagination.size, q: query, status: filterStatus });
  }, [query, filterStatus]);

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
    setForm(true);
  };

  const handleEdit = (country: Country) => {
    setEditingCountry(country);
    setForm(true);
  };

  if (loading && countries.length === 0) {
    return (
      <div className="table-container">
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <p>Loading countries...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ position: 'relative' }}>
      <Data 
        params={{ 
          countries, 
          pagination,
          loading, 
          form, 
          setForm, 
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
        params={{ form, setForm }} 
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

  return (
    <div className="p-0">
      <TableContainer
        title="Countries Database"
        stats={
          <div className="flex items-center gap-2 rounded-md bg-purple-600 px-3 py-1.5 text-white">
            <ImStatsBars className="h-4 w-4" />
            <span className="text-sm font-semibold">{params.countries.length} on this page of {params.pagination.totalElements} Countries</span>
          </div>
        }
        actions={
          <>
            <SearchInput value={params.query} onChange={params.setQuery} placeholder="Search countries..." />
            <RefreshButton onClick={params.onRefresh} />
            <CreateButton onClick={params.onOpenCreate}>Create Country</CreateButton>
          </>
        }
      >
        <div className="mb-4 flex gap-2">
          <button onClick={() => params.setFilterStatus("all")} className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${params.filterStatus === "all" ? "bg-purple-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}>All</button>
          <button onClick={() => params.setFilterStatus("active")} className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${params.filterStatus === "active" ? "bg-purple-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}>Active</button>
          <button onClick={() => params.setFilterStatus("inactive")} className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${params.filterStatus === "inactive" ? "bg-purple-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}>Inactive</button>
        </div>
        <DataTable
          data={params.countries}
          columns={columns}
          rowKey="id"
          loading={params.loading}
          onEdit={params.onEdit}
          onDelete={(row) => params.onDelete(row.id)}
          emptyMessage="No countries found"
        />
        <ServerPaginationControls pagination={params.pagination} disabled={params.loading} onPageChange={params.onPageChange} onPageSizeChange={params.onPageSizeChange} />
      </TableContainer>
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

  return (
    <section
      style={
        params.form
          ? {
              ...showTransitionAnime,
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              position: "fixed",
              top: "0px",
              left: "0px",
              width: "100vw",
              height: "100vh",
              zIndex: 1,
              backgroundColor: "rgba(0,0,0,0.5)",
            }
          : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }
      }
    >
      <form className="form" onSubmit={(e) => e.preventDefault()}>
        <h3 style={{ marginBottom: '20px', textAlign: 'center', color: '#333' }}>
          {editingCountry ? 'Edit Country' : 'Add New Country'}
        </h3>

        <div className="formRow">
          <label className="label">ISO Code 2 *</label>
          <input
            className="input dbColor"
            name="isoCode2"
            value={formData.isoCode2}
            onChange={handleChange}
            maxLength={2}
            placeholder="e.g., US"
            style={{ textTransform: 'uppercase' }}
            disabled={isSubmitting}
          />
        </div>
        <div style={{ width: "100%", display: 'flex' }}>
          {errors.isoCode2 && <span className="error">{errors.isoCode2}</span>}
        </div>

        <div className="formRow">
          <label className="label">ISO Code 3</label>
          <input
            className="input dbColor"
            name="isoCode3"
            value={formData.isoCode3}
            onChange={handleChange}
            maxLength={3}
            placeholder="e.g., USA"
            style={{ textTransform: 'uppercase' }}
            disabled={isSubmitting}
          />
        </div>
        <div style={{ width: "100%", display: 'flex' }}>
          {errors.isoCode3 && <span className="error">{errors.isoCode3}</span>}
        </div>

        <div className="formRow">
          <label className="label">Country Name *</label>
          <input
            className="input dbColor"
            name="countryName"
            value={formData.countryName}
            onChange={handleChange}
            placeholder="e.g., United States"
            disabled={isSubmitting}
          />
        </div>
        <div style={{ width: "100%", display: 'flex' }}>
          {errors.countryName && <span className="error">{errors.countryName}</span>}
        </div>

        <div className="formRow">
          <label className="label">Nationality</label>
          <input
            className="input dbColor"
            name="nationalityName"
            value={formData.nationalityName}
            onChange={handleChange}
            placeholder="e.g., American"
            disabled={isSubmitting}
          />
        </div>
        <div style={{ width: "100%", display: 'flex' }}>
          {errors.nationalityName && <span className="error">{errors.nationalityName}</span>}
        </div>

        <div className="formRow">
          <label className="label">Is Active</label>
          <input
            className="checkbox"
            type="checkbox"
            name="isActive"
            checked={formData.isActive}
            onChange={handleChange}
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
            className="submit pbColor lColor1"
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Saving...' : (editingCountry ? 'Update Country' : 'Create Country')}
          </button>

          <button
            className="submit lColor1 cancel-button"
            type="button"
            onClick={() => { setEditingCountry(null); params.setForm(false); }}
            disabled={isSubmitting}
          >
            Cancel
          </button>
        </div>
      </form>

      <div onClick={() => { setEditingCountry(null); params.setForm(false); }}>
        <Overlay />
      </div>
    </section>
  );
}