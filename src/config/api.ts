import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";

export const GLOBAL_API_ERROR_EVENT = "global-api-error";

const API_ERROR_HANDLED_FLAG = "__apiErrorHandled";

export function markApiErrorHandled(error: unknown) {
  if (error && typeof error === "object") {
    (error as Record<string, unknown>)[API_ERROR_HANDLED_FLAG] = true;
  }
}

function isApiErrorHandled(error: unknown) {
  if (!error || typeof error !== "object") return false;
  return (error as Record<string, unknown>)[API_ERROR_HANDLED_FLAG] === true;
}

function toGlobalApiErrorDetail(error: unknown): { title: string; message: string; details?: string } {
  if (axios.isAxiosError(error)) {
    const payload = error.response?.data as unknown;
    const messageFromPayload =
      payload && typeof payload === "object" && "message" in (payload as Record<string, unknown>)
        ? (payload as Record<string, unknown>).message
        : undefined;

    const message =
      (typeof messageFromPayload === "string" && messageFromPayload) ||
      (typeof payload === "string" && payload) ||
      error.message ||
      "Request failed";

    const status = error.response?.status;
    const title = status ? `Request Failed (${status})` : "Request Failed";
    return { title, message, details: typeof payload === "string" ? payload : undefined };
  }

  if (error instanceof Error) {
    return { title: "Error", message: error.message };
  }

  return { title: "Error", message: "Something went wrong" };
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!isApiErrorHandled(error) && typeof window !== "undefined") {
      // Handle 401 Unauthorized - redirect to login instead of showing modal
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        // Clear any stored auth data
        localStorage.removeItem('authToken');
        sessionStorage.clear();
        
        // Redirect to login page
        window.location.href = '/login';
        return Promise.reject(error);
      }
      
      // For other errors, show the modal
      const detail = toGlobalApiErrorDetail(error);
      window.dispatchEvent(new CustomEvent(GLOBAL_API_ERROR_EVENT, { detail }));
    }
    return Promise.reject(error);
  }
);

export default api;