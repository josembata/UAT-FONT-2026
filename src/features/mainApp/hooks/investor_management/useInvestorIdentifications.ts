import useInvestorCrud from "./useInvestorCrud";

export interface InvestorIdentification {
  id: number;
  investor?: { id: number; displayName?: string } | null;
  idType?: {
    id: number;
    idTypeName?: string;
    idTypeCode?: string;
    typeName?: string;
    typeCode?: string;
  } | null;
  identificationType?: {
    id: number;
    typeName?: string;
    typeCode?: string;
    idTypeName?: string;
    idTypeCode?: string;
  } | null;
  idNumber?: string;
  issueDate?: string;
  expiryDate?: string | null;
  issueCountry?: { id: number; countryName?: string; countryCode?: string } | null;
  issuingCountry?: { id: number; countryName?: string; countryCode?: string } | null;
  isPrimary?: boolean;
}

export interface CreateInvestorIdentificationDTO {
  investor: { id: number };
  idType: { id: number };
  idNumber: string;
  issueDate?: string;
  expiryDate?: string;
  issueCountry?: { id: number };
  isPrimary?: boolean;
}

export default function useInvestorIdentifications() {
  const { items, loading, error, fetchItems, createItem, updateItem, deleteItem } = useInvestorCrud<InvestorIdentification, CreateInvestorIdentificationDTO>("/investor/investor-identifications");

  return {
    investorIdentifications: items,
    loading,
    error,
    fetchInvestorIdentifications: fetchItems,
    createInvestorIdentification: createItem,
    updateInvestorIdentification: updateItem,
    deleteInvestorIdentification: deleteItem,
  };
}
