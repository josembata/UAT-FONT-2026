import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

export interface Role {
  id: number;
  roleCode: string;
  roleName: string;
  description: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string | null;
}

export interface CreateRoleDTO {
  roleCode: string;
  roleName: string;
  description?: string;
  isActive?: boolean;
}

export default function useRoles() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchRoles = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<Role[]>("/foundation/roles");
      setRoles(response.data);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch roles");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const createRole = async (data: CreateRoleDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<Role>("/foundation/roles", data);
      await fetchRoles();
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to create role");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateRole = async (id: number, data: Partial<CreateRoleDTO>) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.put<Role>(`/foundation/roles/${id}`, data);
      await fetchRoles();
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to update role");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteRole = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.delete(`/foundation/roles/${id}`);
      await fetchRoles();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to delete role");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    roles,
    loading,
    error,
    fetchRoles,
    createRole,
    updateRole,
    deleteRole,
  };
}
