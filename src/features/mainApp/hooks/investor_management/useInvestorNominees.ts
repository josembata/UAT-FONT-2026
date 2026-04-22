import useInvestorCrud from "./useInvestorCrud";

export interface InvestorNominee {
  id: number;
  investor?: { id: number; displayName?: string } | null;
  fullName?: string;
  relationship?: string;
  allocationPercent?: number;
  phoneNumber?: string;
  email?: string;
  isMinor?: boolean;
}

export interface CreateInvestorNomineeDTO {
  investor: { id: number };
  fullName: string;
  relationship?: string;
  allocationPercent?: number;
  phoneNumber?: string;
  email?: string;
  isMinor?: boolean;
}

export default function useInvestorNominees() {
  const { items, loading, error, fetchItems, createItem, updateItem, deleteItem } = useInvestorCrud<InvestorNominee, CreateInvestorNomineeDTO>("/investor/investor-nominees");

  return {
    investorNominees: items,
    loading,
    error,
    fetchInvestorNominees: fetchItems,
    createInvestorNominee: createItem,
    updateInvestorNominee: updateItem,
    deleteInvestorNominee: deleteItem,
  };
}
