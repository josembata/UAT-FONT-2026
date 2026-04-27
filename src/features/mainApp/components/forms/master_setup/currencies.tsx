import { useState, useEffect } from "react";
import Overlay from "../overlay";
import { ImStatsBars } from "react-icons/im";
import useCurrencies from "../../../hooks/master_setup/useCurrencies";
import type { Currency, CreateCurrencyDTO } from "../../../hooks/master_setup/useCurrencies";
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
    currencies: Currency[];
    pagination: PaginationState;
    loading: boolean;
    setForm: (arg: boolean) => void;
    form: boolean;
    filterStatus: "all" | "active" | "inactive";
    setFilterStatus: (status: "all" | "active" | "inactive") => void;
    query: string;
    setQuery: (value: string) => void;
    onDelete: (id: number) => Promise<void>;
    onRefresh: () => Promise<void>;
    onEdit: (currency: Currency) => void;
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
};

const hideTransitionAnime: React.CSSProperties = {
  position: "fixed",
  top: "500px",
  left: "50px",
  opacity: 0,
  pointerEvents: "none",
  transition: "all 0.3s ease-out",
};

export default function CurrenciesForm() {
  const { 
    currencies, 
    pagination,
    loading, 
    fetchCurrencies, 
    createCurrency, 
    updateCurrency,
    deleteCurrency 
  } = useCurrencies();

  const [form, setForm] = useState<boolean>(false);
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "inactive">("all");
  const [query, setQuery] = useState("");
  const [editingCurrency, setEditingCurrency] = useState<Currency | null>(null);

  useEffect(() => {
    void fetchCurrencies({ paged: true, page: 0, size: pagination.size, q: query, status: filterStatus });
  }, []);

  useEffect(() => {
    void fetchCurrencies({ paged: true, page: 0, size: pagination.size, q: query, status: filterStatus });
  }, [query, filterStatus]);

  const handleDelete = async (id: number) => {
    if (window.confirm("Are you sure you want to delete this currency?")) {
      try {
        await deleteCurrency(id);
      } catch (err) {
        alert("Failed to delete currency");
      }
    }
  };

  const handleRefresh = async () => {
    await fetchCurrencies({ paged: true, page: pagination.page, size: pagination.size, q: query, status: filterStatus });
  };

  const handleOpenCreate = () => {
    setEditingCurrency(null);
    setForm(true);
  };

  const handleEdit = (currency: Currency) => {
    setEditingCurrency(currency);
    setForm(true);
  };

  if (loading && currencies.length === 0) {
    return (
      <div className="table-container">
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <p>Loading currencies...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ position: "relative" }}>
      <Data 
        params={{ 
          currencies, 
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
          onPageChange: (page) => void fetchCurrencies({ paged: true, page, size: pagination.size, q: query, status: filterStatus }),
          onPageSizeChange: (size) => void fetchCurrencies({ paged: true, page: 0, size, q: query, status: filterStatus })
        }} 
      />
      <Form 
        params={{ form, setForm }} 
        onSave={async (data) => {
          if (editingCurrency?.id) {
            return updateCurrency(editingCurrency.id, data);
          }
          return createCurrency(data);
        }}
        editingCurrency={editingCurrency}
        setEditingCurrency={setEditingCurrency}
      />
    </div>
  );
}

