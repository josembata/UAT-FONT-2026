import { useState, useCallback } from "react";
import { api, markApiErrorHandled } from "../../../../config/api";

export interface InvestorSummary {
  id: number;
  investorCode: string;
  displayName: string;
  email?: string | null;
  mobileNumber?: string | null;
  investorType?: { id: number; investorTypeName?: string; investorTypeCode?: string } | null;
  investorStatus?: { id: number; statusName?: string; statusCode?: string } | null;
  kycStatus?: { id: number; statusName?: string; statusCode?: string } | null;
  approvedAt?: string | null;
  createdAt?: string | null;
}

export interface OnboardingStatus {
  requiresOnboarding: boolean;
  pendingApproval: boolean;
  investor: InvestorSummary | null;
}

export default function useInvestorOnboarding() {
  const [status, setStatus] = useState<OnboardingStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchOnboarding = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<OnboardingStatus>("/investor/onboarding");
      setStatus(res.data);
      return res.data;
    } catch (err) {
      markApiErrorHandled(err);
      setError("Failed to load onboarding status.");
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const saveOnboarding = useCallback(async (investorData: object): Promise<OnboardingStatus | null> => {
    try {
      const res = await api.post<OnboardingStatus>("/investor/onboarding", investorData);
      setStatus(res.data);
      return res.data;
    } catch (err) {
      throw err;
    }
  }, []);

  return { status, setStatus, loading, error, fetchOnboarding, saveOnboarding };
}
