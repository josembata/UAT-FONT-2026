import { useRef, useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";
import { DEFAULT_SERVER_PAGE_SIZE, EMPTY_PAGINATION, type PaginationState, normalizePagePayload } from "../../shared/utils/pagination";

export interface UserSessionUserRef {
  id: number;
  username?: string;
  fullName?: string;
}

export interface UserSession {
  id: number;
  user: UserSessionUserRef;
  loginTime: string;
  logoutTime?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  sessionToken?: string | null;
  isActive: boolean;
}

export interface SaveUserSessionDTO {
  id?: number;
  user: { id: number };
  loginTime?: string;
  logoutTime?: string | null;
  ipAddress?: string;
  userAgent?: string;
  sessionToken?: string;
  isActive?: boolean;
}

const asArray = (payload: unknown): unknown[] => {
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === "object") {
    const container = payload as Record<string, unknown>;
    const candidates = [container.data, container.content, container.items, container.results];
    for (const candidate of candidates) {
      if (Array.isArray(candidate)) return candidate;
    }
  }
  return [];
};

const normalizeSession = (item: unknown): UserSession | null => {
  if (!item || typeof item !== "object") return null;

  const raw = item as Record<string, unknown>;
  const id = Number(raw.id ?? 0);
  if (!id) return null;

  const userRaw = (raw.user && typeof raw.user === "object" ? raw.user : null) as Record<string, unknown> | null;
  const userId = Number(userRaw?.id ?? raw.user_id ?? 0);
  if (!userId) return null;

  const loginTimeValue = raw.loginTime ?? raw.login_time;
  const loginTime = typeof loginTimeValue === "string" ? loginTimeValue : new Date().toISOString();

  const logoutTimeValue = raw.logoutTime ?? raw.logout_time;
  const ipAddressValue = raw.ipAddress ?? raw.ip_address;
  const userAgentValue = raw.userAgent ?? raw.user_agent;
  const sessionTokenValue = raw.sessionToken ?? raw.session_token;
  const isActiveValue = raw.isActive ?? raw.is_active;

  return {
    id,
    user: {
      id: userId,
      username: typeof userRaw?.username === "string" ? userRaw.username : undefined,
      fullName:
        typeof userRaw?.fullName === "string"
          ? userRaw.fullName
          : typeof userRaw?.full_name === "string"
            ? String(userRaw.full_name)
            : undefined,
    },
    loginTime,
    logoutTime: typeof logoutTimeValue === "string" ? logoutTimeValue : null,
    ipAddress: typeof ipAddressValue === "string" ? ipAddressValue : null,
    userAgent: typeof userAgentValue === "string" ? userAgentValue : null,
    sessionToken: typeof sessionTokenValue === "string" ? sessionTokenValue : null,
    isActive: typeof isActiveValue === "boolean" ? isActiveValue : true,
  };
};

const normalizeList = (payload: unknown): UserSession[] => {
  const list = asArray(payload);
  return list.map(normalizeSession).filter((item): item is UserSession => !!item);
};

interface FetchUserSessionsOptions {
  paged?: boolean;
  page?: number;
  size?: number;
}

export default function useUserSessions() {
  const [sessions, setSessions] = useState<UserSession[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<PaginationState>(EMPTY_PAGINATION);
  const lastRequestRef = useRef<FetchUserSessionsOptions>({});

  const fetchUserSessions = async (options?: FetchUserSessionsOptions) => {
    setLoading(true);
    setError(null);
    try {
      const request = { ...lastRequestRef.current, ...options };
      const shouldPage = Boolean(request.paged);
      const response = await api.get<unknown>("/foundation/user-sessions", {
        params: shouldPage ? {
          page: request.page ?? pagination.page,
          size: request.size ?? pagination.size ?? DEFAULT_SERVER_PAGE_SIZE,
        } : undefined,
      });

      if (shouldPage) {
        const normalized = normalizePagePayload<unknown>(response.data, request.size ?? pagination.size);
        const items = normalized.items.map(normalizeSession).filter((item): item is UserSession => !!item);
        setSessions(items);
        setPagination({
          ...normalized.pagination,
          numberOfElements: items.length,
        });
        lastRequestRef.current = {
          paged: true,
          page: normalized.pagination.page,
          size: normalized.pagination.size,
        };
        return items;
      }

      const normalized = normalizeList(response.data);
      setSessions(normalized);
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
        setError(err.response?.data?.message || "Failed to fetch user sessions");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const saveUserSession = async (data: SaveUserSessionDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = data.id
        ? await api.put<UserSession>(`/foundation/user-sessions/${data.id}`, data)
        : await api.post<UserSession>("/foundation/user-sessions", data);
      await fetchUserSessions(lastRequestRef.current);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to save user session");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteUserSession = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.delete(`/foundation/user-sessions/${id}`);
      await fetchUserSessions(lastRequestRef.current);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to delete user session");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    sessions,
    loading,
    error,
    pagination,
    fetchUserSessions,
    saveUserSession,
    deleteUserSession,
  };
}