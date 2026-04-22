export const DEFAULT_SERVER_PAGE_SIZE = 10;

export interface PaginationState {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
  numberOfElements: number;
}

export interface ApiPageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
  numberOfElements: number;
}

export const EMPTY_PAGINATION: PaginationState = {
  page: 0,
  size: DEFAULT_SERVER_PAGE_SIZE,
  totalElements: 0,
  totalPages: 1,
  first: true,
  last: true,
  numberOfElements: 0,
};

function isApiPageResponse<T>(payload: unknown): payload is ApiPageResponse<T> {
  if (!payload || typeof payload !== "object") {
    return false;
  }

  const candidate = payload as Partial<ApiPageResponse<T>>;
  return Array.isArray(candidate.content) && typeof candidate.totalElements === "number";
}

export function normalizePagePayload<T>(payload: unknown, fallbackSize = DEFAULT_SERVER_PAGE_SIZE) {
  if (isApiPageResponse<T>(payload)) {
    return {
      items: payload.content,
      pagination: {
        page: payload.page,
        size: payload.size,
        totalElements: payload.totalElements,
        totalPages: payload.totalPages,
        first: payload.first,
        last: payload.last,
        numberOfElements: payload.numberOfElements,
      } satisfies PaginationState,
    };
  }

  const items = Array.isArray(payload) ? payload as T[] : [];
  const totalElements = items.length;
  return {
    items,
    pagination: {
      page: 0,
      size: Math.max(fallbackSize, items.length || fallbackSize),
      totalElements,
      totalPages: 1,
      first: true,
      last: true,
      numberOfElements: totalElements,
    } satisfies PaginationState,
  };
}