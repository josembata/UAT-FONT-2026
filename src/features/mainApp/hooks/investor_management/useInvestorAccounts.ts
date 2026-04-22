import useInvestorCrud from "./useInvestorCrud";

export interface InvestorAccount {
  id: number;
  accountNumber: string;
  investor?: { id: number; displayName?: string } | null;
  fund?: { id: number; fundName?: string; fundCode?: string } | null;
  accountStatus?: { id: number; statusName?: string; statusCode?: string } | null;
  openedDate?: string;
  closedDate?: string | null;
  settlementBankAccount?: { id: number; bankName?: string; accountNumber?: string } | null;
  taxExempt?: boolean;
  withholdingTaxRate?: number;
}

export interface CreateInvestorAccountDTO {
  accountNumber: string;
  investor: { id: number };
  fund: { id: number };
  accountStatus: { id: number };
  openedDate: string;
  closedDate?: string;
  settlementBankAccount?: { id: number };
  taxExempt?: boolean;
  withholdingTaxRate?: number;
}

export default function useInvestorAccounts() {
  const { items, loading, error, fetchItems, createItem, updateItem, deleteItem } = useInvestorCrud<InvestorAccount, CreateInvestorAccountDTO>("/investor/investor-accounts");

  return {
    investorAccounts: items,
    loading,
    error,
    fetchInvestorAccounts: fetchItems,
    createInvestorAccount: createItem,
    updateInvestorAccount: updateItem,
    deleteInvestorAccount: deleteItem,
  };
}
