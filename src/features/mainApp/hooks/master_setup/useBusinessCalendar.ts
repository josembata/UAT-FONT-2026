import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

// ================= TYPES (matching backend BusinessCalendar entity) =================
export interface BusinessCalendarEntry {
  id: number;
  businessDate: string;
  isBusinessDay: boolean;
  holidayName: string | null;
  remarks: string | null;
  createdAt: string;
}

export interface CreateBusinessCalendarDTO {
  businessDate: string;
  isBusinessDay?: boolean;
  holidayName?: string;
  remarks?: string;
}

// ================= HOOK =================
export default function useBusinessCalendar() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [calendar, setCalendar] = useState<BusinessCalendarEntry[]>([]);

  const fetchCalendar = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<BusinessCalendarEntry[]>('/foundation/business-calendars');
      setCalendar(response.data);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Failed to fetch business calendar');
      } else {
        setError('An unexpected error occurred');
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const createEntry = async (data: CreateBusinessCalendarDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<BusinessCalendarEntry>('/foundation/business-calendars', data);
      await fetchCalendar();
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Failed to create calendar entry');
      } else {
        setError('An unexpected error occurred');
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateEntry = async (id: number, data: Partial<CreateBusinessCalendarDTO>) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.put<BusinessCalendarEntry>(`/foundation/business-calendars/${id}`, data);
      await fetchCalendar();
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Failed to update calendar entry');
      } else {
        setError('An unexpected error occurred');
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteEntry = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.delete(`/foundation/business-calendars/${id}`);
      await fetchCalendar();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Failed to delete calendar entry');
      } else {
        setError('An unexpected error occurred');
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    calendar,
    loading,
    error,
    fetchCalendar,
    createEntry,
    updateEntry,
    deleteEntry,
  };
}
