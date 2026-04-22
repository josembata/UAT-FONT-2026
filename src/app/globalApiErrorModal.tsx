import { useEffect, useState } from "react";
import FriendlyErrorModal from "../features/mainApp/components/forms/friendlyErrorModal";
import { GLOBAL_API_ERROR_EVENT } from "../config/api";

interface GlobalApiErrorDetail {
  title: string;
  message: string;
  details?: string;
}

export default function GlobalApiErrorModal() {
  const [error, setError] = useState<GlobalApiErrorDetail | null>(null);

  useEffect(() => {
    const handleGlobalApiError = (event: Event) => {
      const customEvent = event as CustomEvent<GlobalApiErrorDetail>;
      if (!customEvent.detail?.message) {
        return;
      }
      setError(customEvent.detail);
    };

    window.addEventListener(GLOBAL_API_ERROR_EVENT, handleGlobalApiError as EventListener);
    return () => window.removeEventListener(GLOBAL_API_ERROR_EVENT, handleGlobalApiError as EventListener);
  }, []);

  return (
    <FriendlyErrorModal
      open={!!error}
      title={error?.title || "Error"}
      message={error?.message || ""}
      details={error?.details}
      onClose={() => setError(null)}
    />
  );
}