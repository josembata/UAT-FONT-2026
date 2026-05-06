import { useState, useMemo, type ReactNode } from 'react';
import { FaArrowUpLong, FaArrowDownLong } from 'react-icons/fa6';
import { HiOutlinePencilSquare, HiOutlineTrash, HiOutlineEye } from 'react-icons/hi2';

export interface Column<T> {
  key: string;
  label: string;
  sortable?: boolean;
  render?: (value: any, row: T) => ReactNode;
  width?: string;
  align?: 'left' | 'center' | 'right';
}

export function StatsPill({ children }: { children: ReactNode }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-[6px] border border-[rgba(201,169,97,0.22)] bg-[#faf5e8] px-3 py-1.5 text-xs font-semibold text-[#0f2840]">
      {children}
    </div>
  );
}

export interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  onEdit?: (row: T) => void;
  onDelete?: (row: T) => void;
  onView?: (row: T) => void;
  loading?: boolean;
  emptyMessage?: string;
  rowKey: keyof T;
  showSerialNumber?: boolean;
  serialNumberStart?: number;
}

export function DataTable<T extends Record<string, any>>({
  data,
  columns,
  onEdit,
  onDelete,
  onView,
  loading = false,
  emptyMessage = 'No data available',
  rowKey,
  showSerialNumber = true,
  serialNumberStart = 1,
}: DataTableProps<T>) {
  const [sortField, setSortField] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  const handleSort = (key: string) => {
    if (sortField === key) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(key);
      setSortDirection('asc');
    }
  };

  const sortedData = useMemo(() => {
    if (!sortField) return data;

    return [...data].sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];

      if (aVal === null || aVal === undefined) return 1;
      if (bVal === null || bVal === undefined) return -1;

      const comparison = String(aVal).localeCompare(String(bVal), undefined, {
        numeric: true,
        sensitivity: 'base',
      });

      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [data, sortField, sortDirection]);

  const hasActions = onEdit || onDelete || onView;
  const totalColumns = columns.length + (hasActions ? 1 : 0) + (showSerialNumber ? 1 : 0);

  return (
    <div className="inv-data-table-shell inv-route-form-hidden overflow-hidden rounded-[10px] border border-[rgba(10,50,79,0.1)] bg-[rgba(255,255,255,0.96)] shadow-[0_2px_8px_rgba(12,26,46,0.035)] backdrop-blur-xl">
      <div className="inv-data-table-scroll overflow-x-auto pb-1">
      <table className="inv-data-table w-max min-w-full divide-y divide-gray-200">
        <thead className="bg-[linear-gradient(180deg,#fbfdff,#f4f8fb)]">
          <tr>
            {showSerialNumber && (
              <th className="w-[72px] px-5 py-4 text-left text-[10.5px] font-bold uppercase tracking-[0.16em] text-[var(--color-slate-500)]">
                S/No.
              </th>
            )}
            {columns.map((column) => (
              <th
                key={column.key}
                onClick={() => column.sortable && handleSort(column.key)}
                className={`
                  px-5 py-4 text-left text-[10.5px] font-bold uppercase tracking-[0.16em] text-[var(--color-slate-500)]
                  ${column.sortable ? 'cursor-pointer select-none hover:bg-[rgba(10,50,79,0.04)]' : ''}
                  ${column.align === 'center' ? 'text-center' : column.align === 'right' ? 'text-right' : 'text-left'}
                `}
                style={{ width: column.width }}
              >
                <div className="flex items-center gap-2">
                  <span>{column.label}</span>
                  {column.sortable && (
                    <span className="flex flex-col">
                      {sortField === column.key ? (
                        sortDirection === 'asc' ? (
                          <FaArrowUpLong className="h-3 w-3 text-[var(--color-gold-400)]" />
                        ) : (
                          <FaArrowDownLong className="h-3 w-3 text-[var(--color-gold-400)]" />
                        )
                      ) : (
                        <FaArrowDownLong className="h-3 w-3 text-[var(--color-slate-300)]" />
                      )}
                    </span>
                  )}
                </div>
              </th>
            ))}
            {hasActions && (
              <th className="px-5 py-4 text-center text-[10.5px] font-bold uppercase tracking-[0.16em] text-[var(--color-slate-500)]">
                Actions
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-[rgba(10,50,79,0.06)] bg-white">
          {loading ? (
            <tr>
              <td colSpan={totalColumns} className="px-4 py-16 text-center">
                <div className="flex items-center justify-center gap-2">
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-[var(--color-gold-400)] border-t-transparent"></div>
                  <span className="text-sm text-[var(--color-slate-500)]">Loading...</span>
                </div>
              </td>
            </tr>
          ) : sortedData.length === 0 ? (
            <tr>
              <td colSpan={totalColumns} className="px-4 py-16 text-center text-sm text-[var(--color-slate-500)]">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            sortedData.map((row, index) => (
              <tr
                key={String(row[rowKey])}
                className="transition-colors hover:bg-[rgba(242,247,251,0.9)]"
              >
                {showSerialNumber && (
                  <td className="whitespace-nowrap px-5 py-4 text-[13px] font-semibold text-[var(--color-slate-500)]">
                    {serialNumberStart + index}
                  </td>
                )}
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={`
                      whitespace-nowrap px-5 py-4 text-[13px] text-[var(--color-ink-900)]
                      ${column.align === 'center' ? 'text-center' : column.align === 'right' ? 'text-right' : 'text-left'}
                    `}
                  >
                    {column.render ? column.render(row[column.key], row) : row[column.key]}
                  </td>
                ))}
                {hasActions && (
                  <td className="whitespace-nowrap px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-2">
                      {onView && (
                        <button
                          onClick={() => onView(row)}
                          className="rounded-[6px] bg-[linear-gradient(135deg,#0f6b82,#1b9aaa)] p-2.5 text-white shadow-[0_6px_14px_rgba(15,107,130,0.12)] transition-all hover:-translate-y-0.5 hover:brightness-105"
                          title="View"
                        >
                          <HiOutlineEye className="h-4 w-4" />
                        </button>
                      )}
                      {onEdit && (
                        <button
                          onClick={() => onEdit(row)}
                          className="rounded-[6px] bg-[linear-gradient(135deg,#0d3b66,#1f7a8c)] p-2.5 text-white shadow-[0_6px_14px_rgba(13,59,102,0.12)] transition-all hover:-translate-y-0.5 hover:brightness-105"
                          title="Edit"
                        >
                          <HiOutlinePencilSquare className="h-4 w-4" />
                        </button>
                      )}
                      {onDelete && (
                        <button
                          onClick={() => onDelete(row)}
                          className="rounded-[6px] bg-[linear-gradient(135deg,#8f2d56,#c73e1d)] p-2.5 text-white shadow-[0_6px_14px_rgba(143,45,86,0.11)] transition-all hover:-translate-y-0.5 hover:brightness-105"
                          title="Delete"
                        >
                          <HiOutlineTrash className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))
          )}
        </tbody>
      </table>
      </div>
    </div>
  );
}

export function Badge({ children, variant = 'default' }: { children: ReactNode; variant?: 'success' | 'danger' | 'warning' | 'info' | 'default' }) {
  const variants = {
    success: 'border-[rgba(10,110,95,0.14)] bg-[rgba(10,110,95,0.08)] text-[#0a6e5f]',
    danger: 'border-[rgba(143,45,86,0.16)] bg-[rgba(143,45,86,0.08)] text-[#8f2d56]',
    warning: 'border-[rgba(183,121,31,0.16)] bg-[rgba(183,121,31,0.1)] text-[#9a6700]',
    info: 'border-[rgba(15,107,130,0.16)] bg-[rgba(15,107,130,0.08)] text-[#0f6b82]',
    default: 'border-[rgba(10,50,79,0.1)] bg-[rgba(10,50,79,0.05)] text-[var(--color-ink-800)]',
  };

  return (
    <span className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold ${variants[variant]}`}>
      {children}
    </span>
  );
}

export function TableContainer({ children, title, subtitle, stats, actions }: { children: ReactNode; title?: string; subtitle?: ReactNode; stats?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="inv-route-form-hidden space-y-4 max-w-full overflow-hidden">
      {(title || stats || actions) && (
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-[10px] border border-[rgba(10,50,79,0.1)] bg-[linear-gradient(180deg,#ffffff,#f8fafc)] px-5 py-4 shadow-[0_2px_8px_rgba(12,26,46,0.025)] max-w-full">
          <div className="flex min-w-0 flex-1 flex-wrap items-start gap-3 max-w-full">
            {title && (
              <div>
                <h2 className="text-xl font-black text-[var(--color-ink-950)]">{title}</h2>
                {subtitle ? <div className="mt-1 text-xs font-medium uppercase tracking-[0.08em] text-[var(--color-slate-500)]">{subtitle}</div> : null}
              </div>
            )}
            {stats && <div>{stats}</div>}
          </div>
          {actions && <div className="flex w-full flex-wrap items-center justify-start gap-2 md:w-auto md:justify-end">{actions}</div>}
        </div>
      )}
      {children}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder = 'Search...' }: { value: string; onChange: (value: string) => void; placeholder?: string }) {
  return (
    <div className="relative w-full md:w-auto">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-slate-400)]">⌕</span>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full min-w-0 rounded-[6px] border border-[rgba(10,50,79,0.12)] bg-white pl-8 pr-4 py-2.5 text-sm text-[var(--color-ink-900)] shadow-[inset_0_1px_2px_rgba(12,26,46,0.02)] focus:border-[rgba(201,169,97,0.7)] focus:bg-[#faf5e8] focus:outline-none focus:ring-0 md:min-w-[240px]"
      />
    </div>
  );
}

export function Pagination({
  currentPage,
  totalPages,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
}: {
  currentPage: number;
  totalPages: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}) {
  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  return (
    <div className="inv-route-form-hidden flex flex-col gap-4 rounded-[10px] border border-[rgba(10,50,79,0.1)] bg-[linear-gradient(180deg,#ffffff,#f8fafc)] px-4 py-4 shadow-[0_3px_10px_rgba(12,26,46,0.03)] sm:px-5 md:flex-row md:items-center md:justify-between">
      <div className="text-sm text-[var(--color-slate-500)]">
        Showing <span className="font-semibold">{startItem}</span> to <span className="font-semibold">{endItem}</span> of{' '}
        <span className="font-semibold">{totalItems}</span> results
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center justify-between gap-2 sm:justify-start">
          <label className="text-sm text-gray-700">Rows per page:</label>
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </div>
        <div className="flex gap-1">
          <button
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className="flex-1 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
          >
            Previous
          </button>
          <button
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="flex-1 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
