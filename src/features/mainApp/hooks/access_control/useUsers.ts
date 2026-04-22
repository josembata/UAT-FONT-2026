import { useRef, useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";
import { DEFAULT_SERVER_PAGE_SIZE, EMPTY_PAGINATION, type PaginationState, normalizePagePayload } from "../../shared/utils/pagination";

export interface UserRoleRef {
  id: number;
  roleCode?: string;
  roleName?: string;
}

export interface User {
  id: number;
  username: string;
  fullName: string;
  email: string;
  phoneNumber?: string | null;
  role: UserRoleRef;
  isActive: boolean;
  isLocked: boolean;
  lastLoginAt?: string | null;
  createdAt: string;
  updatedAt?: string | null;
}

export interface SaveUserDTO {
  id?: number;
  username: string;
  fullName: string;
  email: string;
  phoneNumber?: string;
  passwordHash?: string;
  role: { id: number };
  isActive?: boolean;
  isLocked?: boolean;
}

interface FetchUsersOptions {
  paged?: boolean;
  page?: number;
  size?: number;
  q?: string;
  status?: string;
}

const normalizeList = (payload: unknown): User[] => {
  if (Array.isArray(payload)) {
    return payload as User[];
  }

  if (payload && typeof payload === "object") {
    const obj = payload as { data?: unknown; content?: unknown; items?: unknown; results?: unknown };
    const candidates = [obj.data, obj.content, obj.items, obj.results];
    for (const candidate of candidates) {
      if (Array.isArray(candidate)) {
        return candidate as User[];
      }
    }
  }

  return [];
};

export default function useUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<PaginationState>(EMPTY_PAGINATION);
  const lastRequestRef = useRef<FetchUsersOptions>({});

  const fetchUsers = async (options?: FetchUsersOptions) => {
    setLoading(true);
    setError(null);
    try {
      const request = { ...lastRequestRef.current, ...options };
      const shouldPage = Boolean(request.paged);
      const response = await api.get<unknown>("/foundation/users", {
        params: shouldPage ? {
          page: request.page ?? pagination.page,
          size: request.size ?? pagination.size ?? DEFAULT_SERVER_PAGE_SIZE,
          q: request.q ?? "",
          status: request.status ?? "all",
        } : undefined,
      });

      if (shouldPage) {
        const normalized = normalizePagePayload<User>(response.data, request.size ?? pagination.size);
        setUsers(normalized.items);
        setPagination(normalized.pagination);
        lastRequestRef.current = {
          paged: true,
          page: normalized.pagination.page,
          size: normalized.pagination.size,
          q: request.q ?? "",
          status: request.status ?? "all",
        };
        return normalized.items;
      }

      const normalized = normalizeList(response.data);
      setUsers(normalized);
      setPagination({
        page: 0,
        size: normalized.length || DEFAULT_SERVER_PAGE_SIZE,
        totalElements: normalized.length,
        totalPages: 1,
        first: true,
        last: true,
        numberOfElements: normalized.length,
      });
      lastRequestRef.current = {};
      return normalized;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch users");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const saveUser = async (data: SaveUserDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = data.id
        ? await api.put<User>(`/foundation/users/${data.id}`, data)
        : await api.post<User>("/foundation/users", data);
      await fetchUsers(lastRequestRef.current);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to save user");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const approveUser = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.post(`/foundation/users/${id}/approve`);
      await fetchUsers(lastRequestRef.current);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to approve user");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const lockUser = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.post(`/foundation/users/${id}/lock`);
      await fetchUsers(lastRequestRef.current);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to lock user");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const unlockUser = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.post(`/foundation/users/${id}/unlock`);
      await fetchUsers(lastRequestRef.current);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to unlock user");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteUser = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.delete(`/foundation/users/${id}`);
      await fetchUsers(lastRequestRef.current);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to delete user");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    users,
    loading,
    error,
    pagination,
    fetchUsers,
    saveUser,
    approveUser,
    lockUser,
    unlockUser,
    deleteUser,
  };
}