function Data({ params }: DataProps) {
  const columns: Column<Currency>[] = [
    { key: 'currencyCode', label: 'Code', sortable: true, width: '100px', render: (value) => <span className="font-semibold text-gray-900">{value}</span> },
    { key: 'currencyName', label: 'Name', sortable: true },
    { key: 'symbol', label: 'Symbol', sortable: true, width: '100px' },
    { key: 'decimalPlaces', label: 'Decimals', sortable: true, width: '100px' },
    { key: 'isActive', label: 'Status', sortable: true, width: '120px', render: (value) => <Badge variant={value ? 'success' : 'danger'}>{value ? 'Active' : 'Inactive'}</Badge> },
  ];

  return (
    <div className="p-0">
      <TableContainer
        title="Currencies Database"
        stats={
          <div className="flex items-center gap-2 rounded-md bg-purple-600 px-3 py-1.5 text-white">
            <ImStatsBars className="h-4 w-4" />
            <span className="text-sm font-semibold">{params.currencies.length} on this page of {params.pagination.totalElements} Currencies</span>
          </div>
        }
        actions={
          <>
            <SearchInput value={params.query} onChange={params.setQuery} placeholder="Search currencies..." />
            <RefreshButton onClick={params.onRefresh} />
            <CreateButton onClick={params.onOpenCreate}>Create Currency</CreateButton>
          </>
        }
      >
        <div className="mb-4 flex gap-2">
          <button onClick={() => params.setFilterStatus("all")} className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${params.filterStatus === "all" ? "bg-purple-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}>All</button>
          <button onClick={() => params.setFilterStatus("active")} className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${params.filterStatus === "active" ? "bg-purple-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}>Active</button>
          <button onClick={() => params.setFilterStatus("inactive")} className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${params.filterStatus === "inactive" ? "bg-purple-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}>Inactive</button>
        </div>
        <DataTable
          data={params.currencies}
          columns={columns}
          rowKey="id"
          loading={params.loading}
          onEdit={params.onEdit}
          onDelete={(row) => params.onDelete(row.id)}
          emptyMessage="No currencies found"
        />
        <ServerPaginationControls pagination={params.pagination} disabled={params.loading} onPageChange={params.onPageChange} onPageSizeChange={params.onPageSizeChange} />
      </TableContainer>
    </div>
  );
}

interface FormExtendedProps extends FormProps {
  onSave: (data: CreateCurrencyDTO) => Promise<Currency>;
  editingCurrency: Currency | null;
  setEditingCurrency: (currency: Currency | null) => void;
}

function Form({ params, onSave, editingCurrency, setEditingCurrency }: FormExtendedProps) {
  const [formData, setFormData] = useState({
    currencyCode: editingCurrency?.currencyCode || "",
    currencyName: editingCurrency?.currencyName || "",
    symbol: editingCurrency?.symbol || "",
    decimalPlaces: editingCurrency?.decimalPlaces?.toString() || "2",
    isActive: editingCurrency?.isActive ?? true
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editingCurrency) {
      setFormData({
        currencyCode: editingCurrency.currencyCode,
        currencyName: editingCurrency.currencyName,
        symbol: editingCurrency.symbol || "",
        decimalPlaces: editingCurrency.decimalPlaces.toString(),
        isActive: editingCurrency.isActive
      });
      return;
    }

    if (params.form) {
      setFormData({
        currencyCode: "",
        currencyName: "",
        symbol: "",
        decimalPlaces: "2",
        isActive: true
      });
    }
  }, [editingCurrency, params.form]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setFormData({
      ...formData,
      [name]: type === "checkbox" ? checked : value
    });
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.currencyCode.trim()) {
      newErrors.currencyCode = "Currency code is required";
    } else if (formData.currencyCode.length !== 3) {
      newErrors.currencyCode = "Must be exactly 3 characters";
    } else if (!/^[A-Z]{3}$/.test(formData.currencyCode)) {
      newErrors.currencyCode = "Must be 3 uppercase letters";
    }

    if (!formData.currencyName.trim()) {
      newErrors.currencyName = "Currency name is required";
    }

    const decimalPlaces = parseInt(formData.decimalPlaces);
    if (isNaN(decimalPlaces) || decimalPlaces < 0 || decimalPlaces > 6) {
      newErrors.decimalPlaces = "Must be between 0 and 6";
    }

    if (formData.symbol && formData.symbol.length > 10) {
      newErrors.symbol = "Symbol too long (max 10 characters)";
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
      const currencyData: CreateCurrencyDTO = {
        currencyCode: formData.currencyCode,
        currencyName: formData.currencyName,
        symbol: formData.symbol || undefined,
        decimalPlaces: parseInt(formData.decimalPlaces),
        isActive: formData.isActive
      };

      await onSave(currencyData);

      setFormData({
        currencyCode: "",
        currencyName: "",
        symbol: "",
        decimalPlaces: "2",
        isActive: true
      });
      setErrors({});
      setEditingCurrency(null);
      params.setForm(false);
    } catch (err) {
      setErrors({ submit: editingCurrency ? 'Failed to update currency. Please try again.' : 'Failed to save currency. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section style={
      params.form
        ? { ...showTransitionAnime, display: "flex", justifyContent: "center", alignItems: "center", width: "100vw", height: "100vh", zIndex: 1, backgroundColor: "rgba(0,0,0,0.5)" }
        : { ...hideTransitionAnime, height: "0px", overflow: "hidden", zIndex: -2 }
    }>
      <form className="form" onSubmit={(e) => e.preventDefault()}>
        <h3 style={{ marginBottom: '20px', textAlign: 'center', color: '#333' }}>
          {editingCurrency ? 'Edit Currency' : 'Add New Currency'}
        </h3>

        <div className="formRow">
          <label className="label">Currency Code *</label>
          <input 
            name="currencyCode" 
            value={formData.currencyCode} 
            onChange={handleChange} 
            className="input dbColor" 
            maxLength={3}
            placeholder="e.g., USD"
            style={{ textTransform: 'uppercase' }}
            disabled={isSubmitting}
          />
        </div>
        <div style={{ width: "100%", display: 'flex' }}>
          {errors.currencyCode && <span className="error">{errors.currencyCode}</span>}
        </div>

        <div className="formRow">
          <label className="label">Currency Name *</label>
          <input 
            name="currencyName" 
            value={formData.currencyName} 
            onChange={handleChange} 
            className="input dbColor"
            placeholder="e.g., US Dollar"
            disabled={isSubmitting}
          />
        </div>
        <div style={{ width: "100%", display: 'flex' }}>
          {errors.currencyName && <span className="error">{errors.currencyName}</span>}
        </div>

        <div className="formRow">
          <label className="label">Symbol</label>
          <input 
            name="symbol" 
            value={formData.symbol} 
            onChange={handleChange} 
            className="input dbColor"
            placeholder="e.g., $"
            maxLength={10}
            disabled={isSubmitting}
          />
        </div>
        <div style={{ width: "100%", display: 'flex' }}>
          {errors.symbol && <span className="error">{errors.symbol}</span>}
        </div>

        <div className="formRow">
          <label className="label">Decimal Places *</label>
          <select 
            name="decimalPlaces" 
            value={formData.decimalPlaces} 
            onChange={handleChange} 
            className="select dbColor"
            disabled={isSubmitting}
          >
            <option value="0">0</option>
            <option value="1">1</option>
            <option value="2">2 (Standard)</option>
            <option value="3">3</option>
            <option value="4">4</option>
            <option value="5">5</option>
            <option value="6">6</option>
          </select>
        </div>
        <div style={{ width: "100%", display: 'flex' }}>
          {errors.decimalPlaces && <span className="error">{errors.decimalPlaces}</span>}
        </div>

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
            {isSubmitting ? 'Saving...' : (editingCurrency ? 'Update Currency' : 'Create Currency')}
          </button>

          <button 
            type="button" 
            className="submit lColor1 cancel-button" 
            onClick={() => { setEditingCurrency(null); params.setForm(false); }}
            disabled={isSubmitting}
          >
            Cancel
          </button>
        </div>
      </form>

      <div onClick={() => { setEditingCurrency(null); params.setForm(false); }}>
        <Overlay />
      </div>
    </section>
  );
}