import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

export interface JournalLine {
  id: number;
  lineNo: number;
  account: {
    id: number;
    accountCode?: string;
    accountName?: string;
    accountType?: string;
  } | null;
  lineDescription?: string | null;
  debitAmount: number;
  creditAmount: number;
}

export interface ManualJournalEntry {
  id: number;
  journalReference: string;
  fund?: {
    id: number;
    fundName?: string;
    fundCode?: string;
    baseCurrency?: {
      id: number;
      currencyCode?: string;
      currencyName?: string;
    } | null;
  } | null;
  sourceType: string;
  sourceReference?: string | null;
  journalDate: string;
  description?: string | null;
  status: "DRAFT" | "POSTED" | "REVERSED";
  totalDebit: number;
  totalCredit: number;
  postedAt?: string | null;
  createdAt?: string;
  lines: JournalLine[];
}

export interface ManualJournalLineInput {
  accountCode: string;
  debit: number;
  credit: number;
  description?: string;
}

export interface CreateManualJournalDTO {
  journalDate: string;
  fundId?: number;
  description?: string;
  lines: ManualJournalLineInput[];
}

export default function useManualJournals() {
  const [journals, setJournals] = useState<ManualJournalEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchJournals = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<ManualJournalEntry[]>("/transaction/accounting/journals");
      setJournals(response.data);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch journals");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const createManualJournal = async (data: CreateManualJournalDTO) => {
    setLoading(true);
    setError(null);
    try {
      const linesInput = data.lines
        .map((line) => `${line.accountCode}|${line.debit || 0}|${line.credit || 0}|${line.description || ""}`)
        .join("\n");

      const payload = {
        journalDate: data.journalDate,
        fundId: data.fundId,
        description: data.description,
        linesInput,
      };

      const response = await api.post<ManualJournalEntry>("/transaction/accounting/journals/manual", payload);
      await fetchJournals();
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to create manual journal");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const fetchJournalById = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<ManualJournalEntry>(`/transaction/accounting/journals/${id}`);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch journal details");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const postJournal = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.post(`/transaction/accounting/journals/${id}/post`);
      await fetchJournals();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to post journal");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteJournal = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.delete(`/transaction/accounting/journals/${id}`);
      await fetchJournals();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to delete journal");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    journals,
    loading,
    error,
    fetchJournals,
    fetchJournalById,
    createManualJournal,
    postJournal,
    deleteJournal,
  };
}
