import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

export interface Permission {
  id: number;
  permissionCode: string;
  permissionName: string;
  module: {
    id: number;
    moduleCode?: string;
    moduleName?: string;
  } | null;
  description: string | null;
  createdAt: string;
  updatedAt?: string | null;
}

export interface CreatePermissionDTO {
  permissionCode: string;
  permissionName: string;
  module: { id: number };
  description?: string;
}

export default function usePermissions() {
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toPermission = (value: unknown, fallbackId: number): Permission | null => {
    if (!value || typeof value !== "object") {
      return null;
    }

    const raw = value as Record<string, unknown>;
    const resolvedId = Number(raw.id ?? raw.permission_id ?? raw.permissionId ?? fallbackId);
    const id = Number.isFinite(resolvedId) && resolvedId > 0 ? resolvedId : fallbackId;

    const permissionCode = String(raw.permissionCode ?? raw.permission_code ?? "");
    const permissionName = String(raw.permissionName ?? raw.permission_name ?? "");
    if (!permissionCode && !permissionName) {
      return null;
    }

    const moduleRaw = raw.module && typeof raw.module === "object"
      ? (raw.module as Record<string, unknown>)
      : null;

    return {
      id,
      permissionCode,
      permissionName,
      module: moduleRaw
        ? {
            id: Number(moduleRaw.id ?? 0),
            moduleCode: moduleRaw.moduleCode != null ? String(moduleRaw.moduleCode) : (moduleRaw.module_code != null ? String(moduleRaw.module_code) : undefined),
            moduleName: moduleRaw.moduleName != null ? String(moduleRaw.moduleName) : (moduleRaw.module_name != null ? String(moduleRaw.module_name) : undefined),
          }
        : null,
      description: raw.description != null ? String(raw.description) : null,
      createdAt: String(raw.createdAt ?? raw.created_at ?? ""),
      updatedAt: raw.updatedAt != null ? String(raw.updatedAt) : (raw.updated_at != null ? String(raw.updated_at) : null),
    };
  };

  const collectCandidateArrays = (payload: unknown, maxDepth = 5, seen = new Set<unknown>()): unknown[][] => {
    if (!payload || maxDepth < 0 || seen.has(payload)) {
      return [];
    }
    seen.add(payload);

    if (typeof payload === "string") {
      const trimmed = payload.trim();
      if ((trimmed.startsWith("{") && trimmed.endsWith("}")) || (trimmed.startsWith("[") && trimmed.endsWith("]"))) {
        try {
          const parsed = JSON.parse(trimmed);
          return collectCandidateArrays(parsed, maxDepth - 1, seen);
        } catch {
          return [];
        }
      }
      return [];
    }

    if (Array.isArray(payload)) {
      return [payload];
    }

    if (typeof payload !== "object") {
      return [];
    }

    const obj = payload as Record<string, unknown>;
    const keys = ["content", "data", "permissions", "items", "results", "rows", "records"];
    const arrays: unknown[][] = [];

    for (const key of keys) {
      const value = obj[key];
      if (Array.isArray(value)) {
        arrays.push(value);
      }
    }

    const objectValues = Object.values(obj);
    const objectEntries = objectValues.filter((value) => value && typeof value === "object" && !Array.isArray(value));
    if (objectEntries.length > 0) {
      arrays.push(objectEntries);
    }

    for (const value of Object.values(obj)) {
      arrays.push(...collectCandidateArrays(value, maxDepth - 1, seen));
    }

    return arrays;
  };

  const normalizePermissions = (payload: unknown): Permission[] => {
    const candidateArrays = collectCandidateArrays(payload);
    for (const candidate of candidateArrays) {
      const mapped = candidate
        .map((entry, index) => toPermission(entry, index + 1))
        .filter((entry): entry is Permission => entry !== null);
      if (mapped.length > 0) {
        return mapped;
      }
    }
    return [];
  };

  const fetchPermissions = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<unknown>("/foundation/permissions");
      const normalized = normalizePermissions(response.data);
      setPermissions(normalized);

      return normalized;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch permissions");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const createPermission = async (data: CreatePermissionDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<Permission>("/foundation/permissions", data);
      await fetchPermissions();
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to create permission");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updatePermission = async (id: number, data: Partial<CreatePermissionDTO>) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.put<Permission>(`/foundation/permissions/${id}`, data);
      await fetchPermissions();
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to update permission");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deletePermission = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.delete(`/foundation/permissions/${id}`);
      await fetchPermissions();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to delete permission");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    permissions,
    loading,
    error,
    fetchPermissions,
    createPermission,
    updatePermission,
    deletePermission,
  };
}
