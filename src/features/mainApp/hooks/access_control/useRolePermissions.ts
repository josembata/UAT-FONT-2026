import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

interface BasicRoleRef {
  id: number;
  roleCode?: string;
  roleName?: string;
}

interface BasicPermissionRef {
  id: number;
  permissionCode?: string;
  permissionName?: string;
  module?: {
    id: number;
    moduleCode?: string;
    moduleName?: string;
  } | null;
}

export interface RolePermission {
  id: number;
  role: BasicRoleRef;
  permission: BasicPermissionRef;
  canCreate: boolean;
  canView: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canApprove: boolean;
  createdAt?: string | null;
}

export interface SaveRolePermissionDTO {
  id?: number;
  role: { id: number };
  permission: { id: number };
  canCreate: boolean;
  canView: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canApprove: boolean;
}

const normalizeList = (payload: unknown): RolePermission[] => {
  if (Array.isArray(payload)) {
    return payload as RolePermission[];
  }

  if (payload && typeof payload === "object") {
    const data = payload as { data?: unknown; content?: unknown; items?: unknown; results?: unknown };
    const candidates = [data.data, data.content, data.items, data.results];
    for (const candidate of candidates) {
      if (Array.isArray(candidate)) {
        return candidate as RolePermission[];
      }
    }
  }

  return [];
};

export default function useRolePermissions() {
  const [rolePermissions, setRolePermissions] = useState<RolePermission[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchRolePermissions = async (roleId?: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<unknown>("/foundation/role-permissions", {
        params: roleId ? { roleId } : undefined,
      });
      const normalized = normalizeList(response.data);
      setRolePermissions(normalized);
      return normalized;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch role permissions");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const saveRolePermission = async (data: SaveRolePermissionDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<RolePermission>("/foundation/role-permissions", data);
      await fetchRolePermissions();
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to save role permission");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteRolePermission = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.delete(`/foundation/role-permissions/${id}`);
      await fetchRolePermissions();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to delete role permission");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    rolePermissions,
    loading,
    error,
    fetchRolePermissions,
    saveRolePermission,
    deleteRolePermission,
  };
}
