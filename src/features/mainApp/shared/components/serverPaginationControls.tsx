import type { PaginationState } from "../utils/pagination";

interface ServerPaginationControlsProps {
  pagination: PaginationState;
  disabled?: boolean;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

export default function ServerPaginationControls({ pagination, disabled = false, onPageChange, onPageSizeChange }: ServerPaginationControlsProps) {
  const derivedTotal = pagination.totalElements > 0
    ? pagination.totalElements
    : pagination.numberOfElements > 0
      ? Math.max(pagination.numberOfElements, pagination.page * pagination.size + pagination.numberOfElements)
      : 0;

  if (derivedTotal === 0 && pagination.totalPages <= 1) {
    return null;
  }

  const start = derivedTotal === 0 ? 0 : pagination.page * pagination.size + 1;
  const end = derivedTotal === 0 ? 0 : Math.min((pagination.page + 1) * pagination.size, derivedTotal);
  const totalPages = Math.max(pagination.totalPages, 1);
  const canGoPrev = !disabled && pagination.page > 0;
  const canGoNext = !disabled && pagination.page + 1 < totalPages;

  return (
    <div className="table-pagination">
      <div className="table-pagination__info">Showing {start}-{end} of {derivedTotal}</div>
      <div className="table-pagination__actions">
        <label className="table-pagination__page-size">
          Rows
          <select
            className="table-pagination__select"
            value={pagination.size}
            onChange={(event) => onPageSizeChange(Number(event.target.value))}
            disabled={disabled}
          >
            {PAGE_SIZE_OPTIONS.map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </label>

        <div className="table-pagination__nav">
          <button type="button" className="table-pagination__button" onClick={() => onPageChange(pagination.page - 1)} disabled={!canGoPrev}>Prev</button>
          <span className="table-pagination__indicator">Page {Math.min(pagination.page + 1, totalPages)} of {totalPages}</span>
          <button type="button" className="table-pagination__button" onClick={() => onPageChange(pagination.page + 1)} disabled={!canGoNext}>Next</button>
        </div>
      </div>
    </div>
  );
}