import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

export interface HoldingInvestorRef {
  id: number;
  displayName?: string;
  firstName?: string;
  lastName?: string;
  companyName?: string;
  investorCode?: string;
}

export interface HoldingAccountRef {
  id: number;
  accountNumber?: string;
  investor?: HoldingInvestorRef | null;
}

export interface HoldingFundRef {
  id: number;
  fundCode?: string;
  fundName?: string;
  baseCurrency?: {
    id: number;
    currencyCode?: string;
    currencyName?: string;
  } | null;
}

export interface InvestorHolding {
  id: number;
  account: HoldingAccountRef;
  fund: HoldingFundRef;
  shareClass?: { id: number; classCode?: string; className?: string; classType?: string } | null;
  totalUnits: number;
  averageCost: number;
  navPrice: number;
  marketValue: number;
  lastUpdated: string;
}

export default function useInvestorHoldings() {
  const [holdings, setHoldings] = useState<InvestorHolding[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchHoldings = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<InvestorHolding[]>("/transaction/holdings");
      setHoldings(response.data);
      return response.data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch investor holdings");
      } else {
        setError("An unexpected error occurred");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    holdings,
    loading,
    error,
    fetchHoldings,
  };
}
