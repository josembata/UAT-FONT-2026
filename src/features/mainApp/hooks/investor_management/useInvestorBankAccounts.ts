import useInvestorCrud from "./useInvestorCrud";

export interface InvestorBankAccount {
  id: number;
  investor?: { id: number; displayName?: string } | null;
  bankName: string;
  branchName?: string | null;
  accountName: string;
  accountNumber: string;
  swiftCode?: string | null;
  iban?: string | null;
  currency?: { id: number; currencyCode?: string; currencyName?: string } | null;
  isPrimary?: boolean;
  isActive?: boolean;
}

export interface CreateInvestorBankAccountDTO {
  investor: { id: number };
  bankName: string;
  branchName?: string;
  accountName: string;
  accountNumber: string;
  swiftCode?: string;
  iban?: string;
  currency?: { id: number };
  isPrimary?: boolean;
  isActive?: boolean;
}

export default function useInvestorBankAccounts() {
  const { items, loading, error, fetchItems, createItem, updateItem, deleteItem } = useInvestorCrud<InvestorBankAccount, CreateInvestorBankAccountDTO>("/investor/investor-bank-accounts");

  return {
    investorBankAccounts: items,
    loading,
    error,
    fetchInvestorBankAccounts: fetchItems,
    createInvestorBankAccount: createItem,
    updateInvestorBankAccount: updateItem,
    deleteInvestorBankAccount: deleteItem,
  };
}
