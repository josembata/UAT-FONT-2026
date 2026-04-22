import { useRef, useState } from "react";
import { api } from "../../../../config/api";
import axios from "axios";
import { DEFAULT_SERVER_PAGE_SIZE, EMPTY_PAGINATION, type PaginationState, normalizePagePayload } from "../../shared/utils/pagination";

export interface Investor {
  id: number;
  investorCode: string;
  displayName: string;
  firstName?: string | null;
  middleName?: string | null;
  lastName?: string | null;
  companyName?: string | null;
  email?: string | null;
  mobileNumber?: string | null;
  investorType?: { id: number; investorTypeName?: string; investorTypeCode?: string } | null;
  investorStatus?: { id: number; statusName?: string; statusCode?: string } | null;
  kycStatus?: { id: number; statusName?: string; statusCode?: string } | null;
  riskCategory?: { id: number; riskName?: string; riskCode?: string } | null;
  linkedUser?: { id: number; username?: string; fullName?: string } | null;
  approvedBy?: { id: number; username?: string; fullName?: string } | null;
  approvedAt?: string | null;
  isPep?: boolean;
  createdAt?: string;
}

export interface CreateInvestorDTO {
  investorCode: string;
  displayName: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  companyName?: string;
  gender?: string;
  dateOfBirth?: string;
  dateOfIncorporation?: string;
  countryOfResidence?: { id: number };
  nationality?: { id: number };
  taxIdentificationNo?: string;
  email?: string;
  mobileNumber?: string;
  alternatePhone?: string;
  linkedUser?: { id: number };
  website?: string;
  physicalAddress?: string;
  postalAddress?: string;
  city?: string;
  postalCode?: string;
  investorType?: { id: number };
  investorStatus?: { id: number };
  kycStatus?: { id: number };
  riskCategory?: { id: number };
  isPep?: boolean;
  isSanctioned?: boolean;
  sourceOfFunds?: string;
  occupation?: string;
  employerName?: string;
}

interface FetchInvestorsOptions {
  paged?: boolean;
  page?: number;
  size?: number;
  q?: string;
}

export default function useInvestors() {
  const [investors, setInvestors] = useState<Investor[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<PaginationState>(EMPTY_PAGINATION);
  const lastRequestRef = useRef<FetchInvestorsOptions>({});

  const fetchInvestors = async (options?: FetchInvestorsOptions) => {
    setLoading(true);
    setError(null);
    try {
      const request = { ...lastRequestRef.current, ...options };
      const shouldPage = Boolean(request.paged);
      const response = await api.get<unknown>("/investor/investors", {
        params: shouldPage ? {
          page: request.page ?? pagination.page,
          size: request.size ?? pagination.size ?? DEFAULT_SERVER_PAGE_SIZE,
          q: request.q ?? "",
        } : undefined,
      });

      if (shouldPage) {
        const normalized = normalizePagePayload<Investor>(response.data, request.size ?? pagination.size);
        setInvestors(normalized.items);
        setPagination(normalized.pagination);
        lastRequestRef.current = {
          paged: true,
          page: normalized.pagination.page,
          size: normalized.pagination.size,
          q: request.q ?? "",
        };
        return normalized.items;
      }

      const items = Array.isArray(response.data) ? response.data as Investor[] : [];
      setInvestors(items);
      setPagination({
        page: 0,
        size: items.length || DEFAULT_SERVER_PAGE_SIZE,
        totalElements: items.length,
        totalPages: 1,
        first: true,
        last: true,
        numberOfElements: items.length,
      });
      lastRequestRef.current = {};
      return items;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch investors");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const createInvestor = async (data: CreateInvestorDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<Investor>("/investor/investors", data);
      await fetchInvestors(lastRequestRef.current);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to create investor");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateInvestor = async (id: number, data: Partial<CreateInvestorDTO>) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.put<Investor>(`/investor/investors/${id}`, data);
      await fetchInvestors(lastRequestRef.current);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to update investor");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteInvestor = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.delete(`/investor/investors/${id}`);
      await fetchInvestors(lastRequestRef.current);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to delete investor");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const approveInvestor = async (id: number) => {
    await api.post(`/investor/investors/${id}/approve`);
    await fetchInvestors(lastRequestRef.current);
  };

  return {
    investors,
    loading,
    error,
    pagination,
    fetchInvestors,
    createInvestor,
    updateInvestor,
    deleteInvestor,
    approveInvestor,
  };
}
