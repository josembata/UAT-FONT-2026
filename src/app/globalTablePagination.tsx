import { useEffect } from "react";

const DEFAULT_PAGE_SIZE = 10;
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

type PaginationState = {
  currentPage: number;
  pageSize: number;
};

const tableState = new Map<string, PaginationState>();

function getTableKey(table: HTMLTableElement, index: number) {
  const container = table.closest(".table-container");
  const heading = container?.querySelector(".heading span")?.textContent?.trim() ?? "table";
  const headers = Array.from(table.querySelectorAll("thead th"))
    .map((header) => header.textContent?.trim() ?? "")
    .join("|");

  return `${window.location.pathname}::${heading}::${headers}::${index}`;
}

function createButton(label: string, disabled: boolean, onClick: () => void) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "table-pagination__button";
  button.textContent = label;
  button.disabled = disabled;
  button.addEventListener("click", onClick);
  return button;
}

function renderControls(
  table: HTMLTableElement,
  visibleStart: number,
  visibleEnd: number,
  totalRows: number,
  totalPages: number,
  state: PaginationState,
  key: string,
  refreshTables: () => void,
) {
  const controls = document.createElement("div");
  controls.className = "table-pagination";
  controls.dataset.paginationOwner = "global";

  const info = document.createElement("div");
  info.className = "table-pagination__info";
  info.textContent = `Showing ${visibleStart}-${visibleEnd} of ${totalRows}`;

  const actions = document.createElement("div");
  actions.className = "table-pagination__actions";

  const pageSizeLabel = document.createElement("label");
  pageSizeLabel.className = "table-pagination__page-size";
  pageSizeLabel.textContent = "Rows";

  const pageSizeSelect = document.createElement("select");
  pageSizeSelect.className = "table-pagination__select";
  for (const optionValue of PAGE_SIZE_OPTIONS) {
    const option = document.createElement("option");
    option.value = String(optionValue);
    option.textContent = String(optionValue);
    option.selected = optionValue === state.pageSize;
    pageSizeSelect.append(option);
  }

  pageSizeSelect.addEventListener("change", (event) => {
    const nextPageSize = Number((event.target as HTMLSelectElement).value);
    tableState.set(key, { currentPage: 1, pageSize: nextPageSize });
    refreshTables();
  });

  pageSizeLabel.append(pageSizeSelect);

  const nav = document.createElement("div");
  nav.className = "table-pagination__nav";

  nav.append(
    createButton("Prev", state.currentPage === 1, () => {
      tableState.set(key, { ...state, currentPage: state.currentPage - 1 });
      refreshTables();
    }),
  );

  const indicator = document.createElement("span");
  indicator.className = "table-pagination__indicator";
  indicator.textContent = `Page ${state.currentPage} of ${totalPages}`;
  nav.append(indicator);

  nav.append(
    createButton("Next", state.currentPage === totalPages, () => {
      tableState.set(key, { ...state, currentPage: state.currentPage + 1 });
      refreshTables();
    }),
  );

  actions.append(pageSizeLabel, nav);
  controls.append(info, actions);
  table.insertAdjacentElement("afterend", controls);
}

function paginateTables() {
  const tables = Array.from(document.querySelectorAll<HTMLTableElement>(".table-container .table:not([data-pagination-mode='server'])"));

  for (const existingControl of document.querySelectorAll<HTMLElement>(".table-pagination[data-pagination-owner='global']")) {
    existingControl.remove();
  }

  tables.forEach((table, index) => {
    const tbody = table.tBodies[0];
    if (!tbody) {
      return;
    }

    const rows = Array.from(tbody.rows);
    const emptyRows = rows.filter((row) => row.querySelector(".no-results"));
    const dataRows = rows.filter((row) => !row.querySelector(".no-results"));

    emptyRows.forEach((row) => {
      row.style.display = dataRows.length === 0 ? "" : "none";
    });

    if (dataRows.length === 0) {
      return;
    }

    const key = getTableKey(table, index);
    const currentState = tableState.get(key) ?? { currentPage: 1, pageSize: DEFAULT_PAGE_SIZE };
    const totalPages = Math.max(1, Math.ceil(dataRows.length / currentState.pageSize));
    const safePage = Math.min(currentState.currentPage, totalPages);
    const nextState = { ...currentState, currentPage: safePage };
    const startIndex = (safePage - 1) * nextState.pageSize;
    const endIndex = Math.min(startIndex + nextState.pageSize, dataRows.length);

    tableState.set(key, nextState);

    dataRows.forEach((row, rowIndex) => {
      row.style.display = rowIndex >= startIndex && rowIndex < endIndex ? "" : "none";
    });

    if (dataRows.length <= DEFAULT_PAGE_SIZE && nextState.pageSize === DEFAULT_PAGE_SIZE) {
      return;
    }

    renderControls(table, startIndex + 1, endIndex, dataRows.length, totalPages, nextState, key, paginateTables);
  });
}

export default function GlobalTablePagination() {
  useEffect(() => {
    const root = document.getElementById("root");
    if (!root) {
      return undefined;
    }

    let frameId = 0;

    const scheduleRefresh = () => {
      cancelAnimationFrame(frameId);
      frameId = requestAnimationFrame(() => {
        paginateTables();
      });
    };

    scheduleRefresh();

    const observer = new MutationObserver(() => {
      scheduleRefresh();
    });

    observer.observe(root, { childList: true, subtree: true });
    window.addEventListener("resize", scheduleRefresh);

    return () => {
      cancelAnimationFrame(frameId);
      observer.disconnect();
      window.removeEventListener("resize", scheduleRefresh);
    };
  }, []);

  return null;
}