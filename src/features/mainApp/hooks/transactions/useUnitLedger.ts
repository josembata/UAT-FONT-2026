import { useState } from "react";
import axios from "axios";
import { api } from "../../../../config/api";

export interface UnitLedgerInvestorRef {
  id: number;
  displayName?: string;
  firstName?: string;
  lastName?: string;
  companyName?: string;
}

export interface UnitLedgerFundRef {
  id: number;
  fundCode?: string;
  fundName?: string;
  baseCurrency?: {
    id: number;
    currencyCode?: string;
    currencyName?: string;
  } | null;
}

export interface UnitLedgerAccountRef {
  id: number;
  accountNumber?: string;
  investor?: UnitLedgerInvestorRef | null;
  fund?: UnitLedgerFundRef | null;
}

export interface UnitLedgerSubscriptionRef {
  id: number;
  transactionReference?: string;
}

export interface UnitLedgerRedemptionRef {
  id: number;
  transactionReference?: string;
}

export interface UnitLedgerEntry {
  id: number;
  account: UnitLedgerAccountRef;
  shareClass?: { id: number; classCode?: string; className?: string; classType?: string } | null;
  subscription?: UnitLedgerSubscriptionRef | null;
  redemption?: UnitLedgerRedemptionRef | null;
  units: number;
  balanceUnits: number;
  navPrice: number;
  amount: number;
  transactionDate: string;
  createdAt: string;
}

export default function useUnitLedger() {
  const [entries, setEntries] = useState<UnitLedgerEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchEntries = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<UnitLedgerEntry[] | { data?: UnitLedgerEntry[] }>("/transaction/unit-ledger");
      const data = Array.isArray(response.data)
        ? response.data
        : Array.isArray((response.data as { data?: UnitLedgerEntry[] })?.data)
          ? (response.data as { data?: UnitLedgerEntry[] }).data!
          : [];
      setEntries(data);
      return data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to fetch unit ledger");
      } else {
        setError("An unexpected error occurred");
      }
      setEntries([]);
      return [];
    } finally {
      setLoading(false);
    }
  };

  return {
    entries,
    loading,
    error,
    fetchEntries,
  };
}
