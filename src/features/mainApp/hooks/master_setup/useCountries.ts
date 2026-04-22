import { useRef, useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";
import { DEFAULT_SERVER_PAGE_SIZE, EMPTY_PAGINATION, type PaginationState, normalizePagePayload } from "../../shared/utils/pagination";

// ================= TYPES (MATCHING BACKEND) =================
export interface Country {
  id: number;
  isoCode2: string;
  isoCode3: string | null;
  countryName: string;
  nationalityName: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface CreateCountryDTO {
  isoCode2: string;
  isoCode3?: string;
  countryName: string;
  nationalityName?: string;
  isActive?: boolean;
}

interface FetchCountriesOptions {
  paged?: boolean;
  page?: number;
  size?: number;
  q?: string;
  status?: string;
}

// ================= HOOK =================
export default function useCountries() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [countries, setCountries] = useState<Country[]>([]);
  const [pagination, setPagination] = useState<PaginationState>(EMPTY_PAGINATION);
  const lastRequestRef = useRef<FetchCountriesOptions>({});

  const fetchCountries = async (options?: FetchCountriesOptions) => {
    setLoading(true);
    setError(null);
    try {
      const request = { ...lastRequestRef.current, ...options };
      const shouldPage = Boolean(request.paged);
      const response = await api.get<unknown>('/foundation/countries', {
        params: shouldPage ? {
          page: request.page ?? pagination.page,
          size: request.size ?? pagination.size ?? DEFAULT_SERVER_PAGE_SIZE,
          q: request.q ?? "",
          status: request.status ?? "all",
        } : undefined,
        transformResponse: [(data) => {
          try {
            const parsed = JSON.parse(data);
            
            if (Array.isArray(parsed)) {
              return parsed.map((country: any) => ({
                id: country.id,
                isoCode2: country.isoCode2,
                isoCode3: country.isoCode3,
                countryName: country.countryName,
                nationalityName: country.nationalityName,
                isActive: country.isActive,
                createdAt: country.createdAt,
              }));
            }
            return parsed;
          } catch (parseError) {
            console.error('Failed to parse response, using regex fallback');
            const text = data as string;
            
            try {
              // Use Map to deduplicate by ID
              const countryMap = new Map<number, Country>();
              const matches = text.matchAll(/\{"id":(\d+),"isoCode2":"([^"]+)","isoCode3":"([^"]*)","countryName":"([^"]+)","nationalityName":"([^"]*)","isActive":(true|false),"createdAt":"([^"]+)"/g);
              
              for (const match of matches) {
                const id = parseInt(match[1]);
                // Only add if not already in map (deduplicate)
                if (!countryMap.has(id)) {
                  countryMap.set(id, {
                    id: id,
                    isoCode2: match[2],
                    isoCode3: match[3] || null,
                    countryName: match[4],
                    nationalityName: match[5] || null,
                    isActive: match[6] === 'true',
                    createdAt: match[7],
                  });
                }
              }
              
              const extractedCountries = Array.from(countryMap.values());
              console.log(`Extracted ${extractedCountries.length} unique countries`);
              return extractedCountries;
            } catch (regexError) {
              console.error('Failed to extract with regex:', regexError);
            }
            
            throw new Error('Invalid JSON response from server');
          }
        }]
      });
      
      if (shouldPage) {
        const normalized = normalizePagePayload<Country>(response.data, request.size ?? pagination.size);
        setCountries(normalized.items);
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

      const items = Array.isArray(response.data) ? response.data : [];
      setCountries(items);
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
      console.error('Fetch countries error:', err);
      if (axios.isAxiosError(err)) {
        setError(err.message || 'Failed to fetch countries');
      } else {
        setError('An unexpected error occurred');
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const fetchCountry = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<Country>(`/foundation/countries/${id}`, {
        transformResponse: [(data) => {
          const parsed = JSON.parse(data);
          const { currencies, ...cleanCountry } = parsed;
          return cleanCountry;
        }]
      });
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Failed to fetch country');
      } else {
        setError('An unexpected error occurred');
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const createCountry = async (data: CreateCountryDTO) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post<Country>('/foundation/countries', data);
      await fetchCountries(lastRequestRef.current);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Failed to create country');
      } else {
        setError('An unexpected error occurred');
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateCountry = async (id: number, data: Partial<CreateCountryDTO>) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.put<Country>(`/foundation/countries/${id}`, data);
      await fetchCountries(lastRequestRef.current);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Failed to update country');
      } else {
        setError('An unexpected error occurred');
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteCountry = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      await api.delete(`/foundation/countries/${id}`);
      await fetchCountries(lastRequestRef.current);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Failed to delete country');
      } else {
        setError('An unexpected error occurred');
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    countries,
    loading,
    error,
    pagination,
    fetchCountries,
    fetchCountry,
    createCountry,
    updateCountry,
    deleteCountry,
  };
}






// OG CODE
// import { useState } from "react";
// import axios from "axios";
// import { api } from "../../../../config/api";

// // ================= TYPES (MATCHING BACKEND) =================
// export interface Country {
//   id: number;
//   isoCode2: string;
//   isoCode3: string | null;
//   countryName: string;
//   nationalityName: string | null;
//   isActive: boolean;
//   createdAt: string;
// }

// export interface CreateCountryDTO {
//   isoCode2: string;
//   isoCode3?: string;
//   countryName: string;
//   nationalityName?: string;
//   isActive?: boolean;
// }

// // ================= HOOK =================
// export default function useCountries() {
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState<string | null>(null);
//   const [countries, setCountries] = useState<Country[]>([]);

//   const fetchCountries = async () => {
//     setLoading(true);
//     setError(null);
//     try {
//       const response = await api.get<Country[]>('/foundation/countries');
//       setCountries(response.data);
//       return response.data;
//     } catch (err) {
//       if (axios.isAxiosError(err)) {
//         setError(err.response?.data?.message || 'Failed to fetch countries');
//       } else {
//         setError('An unexpected error occurred');
//       }
//       throw err;
//     } finally {
//       setLoading(false);
//     }
//   };

//   const fetchCountry = async (id: number) => {
//     setLoading(true);
//     setError(null);
//     try {
//       const response = await api.get<Country>(`/foundation/countries/${id}`);
//       return response.data;
//     } catch (err) {
//       if (axios.isAxiosError(err)) {
//         setError(err.response?.data?.message || 'Failed to fetch country');
//       } else {
//         setError('An unexpected error occurred');
//       }
//       throw err;
//     } finally {
//       setLoading(false);
//     }
//   };

//   const createCountry = async (data: CreateCountryDTO) => {
//     setLoading(true);
//     setError(null);
//     try {
//       const response = await api.post<Country>('/foundation/countries', data);
//       await fetchCountries();
//       return response.data;
//     } catch (err) {
//       if (axios.isAxiosError(err)) {
//         setError(err.response?.data?.message || 'Failed to create country');
//       } else {
//         setError('An unexpected error occurred');
//       }
//       throw err;
//     } finally {
//       setLoading(false);
//     }
//   };

//   const updateCountry = async (id: number, data: Partial<CreateCountryDTO>) => {
//     setLoading(true);
//     setError(null);
//     try {
//       const response = await api.put<Country>(`/foundation/countries/${id}`, data);
//       await fetchCountries();
//       return response.data;
//     } catch (err) {
//       if (axios.isAxiosError(err)) {
//         setError(err.response?.data?.message || 'Failed to update country');
//       } else {
//         setError('An unexpected error occurred');
//       }
//       throw err;
//     } finally {
//       setLoading(false);
//     }
//   };

//   const deleteCountry = async (id: number) => {
//     setLoading(true);
//     setError(null);
//     try {
//       await api.delete(`/foundation/countries/${id}`);
//       await fetchCountries();
//     } catch (err) {
//       if (axios.isAxiosError(err)) {
//         setError(err.response?.data?.message || 'Failed to delete country');
//       } else {
//         setError('An unexpected error occurred');
//       }
//       throw err;
//     } finally {
//       setLoading(false);
//     }
//   };

//   return {
//     countries,
//     loading,
//     error,
//     fetchCountries,
//     fetchCountry,
//     createCountry,
//     updateCountry,
//     deleteCountry,
//   };
// }