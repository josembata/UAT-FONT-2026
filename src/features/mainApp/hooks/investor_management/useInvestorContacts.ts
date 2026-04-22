import useInvestorCrud from "./useInvestorCrud";

export interface InvestorContact {
  id: number;
  investor?: { id: number; displayName?: string } | null;
  contactName?: string;
  designation?: string;
  phoneNumber?: string;
  email?: string;
  isPrimary?: boolean;
}

export interface CreateInvestorContactDTO {
  investor: { id: number };
  contactName: string;
  designation?: string;
  phoneNumber?: string;
  email?: string;
  isPrimary?: boolean;
}

export default function useInvestorContacts() {
  const { items, loading, error, fetchItems, createItem, updateItem, deleteItem } = useInvestorCrud<InvestorContact, CreateInvestorContactDTO>("/investor/investor-contacts");

  return {
    investorContacts: items,
    loading,
    error,
    fetchInvestorContacts: fetchItems,
    createInvestorContact: createItem,
    updateInvestorContact: updateItem,
    deleteInvestorContact: deleteItem,
  };
}
